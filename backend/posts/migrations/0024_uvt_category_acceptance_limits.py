# Category-level: acceptance deadline hours, max confirm projects, max applications per applicant

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0023_uvtprojectcategory_allowed_apply_emails'),
    ]

    operations = [
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='acceptance_deadline_hours',
            field=models.PositiveIntegerField(blank=True, default=48, help_text="Hours the applicant has to confirm acceptance after being accepted (category-level; 0 = no limit)", null=True),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='max_confirm_acceptance_projects',
            field=models.PositiveIntegerField(blank=True, default=1, help_text="Max projects per applicant/team that can be in 'confirmed' state in this category; others become withdrawn", null=True),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='max_applications_per_applicant',
            field=models.PositiveIntegerField(blank=True, help_text='Max number of projects an applicant (individual or team) can apply to in this category', null=True),
        ),
    ]
