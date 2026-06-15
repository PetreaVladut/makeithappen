from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0033_call_learning_outcomes_pool_and_post_selected_learning_outcomes'),
    ]

    operations = [
        migrations.AddField(
            model_name='ideapost',
            name='revision_requested',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='ideapost',
            name='revision_note',
            field=models.TextField(blank=True, null=True),
        ),
    ]
