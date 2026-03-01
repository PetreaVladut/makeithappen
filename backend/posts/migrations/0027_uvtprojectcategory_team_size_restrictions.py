# Team size restrictions per category: min/max members to apply as team

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0026_alter_ideapost_nume_max_length'),
    ]

    operations = [
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='team_size_restrictions',
            field=models.BooleanField(default=False, help_text='If enabled, only teams with size between min and max (inclusive) can apply in this category'),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='min_team_size',
            field=models.PositiveIntegerField(blank=True, help_text='Minimum number of members in a team to apply (required if team_size_restrictions is True)', null=True),
        ),
        migrations.AddField(
            model_name='uvtprojectcategory',
            name='max_team_size',
            field=models.PositiveIntegerField(blank=True, help_text='Maximum number of members in a team to apply (required if team_size_restrictions is True; must be > min_team_size)', null=True),
        ),
    ]
