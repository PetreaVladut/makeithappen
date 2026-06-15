from django.db import models
from django.contrib.auth.models import User
from .access import PERMISSION_DEFINITIONS

class UserProfile(models.Model):
    ROLE_CHOICES = [
        ('student', 'Student'),
        ('initiator', 'Initiator de Idei'),
        ('delegate', 'Delegate'),  # Can post on behalf of other initiators/institutions - admin-assigned only
        ('call_owner', 'Call Owner'),  # Admin-assigned only
        ('admin', 'Administrator'),
        ('sub_admin', 'Sub-Administrator'),  # Read-only admin; only export actions allowed
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='student')
    faculty = models.CharField(max_length=100, blank=True, null=True)
    university = models.CharField(max_length=200, blank=True, null=True)  # Institution/Company/University
    cv = models.FileField(upload_to='cv_files/', null=True, blank=True)
    phone = models.CharField(max_length=30, blank=True, null=True)  # Full phone number with prefix (e.g., +40123456789)
    position = models.CharField(max_length=100, blank=True, null=True)  # Position/Function
    last_post_time = models.DateTimeField(null=True, blank=True) # salveaza ultimul moment cand a fost facuta o postare pentru verificarea cooldown-ului
    role_selected = models.BooleanField(default=False)  # Tracks if user has selected their role (for social login users)
    
    # e-UVT student specific fields
    study_type = models.CharField(max_length=100, blank=True, null=True)  # e.g., "Studii universitare de licență"
    study_program = models.CharField(max_length=100, blank=True, null=True)  # e.g., "Informatică"
    specialization = models.CharField(max_length=500, blank=True, null=True)  # e.g., "Informatică engleză"
    study_year = models.CharField(max_length=10, blank=True, null=True)  # e.g., "3"
    # Other enrollment contexts (e.g. second faculty). List of raw strings: "Facultatea|Tip|Program|Specializare|...".
    # Main context stays in faculty + study_type/study_program/specialization/study_year.
    other_contexts = models.JSONField(default=list, blank=True)  # list of str

    # ESCO fields for standardized job occupation + skill URIs and labels
    esco_occupation_uri = models.CharField(max_length=500, blank=True, null=True)
    esco_occupation_label = models.CharField(max_length=255, blank=True, null=True)
    esco_skills = models.JSONField(default=list, blank=True)  # list of {uri,label}

    class Meta:
        permissions = PERMISSION_DEFINITIONS

    def __str__(self):
        return f"{self.user.username} ({self.role})"

class ActivityLog(models.Model):
    ACTION_CHOICES = [
        ('register', 'User Registration'),
        ('profile_update', 'Profile Update'),
        ('profile_cv_upload', 'CV Upload'),
        ('post_created', 'Post Created'),
        ('post_updated', 'Post Updated'),
        ('post_deleted', 'Post Deleted'),
        ('post_review_approved', 'Post Review Approved'),
        ('post_review_rejected', 'Post Review Rejected'),
        ('post_revision_requested', 'Post Revision Requested'),
        ('call_created', 'Call Created'),
        ('call_updated', 'Call Updated'),
        ('call_deleted', 'Call Deleted'),
        ('call_reordered', 'Call Reordered'),
        ('application_submitted', 'Application Submitted'),
        ('application_withdrawn', 'Application Withdrawn'),
        ('application_accepted', 'Application Accepted'),
        ('application_rejected', 'Application Rejected'),
        ('application_confirmed', 'Application Confirmed (by applicant)'),
        ('application_refused', 'Application Refused (by applicant)'),
        ('team_created', 'Team Created'),
        ('team_joined', 'Team Joined'),
        ('team_left', 'Team Left'),
        ('export_projects_csv', 'Export Projects CSV'),
        ('export_calls_csv', 'Export Calls CSV'),
        ('export_users_csv', 'Export Users CSV'),
        ('export_logs_csv', 'Export Logs CSV'),
        ('login', 'Login'),
        ('google_login', 'Google Login'),
        ('microsoft_login', 'Microsoft Login'),
        ('uvt_login', 'UVT Login'),
        ('logout', 'Logout'),
        ('other', 'Other'),
    ]

    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='activity_logs')
    action = models.CharField(max_length=50, choices=ACTION_CHOICES, default='other')
    description = models.TextField()
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=255, blank=True, null=True)
    method = models.CharField(max_length=10, blank=True, null=True)  # GET, POST, PUT, DELETE, etc.
    path = models.CharField(max_length=500, blank=True, null=True)  # API endpoint path
    status_code = models.IntegerField(null=True, blank=True)
    request_data = models.JSONField(null=True, blank=True)  # Store request payload
    response_data = models.JSONField(null=True, blank=True)  # Store response data (if needed)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['-created_at']),
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['action', '-created_at']),
        ]

    def __str__(self):
        username = self.user.username if self.user else 'Anonymous'
        return f"{username} - {self.action} - {self.created_at}"


class Institution(models.Model):
    """
    Normalized institution/company table.
    Used to standardize institution names and enable proper filtering for delegates.
    """
    INSTITUTION_TYPES = [
        ('university', 'University'),
        ('company', 'Company'),
        ('ngo', 'NGO / Non-Profit'),
        ('government', 'Government Agency'),
        ('research', 'Research Institute'),
        ('other', 'Other'),
    ]
    
    name = models.CharField(max_length=255, unique=True)  # Primary name
    short_name = models.CharField(max_length=50, blank=True, null=True)  # e.g., "UVT"
    institution_type = models.CharField(max_length=20, choices=INSTITUTION_TYPES, default='company')
    aliases = models.JSONField(default=list, blank=True)  # Alternative names ["Universitatea de Vest", "West University"]
    city = models.CharField(max_length=100, blank=True, null=True)
    country = models.CharField(max_length=100, default='Romania')
    website = models.URLField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['name']
        verbose_name = 'Institution'
        verbose_name_plural = 'Institutions'
    
    def __str__(self):
        if self.short_name:
            return f"{self.name} ({self.short_name})"
        return self.name
    
    def matches_name(self, search_name):
        """Check if a given name matches this institution (including aliases)"""
        search_lower = search_name.lower().strip()
        if search_lower == self.name.lower():
            return True
        if self.short_name and search_lower == self.short_name.lower():
            return True
        for alias in self.aliases:
            if search_lower == alias.lower():
                return True
        return False


class ProblemReport(models.Model):
    """User-reported bugs/problems. Visible in Admin Dashboard with status Unresolved/Resolved."""
    STATUS_CHOICES = [
        ('unresolved', 'Unresolved'),
        ('resolved', 'Resolved'),
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='problem_reports')
    subject = models.CharField(max_length=255)
    description = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='unresolved')
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='resolved_reports')
    resolution_message = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.subject} ({self.get_status_display()})"


class ProblemReportAttachment(models.Model):
    """File attached to a problem report. Max 3 per report; allowed: .jpg, .jpeg, .png, .pdf. Deleted when report is resolved."""
    problem_report = models.ForeignKey(ProblemReport, on_delete=models.CASCADE, related_name='attachments')
    file = models.FileField(upload_to='reports/')
    original_name = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ['id']
