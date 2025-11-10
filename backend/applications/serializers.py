from rest_framework import serializers
from .models import IdeaApplication, Notification


class IdeaApplicationSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    cv = serializers.SerializerMethodField()
    numePrenume = serializers.SerializerMethodField()

    class Meta:
        model = IdeaApplication
        fields = ['id', 'idea_post', 'status', 'user_id', 'email', 'username', 'numePrenume', 'cv']

    def get_numePrenume(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip()

    def get_cv(self, obj):
        try:
            return obj.user.profile.cv.url if obj.user.profile.cv else None
        except:
            return None

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'message', 'is_read', 'created_at']
