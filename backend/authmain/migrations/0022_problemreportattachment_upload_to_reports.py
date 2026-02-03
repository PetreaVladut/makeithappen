# Generated manually - store report attachments under /media/reports/

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('authmain', '0021_problemreportattachment'),
    ]

    operations = [
        migrations.AlterField(
            model_name='problemreportattachment',
            name='file',
            field=models.FileField(upload_to='reports/'),
        ),
    ]
