# University logo for categories without faculty restriction

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0019_uvt_category_settings'),
    ]

    operations = [
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='default_logo',
            field=models.CharField(blank=True, help_text='University logo for categories not restricted to a faculty', max_length=500, null=True),
        ),
    ]
