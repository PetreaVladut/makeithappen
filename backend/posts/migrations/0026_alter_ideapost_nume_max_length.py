# Title (nume) max 100 characters for Add project form

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0025_uvt_category_acceptance_defaults_off'),
    ]

    operations = [
        migrations.AlterField(
            model_name='ideapost',
            name='nume',
            field=models.CharField(max_length=100),
        ),
    ]
