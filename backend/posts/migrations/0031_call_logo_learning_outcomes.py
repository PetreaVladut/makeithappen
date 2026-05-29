from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0030_call_submission_policy'),
    ]

    operations = [
        migrations.AddField(
            model_name='call',
            name='learning_outcomes',
            field=models.TextField(blank=True, default='', help_text='Optional learning outcomes for this call'),
        ),
        migrations.AddField(
            model_name='call',
            name='logo',
            field=models.FileField(blank=True, null=True, upload_to='call_logos/'),
        ),
    ]