from django.contrib.auth import authenticate
from django.utils import timezone
from rest_framework import serializers
from django.contrib.auth.models import User
from authmain.models import UserProfile, Institution
from authmain.access import get_user_permission_codes
from authmain.utils import user_has_password

# Pentru GET /me sau orice read-only user data
class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    faculty = serializers.SerializerMethodField()
    university = serializers.SerializerMethodField()
    cv_url = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()
    position = serializers.SerializerMethodField()
    needs_role_selection = serializers.SerializerMethodField()
    sso = serializers.SerializerMethodField()
    study_type = serializers.SerializerMethodField()
    study_program = serializers.SerializerMethodField()
    specialization = serializers.SerializerMethodField()
    study_year = serializers.SerializerMethodField()
    other_contexts = serializers.SerializerMethodField()
    esco_skills = serializers.SerializerMethodField()
    permissions = serializers.SerializerMethodField()
    participation_history = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'permissions', 'faculty', 'university', 'cv_url', 'phone', 'position', 'needs_role_selection', 'sso', 'study_type', 'study_program', 'specialization', 'study_year', 'other_contexts', 'esco_skills', 'participation_history']

    @staticmethod
    def _display_name(user):
        if not user:
            return None
        full_name = f"{(user.first_name or '').strip()} {(user.last_name or '').strip()}".strip()
        return full_name or user.username

    def _coordinator_name(self, idea_post):
        coordinator = getattr(idea_post, 'posted_on_behalf_of', None) or getattr(idea_post, 'user', None)
        return self._display_name(coordinator)

    @staticmethod
    def _call_name(idea_post):
        parent_call = getattr(idea_post, 'uvt_category', None)
        return getattr(parent_call, 'name', None)

    @staticmethod
    def _challenge_category(idea_post):
        industry = getattr(idea_post, 'industrie', None)
        return getattr(industry, 'label', None)

    def _individual_history_items(self, obj, today):
        from applications.models import IdeaApplication

        applications = (
            IdeaApplication.objects.filter(
                user=obj,
                status='confirmed',
                idea_post__data_final__lt=today,
            )
            .select_related('idea_post', 'idea_post__user', 'idea_post__posted_on_behalf_of', 'idea_post__uvt_category', 'idea_post__industrie')
            .order_by('-idea_post__data_final', '-applied_at')
        )

        return [
            {
                'project_id': app.idea_post_id,
                'project_name': app.idea_post.nume,
                'application_type': 'individual',
                'team_name': None,
                'coordinator_name': self._coordinator_name(app.idea_post),
                'call_name': self._call_name(app.idea_post),
                'challenge_category': self._challenge_category(app.idea_post),
                'participated_at': app.accepted_at.isoformat() if app.accepted_at else app.applied_at.isoformat() if app.applied_at else None,
                'completed_at': app.idea_post.data_final.isoformat() if app.idea_post.data_final else None,
            }
            for app in applications
        ]

    def _team_history_items(self, obj, today):
        from applications.models import TeamApplication, TeamApplicationLeftMember
        from posts.models import TeamMember

        current_team_ids = list(TeamMember.objects.filter(user=obj).values_list('team_id', flat=True))
        former_team_ids = list(TeamApplicationLeftMember.objects.filter(user=obj).values_list('team_id', flat=True))
        team_ids = set(current_team_ids + former_team_ids)
        if not team_ids:
            return []

        applications = (
            TeamApplication.objects.filter(
                team_id__in=team_ids,
                status='confirmed',
                idea_post__data_final__lt=today,
            )
            .select_related('team', 'idea_post', 'idea_post__user', 'idea_post__posted_on_behalf_of', 'idea_post__uvt_category', 'idea_post__industrie')
            .order_by('-idea_post__data_final', '-applied_at')
        )

        seen = set()
        items = []
        for app in applications:
            key = (app.idea_post_id, app.team_id)
            if key in seen:
                continue
            seen.add(key)
            items.append({
                'project_id': app.idea_post_id,
                'project_name': app.idea_post.nume,
                'application_type': 'team',
                'team_name': app.team.name,
                'coordinator_name': self._coordinator_name(app.idea_post),
                'call_name': self._call_name(app.idea_post),
                'challenge_category': self._challenge_category(app.idea_post),
                'participated_at': app.accepted_at.isoformat() if app.accepted_at else app.applied_at.isoformat() if app.applied_at else None,
                'completed_at': app.idea_post.data_final.isoformat() if app.idea_post.data_final else None,
            })
        return items

    def get_role(self, obj):
        return obj.profile.role if hasattr(obj, 'profile') else None

    def get_permissions(self, obj):
        return sorted(get_user_permission_codes(obj))

    def get_needs_role_selection(self, obj):
        """Check if user needs to select a role (social login users who haven't selected yet)"""
        if not hasattr(obj, 'profile'):
            return False
        
        # Check if user came from social login (username suffix or no password in DB)
        is_social_user = (
            obj.username.endswith('_g') or
            obj.username.endswith('_m') or
            obj.username.endswith('_euvt') or
            not user_has_password(obj)
        )
        
        # User needs role selection if they're from social login and haven't selected a role yet
        return is_social_user and not obj.profile.role_selected

    def get_sso(self, obj):
        """True dacă userul s-a autentificat prin SSO (fără parolă setată în DB). Folosit pentru a ascunde schimbarea parolei."""
        return not user_has_password(obj)

    def get_faculty(self, obj):
        return obj.profile.faculty if hasattr(obj, 'profile') else None

    def get_university(self, obj):
        return obj.profile.university if hasattr(obj, 'profile') else None
    
    def get_cv_url(self, obj):
        if hasattr(obj, 'profile') and obj.profile.cv:
            return obj.profile.cv.url
        return None
    
    def get_phone(self, obj):
        return obj.profile.phone if hasattr(obj, 'profile') else None
    
    def get_position(self, obj):
        return obj.profile.position if hasattr(obj, 'profile') else None
    
    def get_study_type(self, obj):
        return obj.profile.study_type if hasattr(obj, 'profile') else None
    
    def get_study_program(self, obj):
        return obj.profile.study_program if hasattr(obj, 'profile') else None
    
    def get_specialization(self, obj):
        return obj.profile.specialization if hasattr(obj, 'profile') else None
    
    def get_study_year(self, obj):
        return obj.profile.study_year if hasattr(obj, 'profile') else None

    def get_other_contexts(self, obj):
        return getattr(obj.profile, 'other_contexts', []) if hasattr(obj, 'profile') and hasattr(obj.profile, 'other_contexts') else []

    def get_esco_skills(self, obj):
        if hasattr(obj, 'profile'):
            return obj.profile.esco_skills or []
        return []

    def get_participation_history(self, obj):
        today = timezone.now().date()
        items = self._individual_history_items(obj, today) + self._team_history_items(obj, today)
        items.sort(key=lambda item: (item.get('completed_at') or '', item.get('participated_at') or ''), reverse=True)
        return items


# Pentru vizualizarea profilului public al unui utilizator
class PublicUserProfileSerializer(serializers.ModelSerializer):
    faculty = serializers.SerializerMethodField()
    university = serializers.SerializerMethodField()
    cv_url = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()
    position = serializers.SerializerMethodField()
    teams = serializers.SerializerMethodField()
    accepted_applications = serializers.SerializerMethodField()
    study_type = serializers.SerializerMethodField()
    study_program = serializers.SerializerMethodField()
    specialization = serializers.SerializerMethodField()
    study_year = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'faculty', 'university', 'cv_url', 'phone', 'position', 'teams', 'accepted_applications', 'study_type', 'study_program', 'specialization', 'study_year']

    def get_faculty(self, obj):
        return obj.profile.faculty if hasattr(obj, 'profile') else None

    def get_university(self, obj):
        return obj.profile.university if hasattr(obj, 'profile') else None
    
    def get_cv_url(self, obj):
        if hasattr(obj, 'profile') and obj.profile.cv:
            return obj.profile.cv.url
        return None
    
    def get_phone(self, obj):
        return obj.profile.phone if hasattr(obj, 'profile') else None
    
    def get_position(self, obj):
        return obj.profile.position if hasattr(obj, 'profile') else None
    
    def get_study_type(self, obj):
        return obj.profile.study_type if hasattr(obj, 'profile') else None
    
    def get_study_program(self, obj):
        return obj.profile.study_program if hasattr(obj, 'profile') else None
    
    def get_specialization(self, obj):
        return obj.profile.specialization if hasattr(obj, 'profile') else None
    
    def get_study_year(self, obj):
        return obj.profile.study_year if hasattr(obj, 'profile') else None
    
    def get_teams(self, obj):
        from posts.models import TeamMember
        memberships = TeamMember.objects.filter(user=obj).select_related('team')
        return [
            {
                'team_id': m.team.id,
                'team_name': m.team.name,
                'is_leader': m.is_leader,
                'is_founder': m.is_founder
            }
            for m in memberships
        ]
    
    def get_accepted_applications(self, obj):
        from applications.models import IdeaApplication, TeamApplication
        from posts.models import TeamMember
        
        result = []
        
        # Individual accepted applications
        individual_apps = IdeaApplication.objects.filter(user=obj, status='accepted').select_related('idea_post')
        for app in individual_apps:
            result.append({
                'project_id': app.idea_post.id,
                'project_name': app.idea_post.nume,
                'type': 'individual',
                'accepted_at': app.applied_at.isoformat() if app.applied_at else None
            })
        
        # Team accepted applications (for teams user is part of)
        user_teams = TeamMember.objects.filter(user=obj).values_list('team_id', flat=True)
        team_apps = TeamApplication.objects.filter(team_id__in=user_teams, status='accepted').select_related('idea_post', 'team')
        for app in team_apps:
            result.append({
                'project_id': app.idea_post.id,
                'project_name': app.idea_post.nume,
                'type': 'team',
                'team_name': app.team.name,
                'accepted_at': app.applied_at.isoformat() if app.applied_at else None
            })
        
        return result


# Pentru POST /register
class CreateUserSerializer(serializers.ModelSerializer):
    role = serializers.ChoiceField(choices=UserProfile.ROLE_CHOICES)
    first_name = serializers.CharField(max_length=30)
    last_name = serializers.CharField(max_length=30)
    confirm_password = serializers.CharField(write_only=True)
    faculty = serializers.CharField(max_length=100, required=False, allow_blank=True)
    university = serializers.CharField(max_length=200, required=True)  # Institution/Company/University
    phone = serializers.CharField(max_length=30, required=True)
    position = serializers.CharField(max_length=100, required=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'confirm_password', 'role', 'first_name', 'last_name', 'faculty', 'university', 'phone', 'position']
        extra_kwargs = {'password': {'write_only': True}}

    def validate(self, data):
        if data.get('password') != data.get('confirm_password'):
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return data

    def validate_password(self, value):
        if len(value) < 6:
            raise serializers.ValidationError("Password must be at least 6 characters.")
        if not any(c.isupper() for c in value):
            raise serializers.ValidationError("Password must contain at least one uppercase letter.")
        if not any(c.isdigit() for c in value):
            raise serializers.ValidationError("Password must contain at least one number.")
        if value.isalnum():
            raise serializers.ValidationError("Password must contain at least one special character.")
        return value

    def validate_role(self, value):
        if value in ['admin', 'delegate', 'sub_admin', 'call_owner']:
            raise serializers.ValidationError("You cannot register with this role. It can only be assigned by an administrator.")
        return value

    def validate_email(self, value):
        # Verifică dacă emailul există deja în baza de date
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("This email is already in use.")
        return value

    def create(self, validated_data):
        role = validated_data.pop('role')
        faculty = validated_data.pop('faculty', '')
        university = validated_data.pop('university', '')
        phone = validated_data.pop('phone', '')
        position = validated_data.pop('position', '')
        validated_data.pop('confirm_password', None)  # ✅ Remove confirm_password

        user = User.objects.create_user(**validated_data)
        user.profile.role = role
        user.profile.faculty = faculty
        user.profile.university = university
        user.profile.phone = phone
        user.profile.position = position
        user.profile.role_selected = True  # Normal registration users choose role in form
        user.profile.save()
        return user

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value


# Pentru POST /login
class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(**data)
        if user and user.is_active:
            return user
        raise serializers.ValidationError("Invalid credentials")


class InstitutionSerializer(serializers.ModelSerializer):
    """Serializer for Institution model - used in Admin Dashboard"""
    
    class Meta:
        model = Institution
        fields = ['id', 'name', 'short_name', 'institution_type', 'aliases', 'city', 'country', 'website', 'is_active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def validate_name(self, value):
        """Ensure name is unique (case-insensitive)"""
        qs = Institution.objects.filter(name__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("An institution with this name already exists.")
        return value
    
    def validate_aliases(self, value):
        """Ensure aliases is a list of strings"""
        if not isinstance(value, list):
            raise serializers.ValidationError("Aliases must be a list.")
        for alias in value:
            if not isinstance(alias, str):
                raise serializers.ValidationError("Each alias must be a string.")
        return value