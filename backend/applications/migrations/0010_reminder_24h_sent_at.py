# 24h-before-deadline reminder tracking

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('applications', '0009_alter_applicationhistory_event'),
    ]

    operations = [
        migrations.AddField(
            model_name='ideaapplication',
            name='reminder_24h_sent_at',
            field=models.DateTimeField(blank=True, help_text='When the 24h-before-deadline reminder email was sent', null=True),
        ),
        migrations.AddField(
            model_name='teamapplication',
            name='reminder_24h_sent_at',
            field=models.DateTimeField(blank=True, help_text='When the 24h-before-deadline reminder email was sent', null=True),
        ),
    ]
