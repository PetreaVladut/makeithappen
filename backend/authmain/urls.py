from django.urls import path
from .views import (
    RegisterView, LoginView, MeView, LogoutView, GoogleLoginView,
    UvtDecodeView, UvtLoginView, MicrosoftLoginView, UploadCVView, UserPublicProfileView, 
    AllUsersView, ActivityLogsView, SetRoleView, SendDeleteConfirmationCodeView, 
    ConfirmDeleteUserView, ResetRoleSelectionView, GetUserDetailsView, AdminTeamsStatsView, AdminTeamDetailView,
    GetInitiatorsListView, InstitutionListView, InstitutionDetailView, 
    InstitutionImportCSVView, InstitutionTypesView,
    ForgotPasswordRequestView, ForgotPasswordConfirmView, ChangePasswordRequestView,
    ChangePasswordView,
    ProblemReportListCreateView, ProblemReportDetailView,
    ProblemReportAttachmentDownloadView,
    ProblemReportUpdateStatusView, ProblemReportSendMessageView,
    ExportUsersCSVView, ExportProjectsCSVView, ExportCallsCSVView, ExportLogsCSVView,
)
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('me/', MeView.as_view(), name='me'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('forgot-password-request/', ForgotPasswordRequestView.as_view(), name='forgot-password-request'),
    path('forgot-password-confirm/', ForgotPasswordConfirmView.as_view(), name='forgot-password-confirm'),
    path('change-password-request/', ChangePasswordRequestView.as_view(), name='change-password-request'),
    path('change-password/', ChangePasswordView.as_view(), name='change-password'),
    path('google-login/', GoogleLoginView.as_view(), name='google-login'),

    path('google-oauth/', GoogleLoginView.as_view(), name='google-oauth'),

    path('uvt-login/', UvtLoginView.as_view(), name='uvt-login'),
    path('euvt-decode/', UvtDecodeView.as_view(), name='euvt-decode'),
    path('microsoft-login/', MicrosoftLoginView.as_view(), name='microsoft-login'),
    path('upload-cv/', UploadCVView.as_view(), name='upload-cv'),
    path('user-profile/<int:user_id>/', UserPublicProfileView.as_view(), name='user-profile'),
    path('users/', AllUsersView.as_view(), name='all-users'),
    path('users/<int:user_id>/', AllUsersView.as_view(), name='update-user'),
    path('users/<int:user_id>/send-delete-code/', SendDeleteConfirmationCodeView.as_view(), name='send-delete-code'),
    path('users/<int:user_id>/confirm-delete/', ConfirmDeleteUserView.as_view(), name='confirm-delete'),
    path('users/<int:user_id>/reset-role-selection/', ResetRoleSelectionView.as_view(), name='reset-role-selection'),
    path('users/<int:user_id>/details/', GetUserDetailsView.as_view(), name='user-details'),
    path('admin/teams-stats/', AdminTeamsStatsView.as_view(), name='admin-teams-stats'),
    path('admin/teams-stats/<int:team_id>/', AdminTeamDetailView.as_view(), name='admin-team-detail'),
    path('activity-logs/', ActivityLogsView.as_view(), name='activity-logs'),
    path('set-role/', SetRoleView.as_view(), name='set-role'),
    path('initiators/', GetInitiatorsListView.as_view(), name='initiators-list'),  # For delegate role
    
    # Institution management (Admin only)
    path('institutions/', InstitutionListView.as_view(), name='institutions-list'),
    path('institutions/<int:pk>/', InstitutionDetailView.as_view(), name='institution-detail'),
    path('institutions/import/', InstitutionImportCSVView.as_view(), name='institutions-import'),
    path('institutions/types/', InstitutionTypesView.as_view(), name='institution-types'),

    # Problem reports (Report a problem)
    path('reports/', ProblemReportListCreateView.as_view(), name='problem-report-list-create'),
    path('reports/<int:report_id>/', ProblemReportDetailView.as_view(), name='problem-report-detail'),
    path('reports/<int:report_id>/attachments/<int:attachment_id>/', ProblemReportAttachmentDownloadView.as_view(), name='problem-report-attachment-download'),
    path('reports/<int:report_id>/status/', ProblemReportUpdateStatusView.as_view(), name='problem-report-update-status'),
    path('reports/<int:report_id>/send-message/', ProblemReportSendMessageView.as_view(), name='problem-report-send-message'),

    # Admin CSV exports
    path('exports/users.csv', ExportUsersCSVView.as_view(), name='export-users-csv'),
    path('exports/projects.csv', ExportProjectsCSVView.as_view(), name='export-projects-csv'),
    path('exports/calls.csv', ExportCallsCSVView.as_view(), name='export-calls-csv'),
    path('exports/logs.csv', ExportLogsCSVView.as_view(), name='export-logs-csv'),
]
