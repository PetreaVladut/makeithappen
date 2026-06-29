from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q
from django.contrib.auth.models import User
import uuid
from posts.models import IdeaPost, Team


class ApplicationHistory(models.Model):
    """Immutable log of application status changes per project, per user/team (inscrieri history)."""
    EVENT_CHOICES = [
        ('registered', 'Registered'),
        ('re_applied', 'Re-applied'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected'),
        ('withdrawn', 'Withdrawn'),
        ('withdrawn_accepted_elsewhere', 'Withdrawn (accepted elsewhere)'),
        ('withdrawn_not_accepted_in_time', 'Not accepted in time'),
        ('confirmed', 'Confirmed'),
        ('refused', 'Refused offer'),
    ]

    idea_post = models.ForeignKey(IdeaPost, on_delete=models.CASCADE, related_name='application_history')
    application_type = models.CharField(max_length=10, choices=[('individual', 'Individual'), ('team', 'Team')])
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    team = models.ForeignKey(Team, on_delete=models.CASCADE, null=True, blank=True)
    event = models.CharField(max_length=40, choices=EVENT_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.CheckConstraint(
                check=(
                    Q(application_type='individual', user__isnull=False, team__isnull=True) |
                    Q(application_type='team', user__isnull=True, team__isnull=False)
                ),
                name='application_history_user_or_team',
            ),
        ]

    def __str__(self):
        who = f"{self.user.username}" if self.user else f"Team {self.team.name}" if self.team else "?"
        return f"{who} @ idea {self.idea_post_id}: {self.event} at {self.created_at}"


class IdeaApplication(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),   # Offer from company; applicant can confirm or refuse within deadline
        ('confirmed', 'Confirmed'), # Applicant confirmed acceptance (irreversible)
        ('rejected', 'Rejected'),
        ('withdrawn', 'Withdrawn'), # Applicant withdrew or auto-withdrawn (accepted elsewhere)
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE)  # Studentul care aplica
    idea_post = models.ForeignKey(IdeaPost, on_delete=models.CASCADE, related_name='applications')  # Ideea la care aplica
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    answers = models.JSONField(blank=True, null=True, default=list)
    applied_at = models.DateTimeField(auto_now_add=True)
    accepted_at = models.DateTimeField(null=True, blank=True, help_text='When the company accepted the application (deadline for confirm starts here)')
    reminder_24h_sent_at = models.DateTimeField(null=True, blank=True, help_text='When the 24h-before-deadline reminder email was sent')

    class Meta:
        indexes = [
            models.Index(fields=['idea_post', 'status'], name='idea_app_post_status_idx'),
            models.Index(fields=['user', 'status'], name='idea_app_user_status_idx'),
            models.Index(fields=['idea_post', 'applied_at'], name='idea_app_post_applied_idx'),
        ]

    def __str__(self):
        return f"{self.user.username} applied to {self.idea_post.nume}"

class TeamApplication(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('confirmed', 'Confirmed'),
        ('rejected', 'Rejected'),
        ('withdrawn', 'Withdrawn'),
    ]

    team = models.ForeignKey(Team, on_delete=models.CASCADE)  # Echipa care aplica
    idea_post = models.ForeignKey(IdeaPost, on_delete=models.CASCADE, related_name='team_applications')  # Ideea la care aplica
    applied_by = models.ForeignKey(User, on_delete=models.CASCADE)  # User-ul care a aplicat in numele echipei (lider)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    answers = models.JSONField(blank=True, null=True, default=list)
    applied_at = models.DateTimeField(auto_now_add=True)
    accepted_at = models.DateTimeField(null=True, blank=True, help_text='When the company accepted (deadline for confirm starts here)')
    reminder_24h_sent_at = models.DateTimeField(null=True, blank=True, help_text='When the 24h-before-deadline reminder email was sent')

    class Meta:
        unique_together = ('team', 'idea_post')  # O echipă poate aplica o singură dată la aceeași idee
        indexes = [
            models.Index(fields=['idea_post', 'status'], name='team_app_post_status_idx'),
            models.Index(fields=['team', 'status'], name='team_app_team_status_idx'),
            models.Index(fields=['idea_post', 'applied_at'], name='team_app_post_applied_idx'),
        ]

    def __str__(self):
        return f"Team {self.team.name} applied to {self.idea_post.nume}"

class TeamApplicationLeftMember(models.Model):
    """Records a user who left (or was kicked from) a team that had an application on this project. Kept for history and view participants."""
    idea_post = models.ForeignKey(IdeaPost, on_delete=models.CASCADE, related_name='team_left_members')
    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name='left_members_per_idea')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    left_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-left_at']
        unique_together = ('idea_post', 'team', 'user')
        indexes = [
            models.Index(fields=['idea_post', 'team'], name='team_left_idea_team_idx'),
        ]
        verbose_name = 'Team application left member'
        verbose_name_plural = 'Team application left members'

    def __str__(self):
        return f"{self.user.username} left team {self.team.name} for idea {self.idea_post_id} at {self.left_at}"


class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Notification for {self.user.username}: {self.message[:30]}"


class ProjectFeedback(models.Model):
    APPLICATION_TYPE_CHOICES = [
        ('individual', 'Individual'),
        ('team', 'Team'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='project_feedback')
    idea_post = models.ForeignKey(IdeaPost, on_delete=models.CASCADE, related_name='feedback_entries')
    application_type = models.CharField(max_length=10, choices=APPLICATION_TYPE_CHOICES)
    involvement_description = models.TextField()
    activity_rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    learned_domain_specific = models.BooleanField()
    learned_domain_specific_details = models.TextField(blank=True, default='')
    learned_other_domain = models.BooleanField()
    learned_other_domain_details = models.TextField(blank=True, default='')
    mentorship_quality_rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    mentorship_description = models.TextField()
    project_results = models.TextField()
    innovation_potential = models.BooleanField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(fields=['user', 'idea_post'], name='unique_project_feedback_per_user'),
        ]

    def clean(self):
        self.learned_domain_specific_details = (self.learned_domain_specific_details or '').strip()
        self.learned_other_domain_details = (self.learned_other_domain_details or '').strip()
        if self.learned_domain_specific and not self.learned_domain_specific_details:
            raise ValidationError({
                'learned_domain_specific_details': 'This field is required when domain-specific learning is marked yes.'
            })
        if not self.learned_domain_specific:
            self.learned_domain_specific_details = ''
        if self.learned_other_domain and not self.learned_other_domain_details:
            raise ValidationError({
                'learned_other_domain_details': 'This field is required when other-domain learning is marked yes.'
            })
        if not self.learned_other_domain:
            self.learned_other_domain_details = ''

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Feedback by {self.user.username} for {self.idea_post.nume}"


class FormTemplate(models.Model):
    """Reusable dynamic form template configured by admin/call owner."""

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    # List of questions: [{id,label,type,required,options}]
    schema = models.JSONField(default=list, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_form_templates')
    updated_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='updated_form_templates')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['title', '-created_at']

    def __str__(self):
        return self.title


class CallFormDispatch(models.Model):
    """One sent form invitation per recipient for a call."""

    RECIPIENT_ROLE_CHOICES = [
        ('participant', 'Participant'),
        ('initiator', 'Initiator'),
    ]

    call = models.ForeignKey('posts.Call', on_delete=models.CASCADE, related_name='form_dispatches')
    template = models.ForeignKey(FormTemplate, on_delete=models.SET_NULL, null=True, blank=True, related_name='dispatches')
    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='call_form_dispatches')
    recipient_role = models.CharField(max_length=20, choices=RECIPIENT_ROLE_CHOICES)
    token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    sent_at = models.DateTimeField(null=True, blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    answers = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(fields=['call', 'recipient'], name='unique_call_form_dispatch_per_recipient'),
        ]

    def __str__(self):
        return f"{self.call_id} -> {self.recipient_id} ({self.recipient_role})"
