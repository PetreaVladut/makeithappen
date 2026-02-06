from django.db import models
from django.contrib.auth.models import User
from posts.models import IdeaPost, Team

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

    class Meta:
        unique_together = ('team', 'idea_post')  # O echipă poate aplica o singură dată la aceeași idee

    def __str__(self):
        return f"Team {self.team.name} applied to {self.idea_post.nume}"

class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Notification for {self.user.username}: {self.message[:30]}"
