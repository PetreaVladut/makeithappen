from rest_framework import serializers
from .models import IdeaApplication, TeamApplication, TeamApplicationLeftMember, Notification, ProjectFeedback


class IdeaApplicationSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    cv = serializers.SerializerMethodField()
    numePrenume = serializers.SerializerMethodField()

    class Meta:
        model = IdeaApplication
        fields = ['id', 'idea_post', 'status', 'user_id', 'email', 'username', 'numePrenume', 'cv', 'answers']

    def get_numePrenume(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip()

    def get_cv(self, obj):
        try:
            return obj.user.profile.cv.url if obj.user.profile.cv else None
        except:
            return None

class TeamApplicationSerializer(serializers.ModelSerializer):
    team_name = serializers.CharField(source='team.name', read_only=True)
    team_code = serializers.CharField(source='team.code', read_only=True)
    applied_by_username = serializers.CharField(source='applied_by.username', read_only=True)
    applied_by_name = serializers.SerializerMethodField()
    team_members = serializers.SerializerMethodField()
    
    class Meta:
        model = TeamApplication
        fields = ['id', 'team', 'team_name', 'team_code', 'idea_post', 'applied_by', 
                  'applied_by_username', 'applied_by_name', 'status', 'applied_at', 'team_members', 'answers']
    
    def get_applied_by_name(self, obj):
        return f"{obj.applied_by.first_name} {obj.applied_by.last_name}".strip()
    
    def get_team_members(self, obj):
        from posts.models import TeamMember
        out = []
        members = TeamMember.objects.filter(team=obj.team).select_related('user')
        for m in members:
            out.append({
                'user_id': m.user.id,
                'username': m.user.username,
                'numePrenume': f"{m.user.first_name} {m.user.last_name}".strip(),
                'email': m.user.email,
                'is_leader': m.is_leader,
                'cv': m.user.profile.cv.url if hasattr(m.user, 'profile') and m.user.profile.cv else None,
                'left_the_team': False,
                'left_at': None,
            })
        for left in TeamApplicationLeftMember.objects.filter(idea_post=obj.idea_post, team=obj.team).select_related('user'):
            u = left.user
            out.append({
                'user_id': u.id,
                'username': u.username,
                'numePrenume': f"{u.first_name} {u.last_name}".strip(),
                'email': u.email,
                'is_leader': False,
                'cv': u.profile.cv.url if hasattr(u, 'profile') and u.profile.cv else None,
                'left_the_team': True,
                'left_at': left.left_at.isoformat(),
            })
        return out

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'message', 'is_read', 'created_at']


class ProjectFeedbackSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source='idea_post.nume', read_only=True)

    class Meta:
        model = ProjectFeedback
        fields = [
            'id',
            'idea_post',
            'project_name',
            'application_type',
            'involvement_description',
            'activity_rating',
            'learned_domain_specific',
            'learned_domain_specific_details',
            'learned_other_domain',
            'learned_other_domain_details',
            'mentorship_quality_rating',
            'mentorship_description',
            'project_results',
            'innovation_potential',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'idea_post', 'project_name', 'application_type', 'created_at', 'updated_at']

    def validate(self, attrs):
        attrs['learned_domain_specific_details'] = (attrs.get('learned_domain_specific_details') or '').strip()
        attrs['learned_other_domain_details'] = (attrs.get('learned_other_domain_details') or '').strip()

        if attrs.get('learned_domain_specific') and not attrs['learned_domain_specific_details']:
            raise serializers.ValidationError({
                'learned_domain_specific_details': 'This field is required when the previous answer is yes.'
            })
        if not attrs.get('learned_domain_specific'):
            attrs['learned_domain_specific_details'] = ''

        if attrs.get('learned_other_domain') and not attrs['learned_other_domain_details']:
            raise serializers.ValidationError({
                'learned_other_domain_details': 'This field is required when the previous answer is yes.'
            })
        if not attrs.get('learned_other_domain'):
            attrs['learned_other_domain_details'] = ''

        return attrs
