from django.urls import path

from .views import (
    apply_to_idea, get_applicants_for_idea, get_user_applied_ideas, accept_applicant, reject_applicant,
    get_user_notifications, mark_notification_as_read, mark_all_notifications_as_read,
    apply_team_to_idea, get_team_applicants_for_idea, accept_team_applicant, reject_team_applicant,
    get_user_team_applied_ideas, check_user_team_status, check_application_status,
    delete_individual_application, delete_team_application,
    withdraw_individual_application, withdraw_team_application,
    confirm_acceptance_individual, confirm_acceptance_team, refuse_acceptance_individual, refuse_acceptance_team,
    check_profile_complete_endpoint,
    accepted_participants_export, collective_projects_export,
    get_application_history,
    initiator_registrations,
    initiator_registrations_export,
    list_initiators,
    project_feedback,
    form_templates,
    form_template_detail,
    call_forms_overview,
    call_form_results,
    call_form_results_ecsv,
    call_form_results_stats,
    form_access_by_token,
    call_form_resend,
)

urlpatterns = [
    # Individual applications
    path('posts/apply/<int:idea_id>/', apply_to_idea, name='apply_to_idea'),
    path('posts/applicants/<int:idea_id>/', get_applicants_for_idea, name='get_applicants_for_idea'),
    path('posts/<int:idea_id>/accepted-participants-export/', accepted_participants_export, name='accepted_participants_export'),
    path('posts/my-applications/', get_user_applied_ideas, name='my_applications'),
    path('posts/<int:idea_id>/accept/<int:applicant_id>/', accept_applicant, name='accept-applicant'),
    path('posts/<int:idea_id>/reject/<int:applicant_id>/', reject_applicant, name='reject-applicant'),
    path('posts/<int:idea_id>/delete-application/<int:applicant_id>/', delete_individual_application, name='delete-individual-application'),
    
    # Team applications
    path('posts/apply-team/<int:idea_id>/', apply_team_to_idea, name='apply_team_to_idea'),
    path('posts/team-applicants/<int:idea_id>/', get_team_applicants_for_idea, name='get_team_applicants_for_idea'),
    path('posts/<int:idea_id>/accept-team/<int:team_id>/', accept_team_applicant, name='accept-team-applicant'),
    path('posts/<int:idea_id>/reject-team/<int:team_id>/', reject_team_applicant, name='reject-team-applicant'),
    path('posts/<int:idea_id>/delete-team-application/<int:team_id>/', delete_team_application, name='delete-team-application'),
    path('posts/my-team-applications/', get_user_team_applied_ideas, name='my_team_applications'),
    path('team-status/', check_user_team_status, name='check_user_team_status'),
    path('posts/<int:idea_id>/application-status/', check_application_status, name='check_application_status'),
    path('posts/<int:idea_id>/application-history/', get_application_history, name='get_application_history'),
    path('posts/<int:idea_id>/feedback/', project_feedback, name='project_feedback'),
    # User self-withdraw
    path('posts/<int:idea_id>/withdraw/', withdraw_individual_application, name='withdraw-individual-application'),
    path('posts/<int:idea_id>/withdraw-team/', withdraw_team_application, name='withdraw-team-application'),
    # Confirm / refuse acceptance (after company accepted)
    path('posts/<int:idea_id>/confirm-acceptance/', confirm_acceptance_individual, name='confirm-acceptance-individual'),
    path('posts/<int:idea_id>/confirm-acceptance-team/', confirm_acceptance_team, name='confirm-acceptance-team'),
    path('posts/<int:idea_id>/refuse-acceptance/', refuse_acceptance_individual, name='refuse-acceptance-individual'),
    path('posts/<int:idea_id>/refuse-acceptance-team/', refuse_acceptance_team, name='refuse-acceptance-team'),
    
    # Notifications
    path('notifications/', get_user_notifications),
    path('notifications/<int:notification_id>/read/', mark_notification_as_read),
    path('notifications/mark-all-read/', mark_all_notifications_as_read),
    
    # Profile check
    path('profile/check-complete/', check_profile_complete_endpoint, name='check-profile-complete'),
    # Admin: export all UVT collective projects' participants
    path('collective-projects-export/', collective_projects_export, name='collective_projects_export'),
    # Initiator (and admin/sub_admin): registrations across own published projects
    path('initiator-registrations/', initiator_registrations, name='initiator_registrations'),
    path('initiator-registrations-export/', initiator_registrations_export, name='initiator_registrations_export'),
    path('initiators-list/', list_initiators, name='list_initiators'),

    # Call forms
    path('form-templates/', form_templates, name='form_templates'),
    path('form-templates/<int:template_id>/', form_template_detail, name='form_template_detail'),
    path('call-forms/', call_forms_overview, name='call_forms_overview'),
    path('call-forms/<int:call_id>/results/', call_form_results, name='call_form_results'),
    path('call-forms/<int:call_id>/results.ecsv', call_form_results_ecsv, name='call_form_results_ecsv'),
    path('call-forms/<int:call_id>/results.stats.csv', call_form_results_stats, name='call_form_results_stats'),
    path('call-forms/<int:call_id>/resend/', call_form_resend, name='call_form_resend'),
    path('forms/access/<uuid:token>/', form_access_by_token, name='form_access_by_token'),
]