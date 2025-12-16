from django.db import models
from django.contrib.auth.models import User

class UserProfile(models.Model):
    ROLE_CHOICES = [
        ('student', 'Student'),
        ('admin', 'Administrator'),
        ('initiator', 'Initiator de Idei'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='student')
    faculty = models.CharField(max_length=100, blank=True, null=True)
    university = models.CharField(max_length=100, blank=True, null=True)
    cv = models.FileField(upload_to='cv_files/', null=True, blank=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    last_post_time = models.DateTimeField(null=True, blank=True) # salveaza ultimul moment cand a fost facuta o postare pentru verificarea cooldown-ului

    def __str__(self):
        return f"{self.user.username} ({self.role})"