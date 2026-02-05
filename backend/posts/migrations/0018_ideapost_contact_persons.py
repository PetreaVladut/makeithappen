# Generated manually for contact persons

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0017_uvt_project_category'),
    ]

    operations = [
        migrations.AddField(
            model_name='ideapost',
            name='contact_persons',
            field=models.JSONField(blank=True, default=list, null=True),
        ),
    ]
