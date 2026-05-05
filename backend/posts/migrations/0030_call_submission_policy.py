from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0029_call_alter_ideapost_uvt_category_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='call',
            name='submission_policy',
            field=models.CharField(
                choices=[
                    ('unique_submissions', 'Unique submissions under the call'),
                    ('multiple_single_acceptance', 'Multiple submissions with single acceptance'),
                    ('multiple_multiple_acceptance', 'Multiple submissions with multiple acceptance'),
                ],
                default='multiple_single_acceptance',
                help_text='Control whether a participant can keep only one active submission or only one accepted offer inside this call',
                max_length=40,
            ),
        ),
    ]