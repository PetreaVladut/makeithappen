from django.contrib.postgres.fields import ArrayField
from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db.models import JSONField
from django.utils.timezone import now
from django.conf import settings


# Modelul pentru ideea care va fi stocata in baza de date
class IdeaPost(models.Model):
    POST_TYPE_CHOICES = [
        ('idea', 'Idea'),
        ('call', 'Call'),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    posted_on_behalf_of = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='delegated_posts',
        help_text='The user/institution on whose behalf this idea was posted (for delegat role)'
    )
    nume = models.CharField(max_length=100)
    industrie = models.ForeignKey('Industry', on_delete=models.PROTECT)
    descriere = models.TextField()
    data_inceput = models.DateField()
    data_final = models.DateField()
    nr_de_utilizatori = models.PositiveIntegerField(default=0)
    nr_max_de_utilizatori = models.PositiveIntegerField(default=0)
    post_type = models.CharField(max_length=10, choices=POST_TYPE_CHOICES, default='idea')
    enable_disable = models.BooleanField(default=True)
    isPending = models.BooleanField(default=True)
    documents = JSONField(blank=True, null=True, default=list)
    application_questions = JSONField(blank=True, null=True, default=list)  # For individual applicants
    team_application_questions = JSONField(blank=True, null=True, default=list)  # For team applicants
    milestones = JSONField(blank=True, null=True, default=list)  # List of {title: str, date: str} between start and end
    contact_persons = JSONField(blank=True, null=True, default=list)  # List of {name: str, email: str}
    leadership_acknowledged = models.BooleanField(default=False)
    initiator_resources = JSONField(blank=True, null=True, default=list)  # List of {title: str, details: str}
    university_resources = JSONField(blank=True, null=True, default=list)  # List of {title: str, details: str}
    partner_institution = models.CharField(max_length=255, blank=True, null=True)
    is_uvt_collective = models.BooleanField(default=False)  # UVT-exclusive collective projects
    uvt_restrictions = JSONField(blank=True, null=True, default=list)  # List of {faculty: str, specializations: [str]}
    uvt_category = models.ForeignKey(
        'Call',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='projects',
        help_text='Call this project belongs to; null = Uncategorized'
    )
    selected_learning_outcomes = JSONField(blank=True, null=True, default=list)  # list of {uri,label} chosen from parent call pool
    revision_requested = models.BooleanField(default=False)  # Call owner edited & sent the challenge back for re-approval
    revision_note = models.TextField(blank=True, null=True)  # Optional suggestion note from the call owner when sending back
    revision_metadata = JSONField(blank=True, null=True, default=dict)  # Structured revision payload for initiator review/highlights
    created_at = models.DateTimeField(auto_now_add=True)
    last_edited_at = models.DateTimeField(blank=True, null=True)  # Track last edit (display); rate limit 3/24h via cache


    def clean(self):
        today = now().date()
        # Coerce string dates to date objects when clean() is called before Django field conversion (e.g. via objects.create())
        from django.utils.dateparse import parse_date
        if isinstance(self.data_inceput, str):
            self.data_inceput = parse_date(self.data_inceput)
        if isinstance(self.data_final, str):
            self.data_final = parse_date(self.data_final)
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
        for field in ('application_questions', 'team_application_questions', 'milestones', 'contact_persons', 'initiator_resources', 'university_resources'):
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

class Call(models.Model):
    """Calls for projects. Admin and call_owner create/edit; order for display."""
    APPLICATION_MODES = [
        ('both', 'Both (individual and team)'),
        ('individual_only', 'Individual only'),
        ('team_only', 'Team only'),
    ]
    SUBMISSION_POLICY_CHOICES = [
        ('unique_submissions', 'Unique submissions under the call'),
        ('multiple_single_acceptance', 'Multiple submissions with single acceptance'),
        ('multiple_multiple_acceptance', 'Multiple submissions with multiple acceptance'),
    ]
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=100, unique=True)
    order = models.PositiveIntegerField(default=0, help_text="Display order; lower = first")
    description = models.TextField(blank=True, default='', help_text="Description of this call")
    logo = models.FileField(upload_to='call_logos/', null=True, blank=True)
    learning_outcomes = models.TextField(blank=True, default='', help_text="Optional learning outcomes for this call")
    learning_outcomes_pool = JSONField(default=list, blank=True, help_text="List of ESCO outcomes available for projects in this call")
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='owned_calls',
        help_text='The call_owner user who created/manages this call'
    )

    # End date: when adding a post in this category, end date can be fixed and locked
    restrict_end_date = models.BooleanField(default=False)
    fixed_end_date = models.DateField(null=True, blank=True, help_text="Used when restrict_end_date is True")

    # Restrictions shown as read-only in add project (faculty / study type / specialization / year)
    restriction_faculty = models.CharField(max_length=200, blank=True, null=True)
    restriction_study_type = models.CharField(max_length=100, blank=True, null=True)
    restriction_specializations = JSONField(default=list, blank=True)  # list of strings
    restriction_study_years = JSONField(default=list, blank=True)  # list of strings e.g. ["1","2"]

    application_mode = models.CharField(
        max_length=20, choices=APPLICATION_MODES, default='both',
        help_text="Restrict application to individual only, team only, or both"
    )
    submission_policy = models.CharField(
        max_length=40,
        choices=SUBMISSION_POLICY_CHOICES,
        default='multiple_single_acceptance',
        help_text="Control whether a participant can keep only one active submission or only one accepted offer inside this call"
    )

    # If True, initiator can edit restriction fields not set by category (e.g. study type, specializations, years).
    # If False, only category preset is used and initiator cannot change restrictions.
    allow_initiator_modify_restrictions = models.BooleanField(
        default=True,
        help_text="Allow initiator to modify restriction fields (study type, specializations, years) not fixed by this category"
    )

    # Emails that can apply to projects in this category regardless of academic context (e.g. recontractare/restanta)
    allowed_apply_emails = models.JSONField(
        default=list,
        blank=True,
        help_text="List of email addresses that may apply regardless of faculty/specialization/year"
    )

    # Acceptance flow: after company accepts, applicant has this many hours to CONFIRM ACCEPTANCE (null = feature off / no deadline)
    acceptance_deadline_hours = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Hours the applicant has to confirm acceptance after being accepted (category-level; null = option off)"
    )
    # Max number of projects one applicant/team can confirm acceptance for (in this category); rest become withdrawn
    max_confirm_acceptance_projects = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Max projects per applicant/team that can be in 'confirmed' state in this category (null = option off)"
    )
    # Max applications per applicant/team in this category (null = no limit)
    max_applications_per_applicant = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Max number of projects an applicant (individual or team) can apply to in this category"
    )

    # Team size restrictions: when True, min_team_size and max_team_size apply; teams outside range cannot apply
    team_size_restrictions = models.BooleanField(
        default=False,
        help_text="If enabled, only teams with size between min and max (inclusive) can apply in this category"
    )
    min_team_size = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Minimum number of members in a team to apply (required if team_size_restrictions is True)"
    )
    max_team_size = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Maximum number of members in a team to apply (required if team_size_restrictions is True; must be > min_team_size)"
    )

    # Optional participant/initiator feedback form dispatched by email at release date.
    call_form_template = models.ForeignKey(
        'applications.FormTemplate',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='calls',
    )
    call_form_release_at = models.DateTimeField(null=True, blank=True)
    call_form_dispatched_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['order', 'name']
        verbose_name = 'Call'
        verbose_name_plural = 'Calls'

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