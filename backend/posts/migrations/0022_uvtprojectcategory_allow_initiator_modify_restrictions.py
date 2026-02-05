# Allow initiator to modify restriction fields not set by category (Yes/No in category settings)

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0021_remove_uvt_logo_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='allow_initiator_modify_restrictions',
            field=models.BooleanField(
                default=True,
                help_text='Allow initiator to modify restriction fields (study type, specializations, years) not fixed by this category',
            ),
        ),
    ]
