from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0035_call_form_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='ideapost',
            name='revision_metadata',
            field=models.JSONField(blank=True, default=dict, null=True),
        ),
    ]
