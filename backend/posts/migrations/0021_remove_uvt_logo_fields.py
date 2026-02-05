# Remove default_logo and faculty_logos; logos are now predefined via frontend mapping (getFacultyLogoUrl.js)

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0020_uvtprojectcategory_default_logo'),
    ]

    operations = [
        migrations.RemoveField(
            model_name='uvtprojectcategory',
            name='default_logo',
        ),
        migrations.RemoveField(
            model_name='uvtprojectcategory',
            name='faculty_logos',
        ),
    ]
