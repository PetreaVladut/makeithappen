from django.contrib.postgres.fields import ArrayField
from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db.models import JSONField
from django.utils.timezone import now
from django.conf import settings


# Modelul pentru ideea care va fi stocata in baza de date
class IdeaPost(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    posted_on_behalf_of = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='delegated_posts',
        help_text='The user/institution on whose behalf this idea was posted (for delegat role)'
    )
    nume = models.CharField(max_length=45)
    industrie = models.ForeignKey('Industry', on_delete=models.PROTECT)
    descriere = models.TextField()
    data_inceput = models.DateField()
    data_final = models.DateField()
    nr_de_utilizatori = models.PositiveIntegerField(default=0)
    nr_max_de_utilizatori = models.PositiveIntegerField(default=0)
    enable_disable = models.BooleanField(default=True)
    isPending = models.BooleanField(default=True)
    documents = JSONField(blank=True, null=True, default=list)
    application_questions = JSONField(blank=True, null=True, default=list)  # For individual applicants
    team_application_questions = JSONField(blank=True, null=True, default=list)  # For team applicants
    milestones = JSONField(blank=True, null=True, default=list)  # List of {title: str, date: str} between start and end
    partner_institution = models.CharField(max_length=255, blank=True, null=True)
    is_uvt_collective = models.BooleanField(default=False)  # UVT-exclusive collective projects
    uvt_restrictions = JSONField(blank=True, null=True, default=list)  # List of {faculty: str, specializations: [str]}
    uvt_category = models.ForeignKey(
        'UVTProjectCategory',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='uvt_posts',
        help_text='Category for UVT collective projects; null = Uncategorized'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    last_edited_at = models.DateTimeField(blank=True, null=True)  # Track last edit (display); rate limit 3/24h via cache


    def clean(self):
        today = now().date()
        # Start date cannot be in the past when creating; when updating, allow keeping existing date, reject if changed to past
        if self.data_inceput < today:
            if not self.pk:
                raise ValidationError({"data_inceput": "Start date cannot be in the past."})
            try:
                existing = IdeaPost.objects.filter(pk=self.pk).values_list("data_inceput", flat=True).first()
                if existing is None or self.data_inceput != existing:
                    raise ValidationError({"data_inceput": "Start date cannot be in the past."})
            except IdeaPost.DoesNotExist:
                raise ValidationError({"data_inceput": "Start date cannot be in the past."})
        if self.data_final < self.data_inceput:
            raise ValidationError({"data_final": "End date must be after start date."})
        
        # Normalize JSON list fields (single object from old/corrupt save -> wrap in list)
        for field in ('application_questions', 'team_application_questions', 'milestones'):
            val = getattr(self, field, None)
            if val is not None and isinstance(val, dict) and not isinstance(val, list):
                setattr(self, field, [val])
            elif val is not None and not isinstance(val, list):
                setattr(self, field, [])

        # Validate milestones dates (skip non-dict items; they may exist from old/corrupt data)
        if self.milestones and isinstance(self.milestones, list):
            from datetime import datetime
            valid = []
            for idx, milestone in enumerate(self.milestones):
                if not isinstance(milestone, dict):
                    continue
                if not milestone.get('title') or not milestone.get('date'):
                    raise ValidationError({"milestones": f"Milestone {idx + 1} must have both title and date."})
                try:
                    milestone_date = datetime.strptime(milestone['date'], '%Y-%m-%d').date()
                    if milestone_date < self.data_inceput or milestone_date > self.data_final:
                        raise ValidationError({
                            "milestones": f"Milestone '{milestone['title']}' date must be between start date and end date."
                        })
                except (ValueError, TypeError):
                    raise ValidationError({"milestones": f"Milestone {idx + 1} has invalid date format."})
                valid.append(milestone)
            self.milestones = valid

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.nume

class UVTProjectCategory(models.Model):
    """Categories for UVT collective projects. Admin-only create/edit; order for display."""
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=100, unique=True)
    order = models.PositiveIntegerField(default=0, help_text="Display order; lower = first")

    class Meta:
        ordering = ['order', 'name']
        verbose_name = 'UVT Project Category'
        verbose_name_plural = 'UVT Project Categories'

    def __str__(self):
        return self.name


class Industry(models.Model):
    id = models.PositiveSmallIntegerField(primary_key=True)
    code = models.CharField(max_length=10, unique=True)
    label = models.CharField(max_length=100)

    def __str__(self):
        return self.label


class Team(models.Model):
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=10, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

class TeamMember(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    team = models.ForeignKey(Team, related_name="members", on_delete=models.CASCADE)
    is_leader = models.BooleanField(default=False)
    is_founder = models.BooleanField(default=False)

    class Meta:
        unique_together = ('user', 'team')