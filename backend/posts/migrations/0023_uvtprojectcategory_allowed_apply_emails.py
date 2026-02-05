# Allow assigning users by email who can apply regardless of academic context (e.g. recontractare/restanta)

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0022_uvtprojectcategory_allow_initiator_modify_restrictions'),
    ]

    operations = [
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='allowed_apply_emails',
            field=models.JSONField(
                blank=True,
                default=list,
                help_text='List of email addresses that may apply regardless of faculty/specialization/year',
            ),
        ),
    ]
