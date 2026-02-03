# Generated manually

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('authmain', '0019_alter_userprofile_role'),
    ]

    operations = [
        migrations.AddField(
            model_name='problemreport',
            name='resolution_message',
            field=models.TextField(blank=True, default=''),
        ),
    ]
