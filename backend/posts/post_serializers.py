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
        error_messages={'does_not_exist': 'Industria selectată nu există.'}
    )
    username = serializers.SerializerMethodField()
    numePrenume = serializers.SerializerMethodField()
    documents = serializers.SerializerMethodField()

    class Meta:
        model = IdeaPost
        fields = (
            'id', 'user', 'nume', 'industrie', 'descriere',
            'data_inceput', 'data_final', 'nr_de_utilizatori',
            'nr_max_de_utilizatori', 'enable_disable',
            'username', 'numePrenume', 'isPending', 'documents'
        )
        read_only_fields = ['user']

    def get_username(self, obj):
        return obj.user.username

    def get_numePrenume(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip()

    def get_documents(self, obj):
        return obj.documents if obj.documents else []

    def validate_data_inceput(self, value):
        today = now().date()
        if value < today:
            raise serializers.ValidationError("Data de început nu poate fi în trecut.")
        return value

    def validate(self, data):
        if "data_inceput" in data and "data_final" in data:
            if data["data_final"] < data["data_inceput"]:
                raise serializers.ValidationError({
                    "data_final": "Data de final trebuie să fie după data de început."
                })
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
        error_messages={'does_not_exist': 'Industria selectată nu există.'}
    )

    username = serializers.SerializerMethodField()
    numePrenume = serializers.SerializerMethodField()
    documents = serializers.SerializerMethodField()

    class Meta:
        model = IdeaPost
        fields = ('id', 'user', 'nume', 'industrie', 'descriere',
                  'data_inceput', 'data_final', 'nr_de_utilizatori',
                  'nr_max_de_utilizatori', 'username', 'numePrenume', 'documents')
        read_only_fields = ['user']

    def get_username(self, obj):
        return obj.user.username

    def get_numePrenume(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip()

    def get_documents(self, obj):
        return obj.documents if obj.documents else []