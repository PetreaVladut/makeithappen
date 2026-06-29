from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0032_ideapost_leadership_resources'),
    ]

    operations = [
        migrations.AddField(
            model_name='call',
            name='learning_outcomes_pool',
            field=models.JSONField(blank=True, default=list, help_text='List of ESCO outcomes available for projects in this call'),
        ),
        migrations.AddField(
            model_name='ideapost',
            name='selected_learning_outcomes',
            field=models.JSONField(blank=True, default=list, null=True),
        ),
    ]
