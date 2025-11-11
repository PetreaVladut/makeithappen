from django.contrib import admin
from .models import IdeaApplication, TeamApplication, Notification

@admin.register(IdeaApplication)
class IdeaApplicationAdmin(admin.ModelAdmin):
    list_display = ('user', 'idea_post', 'status', 'applied_at')
    list_filter = ('status', 'applied_at')
    search_fields = ('user__username', 'idea_post__nume')

@admin.register(TeamApplication)
class TeamApplicationAdmin(admin.ModelAdmin):
    list_display = ('team', 'idea_post', 'applied_by', 'status', 'applied_at')
    list_filter = ('status', 'applied_at')
    search_fields = ('team__name', 'idea_post__nume', 'applied_by__username')

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('user', 'message', 'is_read', 'created_at')
    list_filter = ('is_read', 'created_at')
    search_fields = ('user__username', 'message')
