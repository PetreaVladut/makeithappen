import os
import uuid

from django.utils.timezone import now
from rest_framework import serializers

from django.conf import settings
from rest_framework.exceptions import ValidationError

from authmain.access import user_has_permission
from posts.models import IdeaPost, Industry, Team, TeamMember, Call


def _viewer_can_see_resources(user, post):
    """Resources and leadership acknowledgement are visible only to the call owner of the
    parent call, the challenge owner (or its delegate), and moderators/admins."""
    if not user or not getattr(user, 'is_authenticated', False):
        return False
    if user_has_permission(user, 'moderate_posts'):
        return True
    user_id = getattr(user, 'id', None)
    if getattr(post, 'user_id', None) == user_id:
        return True
    if getattr(post, 'posted_on_behalf_of_id', None) == user_id:
        return True
    category = getattr(post, 'uvt_category', None)
    return bool(category and getattr(category, 'owner_id', None) == user_id)


def _normalize_resource_items(value):
    if value is None:
        return []
    if isinstance(value, dict) and not isinstance(value, list):
        value = [value]
    if not isinstance(value, list):
        return []

    normalized = []
    for item in value:
        if not isinstance(item, dict):
            continue
        title = str(item.get('title') or item.get('label') or item.get('name') or '').strip()
        details = str(item.get('details') or item.get('description') or '').strip()
        if not title and not details:
            continue
        normalized.append({'title': title, 'details': details})
    return normalized


def _normalize_learning_outcome_items(value):
    if value is None:
        return []
    if isinstance(value, dict) and not isinstance(value, list):
        value = [value]
    if not isinstance(value, list):
        return []

    normalized = []
    seen = set()
    for item in value:
        uri = ''
        label = ''
        if isinstance(item, dict):
            uri = str(item.get('uri') or '').strip()
            label = str(item.get('label') or item.get('title') or '').strip()
        elif isinstance(item, str):
            label = item.strip()
        if not uri and not label:
            continue
        key = uri or label.lower()
        if key in seen:
            continue
        seen.add(key)
        normalized.append({'uri': uri or None, 'label': label})
    return normalized


class CallSerializer(serializers.ModelSerializer):
    logo_url = serializers.SerializerMethodField()
    owner_name = serializers.SerializerMethodField()
    call_form_template_details = serializers.SerializerMethodField()

    class Meta:
        model = Call
        fields = [
            'id', 'name', 'slug', 'order',
            'description',
            'logo_url',
            'learning_outcomes',
            'learning_outcomes_pool',
            'owner',
            'owner_name',
            'restrict_end_date', 'fixed_end_date',
            'restriction_faculty', 'restriction_study_type',
            'restriction_specializations', 'restriction_study_years',
            'application_mode',
            'submission_policy',
            'allow_initiator_modify_restrictions',
            'allowed_apply_emails',
            'acceptance_deadline_hours',
            'max_confirm_acceptance_projects',
            'max_applications_per_applicant',
            'team_size_restrictions',
            'min_team_size',
            'max_team_size',
            'call_form_template',
            'call_form_release_at',
            'call_form_dispatched_at',
            'call_form_template_details',
        ]

    def get_logo_url(self, instance):
        logo = getattr(instance, 'logo', None)
        if not logo:
            return None
        try:
            url = logo.url
        except Exception:
            return None
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url

    def get_owner_name(self, instance):
        owner = getattr(instance, 'owner', None)
        if not owner:
            return None
        full_name = f"{(owner.first_name or '').strip()} {(owner.last_name or '').strip()}".strip()
        return full_name or owner.username

    def get_call_form_template_details(self, instance):
        template = getattr(instance, 'call_form_template', None)
        if not template:
            return None
        return {
            'id': template.id,
            'title': template.title,
            'description': template.description,
            'schema': template.schema,
        }

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Expose allowed_apply_emails only when explicitly requested (e.g. admin dashboard Manage Call Settings)
        if not self.context.get('include_allowed_apply_emails'):
            data.pop('allowed_apply_emails', None)
        return data


class PostSerializer(serializers.ModelSerializer):
    from django.contrib.auth.models import User as AuthUser
    industrie = serializers.PrimaryKeyRelatedField(
        queryset=Industry.objects.all(),
        error_messages={'does_not_exist': 'The selected industry does not exist.'}
    )
    username = serializers.SerializerMethodField()
    numePrenume = serializers.SerializerMethodField()
    documents = serializers.SerializerMethodField()
    partner_institution = serializers.CharField(required=False, allow_null=True)
    initiator_institution = serializers.SerializerMethodField()
    posted_on_behalf_of = serializers.PrimaryKeyRelatedField(
        queryset=AuthUser.objects.all(),  # Will be filtered in __init__
        required=False,
        allow_null=True
    )
    posted_on_behalf_of_name = serializers.SerializerMethodField()
    posted_by_delegate = serializers.SerializerMethodField()
    actual_poster_name = serializers.SerializerMethodField()
    actual_poster_username = serializers.SerializerMethodField()

    uvt_category = serializers.PrimaryKeyRelatedField(
        queryset=Call.objects.all(),
        required=False,
        allow_null=True
    )
    uvt_category_details = CallSerializer(source='uvt_category', read_only=True)

    class Meta:
        model = IdeaPost
        fields = (
            'id', 'user', 'nume', 'industrie', 'descriere',
            'data_inceput', 'data_final', 'nr_de_utilizatori',
            'nr_max_de_utilizatori', 'post_type', 'enable_disable',
            'username', 'numePrenume', 'isPending', 'documents', 'application_questions', 'team_application_questions', 'milestones', 'contact_persons', 'leadership_acknowledged', 'initiator_resources', 'university_resources', 'partner_institution', 'uvt_restrictions', 'uvt_category', 'uvt_category_details', 'selected_learning_outcomes', 'revision_requested', 'revision_note', 'revision_metadata', 'created_at', 'initiator_institution', 'posted_on_behalf_of', 'posted_on_behalf_of_name', 'posted_by_delegate', 'actual_poster_name', 'actual_poster_username'
        )
        read_only_fields = ['user', 'created_at']
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        from django.contrib.auth.models import User
        # Only allow selecting initiators and admins for delegation
        self.fields['posted_on_behalf_of'].queryset = User.objects.filter(
            profile__role__in=['initiator', 'admin']
        )

    def get_username(self, obj):
        # Return the represented user's username if delegated, otherwise the actual poster
        if obj.posted_on_behalf_of:
            return obj.posted_on_behalf_of.username
        return obj.user.username

    def get_numePrenume(self, obj):
        # Return the represented user's name if delegated, otherwise the actual poster
        if obj.posted_on_behalf_of:
            return f"{obj.posted_on_behalf_of.first_name} {obj.posted_on_behalf_of.last_name}".strip()
        return f"{obj.user.first_name} {obj.user.last_name}".strip()

    def get_documents(self, obj):
        return obj.documents if obj.documents else []

    def get_initiator_institution(self, obj):
        # Return the represented user's institution if delegated
        try:
            if obj.posted_on_behalf_of:
                return obj.posted_on_behalf_of.profile.university
            return obj.user.profile.university
        except:
            return None
    
    def get_posted_on_behalf_of_name(self, obj):
        """Get the full name of the person on whose behalf this was posted"""
        if obj.posted_on_behalf_of:
            return f"{obj.posted_on_behalf_of.first_name} {obj.posted_on_behalf_of.last_name}".strip()
        return None
    
    def get_posted_by_delegate(self, obj):
        """Check if this post was created by a delegate on behalf of someone else"""
        return obj.posted_on_behalf_of is not None
    
    def get_actual_poster_name(self, obj):
        """Get the name of the actual person who created the post (the delegate)"""
        if obj.posted_on_behalf_of:
            return f"{obj.user.first_name} {obj.user.last_name}".strip()
        return None

    def get_actual_poster_username(self, obj):
        """Username of the user who actually created the post (for delegate: the delegate; else same as username)"""
        return obj.user.username

    def validate_nume(self, value):
        if value and len(value) > 100:
            raise serializers.ValidationError("Title must be at most 100 characters.")
        return value

    def validate_descriere(self, value):
        if not value:
            return value
        import re
        plain = re.sub(r'<[^>]+>', '', value).strip()
        if len(plain) > 2000:
            raise serializers.ValidationError("Description must be at most 2000 characters.")
        words = plain.split()
        if len(words) > 300:
            raise serializers.ValidationError("Description must be at most 300 words.")
        return value

    def validate_data_inceput(self, value):
        # Allow keeping the same start date on update even if it's in the past
        if self.instance and self.instance.data_inceput == value:
            return value

        today = now().date()
        if value < today:
            raise serializers.ValidationError("Start date cannot be in the past.")
        return value

    def validate(self, data):
        if "data_inceput" in data and "data_final" in data:
            if data["data_final"] < data["data_inceput"]:
                raise serializers.ValidationError({
                    "data_final": "End date must be after start date."
                })
        
        # Normalize JSON list fields: ensure lists (single dict from FormData/encoding -> wrap in list)
        for key in ('application_questions', 'team_application_questions', 'milestones', 'contact_persons', 'initiator_resources', 'university_resources'):
            val = data.get(key)
            if val is None:
                continue
            if isinstance(val, dict) and not isinstance(val, list):
                data[key] = [val]
            elif not isinstance(val, list):
                data[key] = []

        # Validate milestones (each item must be a dict with title and date)
        milestones = data.get('milestones', [])
        if not isinstance(milestones, list):
            milestones = []
        start_date = data.get('data_inceput')
        end_date = data.get('data_final')
        
        if milestones and start_date and end_date:
            from datetime import datetime
            valid_milestones = []
            for idx, milestone in enumerate(milestones):
                if not isinstance(milestone, dict):
                    continue  # skip non-dict items (e.g. string from malformed payload)
                if not milestone.get('title') or not milestone.get('date'):
                    raise serializers.ValidationError({"milestones": f"Milestone {idx + 1} must have both title and date."})
                try:
                    milestone_date = datetime.strptime(milestone['date'], '%Y-%m-%d').date()
                    if milestone_date < start_date or milestone_date > end_date:
                        raise serializers.ValidationError({
                            "milestones": f"Milestone '{milestone['title']}' date must be between start date and end date."
                        })
                except (ValueError, TypeError):
                    raise serializers.ValidationError({"milestones": f"Milestone {idx + 1} has invalid date format."})
                valid_milestones.append(milestone)
            data['milestones'] = valid_milestones

        # Contact persons: required (create) or when provided (update); at least one with name and valid email
        import re
        email_re = re.compile(r'^[^\s@]+@[^\s@]+\.[^\s@]+$')
        is_create = not self.instance
        contact_persons = data.get('contact_persons') if not is_create else data.get('contact_persons', [])
        if is_create or 'contact_persons' in data:
            if not isinstance(contact_persons, list):
                contact_persons = []
            valid_contacts = []
            for idx, cp in enumerate(contact_persons):
                if not isinstance(cp, dict):
                    continue
                name = (cp.get('name') or '').strip()
                email = (cp.get('email') or '').strip()
                if name and email:
                    if not email_re.match(email):
                        raise serializers.ValidationError({
                            "contact_persons": "Please enter a valid email address for each contact person."
                        })
                    valid_contacts.append({'name': name, 'email': email})
            if len(valid_contacts) == 0:
                raise serializers.ValidationError({
                    "contact_persons": "At least one contact person with name and email is required."
                })
            data['contact_persons'] = valid_contacts

        for key in ('initiator_resources', 'university_resources'):
            if key in data or is_create:
                data[key] = _normalize_resource_items(data.get(key))

        if 'selected_learning_outcomes' in data or is_create:
            normalized_outcomes = _normalize_learning_outcome_items(data.get('selected_learning_outcomes'))
            post_type = data.get('post_type') or getattr(self.instance, 'post_type', 'idea')
            category = data.get('uvt_category') or getattr(self.instance, 'uvt_category', None)

            if post_type == 'call':
                normalized_outcomes = []

            if category and normalized_outcomes:
                pool = _normalize_learning_outcome_items(getattr(category, 'learning_outcomes_pool', None))
                allowed_uris = {item.get('uri') for item in pool if item.get('uri')}
                if allowed_uris:
                    invalid = [item for item in normalized_outcomes if item.get('uri') and item.get('uri') not in allowed_uris]
                    if invalid:
                        raise serializers.ValidationError({
                            'selected_learning_outcomes': 'Selected outcomes must belong to the parent call learning outcomes pool.'
                        })

            data['selected_learning_outcomes'] = normalized_outcomes

        post_type = data.get('post_type') or getattr(self.instance, 'post_type', 'idea')
        if is_create and post_type != 'call':
            if not data.get('leadership_acknowledged'):
                raise serializers.ValidationError({
                    'leadership_acknowledged': 'Please acknowledge that you will lead this project.'
                })
        
        return data

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['user'] = request.user
        
        # Handle posted_on_behalf_of for delegate role
        # This is set in the view, but ensure it's passed through correctly
        posted_on_behalf_of = validated_data.get('posted_on_behalf_of')
        if posted_on_behalf_of:
            if not user_has_permission(request.user, 'post_on_behalf'):
                raise ValidationError({"posted_on_behalf_of": "Only users with 'delegate' or 'admin' role can post on behalf of others."})

        uploaded_files = request.FILES.getlist('documents')
        file_names = []

        for f in uploaded_files:
            if not f.name.lower().endswith(".pdf") or f.content_type != 'application/pdf':
                raise ValidationError({"documents": "Only .pdf files are accepted."})
            ext = os.path.splitext(f.name)[1] or ".pdf"
            fname = f"documents/{uuid.uuid4()}{ext}"
            full_path = os.path.join(settings.MEDIA_ROOT, fname)

            os.makedirs(os.path.dirname(full_path), exist_ok=True)
            with open(full_path, 'wb+') as destination:
                for chunk in f.chunks():
                    destination.write(chunk)

            file_names.append(fname)

        if file_names:
            validated_data['documents'] = file_names

        return super().create(validated_data)

class IndustrySerializer(serializers.ModelSerializer):
    class Meta:
        model = Industry
        fields = ['id', 'code', 'label']

class TeamSerializer(serializers.ModelSerializer):
    class Meta:
        model = Team
        fields = ['id', 'name', 'code', 'created_at']

class TeamMemberSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField()
    class Meta:
        model = TeamMember
        fields = ['user', 'is_leader', 'is_founder']


class PublicPostSerializer(serializers.ModelSerializer):
    industrie = serializers.PrimaryKeyRelatedField(
        queryset=Industry.objects.all(),
        error_messages={'does_not_exist': 'The selected industry does not exist.'}
    )

    username = serializers.SerializerMethodField()
    numePrenume = serializers.SerializerMethodField()
    documents = serializers.SerializerMethodField()
    initiator_institution = serializers.SerializerMethodField()
    posted_by_delegate = serializers.SerializerMethodField()
    posted_on_behalf_of_name = serializers.SerializerMethodField()
    actual_poster_name = serializers.SerializerMethodField()
    actual_poster_username = serializers.SerializerMethodField()
    uvt_category = CallSerializer(read_only=True)

    class Meta:
        model = IdeaPost
        fields = ('id', 'user', 'nume', 'industrie', 'descriere',
                  'data_inceput', 'data_final', 'nr_de_utilizatori',
                  'nr_max_de_utilizatori', 'post_type', 'username', 'numePrenume', 'documents', 'application_questions', 'team_application_questions', 'milestones', 'contact_persons', 'leadership_acknowledged', 'initiator_resources', 'university_resources', 'partner_institution', 'uvt_restrictions', 'uvt_category', 'selected_learning_outcomes', 'created_at', 'initiator_institution', 'posted_by_delegate', 'posted_on_behalf_of_name', 'actual_poster_name', 'actual_poster_username')
        read_only_fields = ['user', 'created_at']

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get('request')
        user = getattr(request, 'user', None) if request else None
        if not _viewer_can_see_resources(user, instance):
            data.pop('leadership_acknowledged', None)
            data.pop('initiator_resources', None)
            data.pop('university_resources', None)
        return data

    def get_username(self, obj):
        # Return the represented user's username if delegated, otherwise the actual poster
        if obj.posted_on_behalf_of:
            return obj.posted_on_behalf_of.username
        return obj.user.username

    def get_numePrenume(self, obj):
        # Return the represented user's name if delegated, otherwise the actual poster
        if obj.posted_on_behalf_of:
            return f"{obj.posted_on_behalf_of.first_name} {obj.posted_on_behalf_of.last_name}".strip()
        return f"{obj.user.first_name} {obj.user.last_name}".strip()

    def get_documents(self, obj):
        return obj.documents if obj.documents else []

    def get_initiator_institution(self, obj):
        # Return the represented user's institution if delegated
        try:
            if obj.posted_on_behalf_of:
                return obj.posted_on_behalf_of.profile.university
            return obj.user.profile.university
        except:
            return None
    
    def get_posted_by_delegate(self, obj):
        """Check if this post was created by a delegate on behalf of someone else"""
        return obj.posted_on_behalf_of is not None

    def get_posted_on_behalf_of_name(self, obj):
        if obj.posted_on_behalf_of:
            return f"{obj.posted_on_behalf_of.first_name} {obj.posted_on_behalf_of.last_name}".strip()
        return None

    def get_actual_poster_name(self, obj):
        if obj.posted_on_behalf_of:
            return f"{obj.user.first_name} {obj.user.last_name}".strip()
        return None

    def get_actual_poster_username(self, obj):
        return obj.user.username