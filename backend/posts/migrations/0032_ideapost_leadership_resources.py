from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0031_call_logo_learning_outcomes'),
    ]

    operations = [
        migrations.AddField(
            model_name='ideapost',
            name='initiator_resources',
            field=models.JSONField(blank=True, default=list, null=True),
        ),
        migrations.AddField(
            model_name='ideapost',
            name='leadership_acknowledged',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='ideapost',
            name='university_resources',
            field=models.JSONField(blank=True, default=list, null=True),
        ),
    ]