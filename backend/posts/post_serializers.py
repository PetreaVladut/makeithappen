import os
import uuid

from django.utils.timezone import now
from rest_framework import serializers

from django.conf import settings
from rest_framework.exceptions import ValidationError

from posts.models import IdeaPost, Industry, Team, TeamMember


class PostSerializer(serializers.ModelSerializer):
    industrie = serializers.PrimaryKeyRelatedField(
        queryset=Industry.objects.all(),
        error_messages={'does_not_exist': 'The selected industry does not exist.'}
    )
    username = serializers.SerializerMethodField()
    numePrenume = serializers.SerializerMethodField()
    documents = serializers.SerializerMethodField()
    partner_institution = serializers.CharField(required=False, allow_null=True)
    initiator_institution = serializers.SerializerMethodField()

    class Meta:
        model = IdeaPost
        fields = (
            'id', 'user', 'nume', 'industrie', 'descriere',
            'data_inceput', 'data_final', 'nr_de_utilizatori',
            'nr_max_de_utilizatori', 'enable_disable',
            'username', 'numePrenume', 'isPending', 'documents', 'application_questions', 'team_application_questions', 'milestones', 'partner_institution', 'is_uvt_collective', 'uvt_restrictions', 'created_at', 'initiator_institution'
        )
        read_only_fields = ['user', 'created_at']

    def get_username(self, obj):
        return obj.user.username

    def get_numePrenume(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip()

    def get_documents(self, obj):
        return obj.documents if obj.documents else []

    def get_initiator_institution(self, obj):
        try:
            return obj.user.profile.university
        except:
            return None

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
        
        # Validate milestones
        milestones = data.get('milestones', [])
        start_date = data.get('data_inceput')
        end_date = data.get('data_final')
        
        if milestones and start_date and end_date:
            from datetime import datetime
            for idx, milestone in enumerate(milestones):
                if not milestone.get('title') or not milestone.get('date'):
                    raise serializers.ValidationError({"milestones": f"Milestone {idx + 1} must have both title and date."})
                try:
                    milestone_date = datetime.strptime(milestone['date'], '%Y-%m-%d').date()
                    if milestone_date < start_date or milestone_date > end_date:
                        raise serializers.ValidationError({
                            "milestones": f"Milestone '{milestone['title']}' date must be between start date and end date."
                        })
                except ValueError:
                    raise serializers.ValidationError({"milestones": f"Milestone {idx + 1} has invalid date format."})
        
        return data

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['user'] = request.user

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

    class Meta:
        model = IdeaPost
        fields = ('id', 'user', 'nume', 'industrie', 'descriere',
                  'data_inceput', 'data_final', 'nr_de_utilizatori',
                  'nr_max_de_utilizatori', 'username', 'numePrenume', 'documents', 'application_questions', 'team_application_questions', 'milestones', 'partner_institution', 'is_uvt_collective', 'uvt_restrictions', 'created_at', 'initiator_institution')
        read_only_fields = ['user', 'created_at']

    def get_username(self, obj):
        return obj.user.username

    def get_numePrenume(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip()

    def get_documents(self, obj):
        return obj.documents if obj.documents else []

    def get_initiator_institution(self, obj):
        try:
            return obj.user.profile.university
        except:
            return None