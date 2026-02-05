# UVT Project Category settings: end date, restrictions, application mode, faculty logos

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0018_ideapost_contact_persons'),
    ]

    operations = [
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='restrict_end_date',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='fixed_end_date',
            field=models.DateField(blank=True, help_text='Used when restrict_end_date is True', null=True),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='restriction_faculty',
            field=models.CharField(blank=True, max_length=200, null=True),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='restriction_study_type',
            field=models.CharField(blank=True, max_length=100, null=True),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='restriction_specializations',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='restriction_study_years',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='application_mode',
            field=models.CharField(
                choices=[('both', 'Both (individual and team)'), ('individual_only', 'Individual only'), ('team_only', 'Team only')],
                default='both',
                help_text="Restrict application to individual only, team only, or both",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='faculty_logos',
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
