# Acceptance flow: accepted_at for deadline; status choices extended with confirmed/withdrawn in model

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('applications', '0004_ideaapplication_answers_teamapplication_answers'),
    ]

    operations = [
        migrations.AddField(
            model_name='ideaapplication',
            name='accepted_at',
            field=models.DateTimeField(blank=True, help_text='When the company accepted the application (deadline for confirm starts here)', null=True),
        ),
        migrations.AddField(
            model_name='teamapplication',
            name='accepted_at',
            field=models.DateTimeField(blank=True, help_text='When the company accepted (deadline for confirm starts here)', null=True),
        ),
    ]
