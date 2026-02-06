# Acceptance flow options off by default (null = option disabled)

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0024_uvt_category_acceptance_limits'),
    ]

    operations = [
        migrations.AlterField(
            model_name='uvtprojectcategory',
            name='acceptance_deadline_hours',
            field=models.PositiveIntegerField(blank=True, help_text='Hours the applicant has to confirm acceptance after being accepted (category-level; null = option off)', null=True),
        ),
        migrations.AlterField(
            model_name='uvtprojectcategory',
            name='max_confirm_acceptance_projects',
            field=models.PositiveIntegerField(blank=True, help_text='Max projects per applicant/team that can be in \'confirmed\' state in this category (null = option off)', null=True),
        ),
    ]
