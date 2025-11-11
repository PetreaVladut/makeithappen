from django.urls import path

from .views import apply_to_idea, get_applicants_for_idea, get_user_applied_ideas, accept_applicant, reject_applicant, \
    get_user_notifications, mark_notification_as_read, mark_all_notifications_as_read

urlpatterns = [
    path('posts/apply/<int:idea_id>/', apply_to_idea, name='apply_to_idea'),
    path('posts/applicants/<int:idea_id>/', get_applicants_for_idea, name='get_applicants_for_idea'),

    path('posts/my-applications/', get_user_applied_ideas, name='my_applications'),
    path('posts/<int:idea_id>/accept/<int:applicant_id>/', accept_applicant, name='accept-applicant'),
    path('posts/<int:idea_id>/reject/<int:applicant_id>/', reject_applicant, name='reject-applicant'),
    path('notifications/', get_user_notifications),
    path('notifications/<int:notification_id>/read/', mark_notification_as_read),
    path('notifications/mark-all-read/', mark_all_notifications_as_read),

]