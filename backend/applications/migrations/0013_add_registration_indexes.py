from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('applications', '0012_formtemplate_callformdispatch'),
    ]

    operations = [
        migrations.AddIndex(
            model_name='ideaapplication',
            index=models.Index(fields=['idea_post', 'status'], name='idea_app_post_status_idx'),
        ),
        migrations.AddIndex(
            model_name='ideaapplication',
            index=models.Index(fields=['user', 'status'], name='idea_app_user_status_idx'),
        ),
        migrations.AddIndex(
            model_name='ideaapplication',
            index=models.Index(fields=['idea_post', 'applied_at'], name='idea_app_post_applied_idx'),
        ),
        migrations.AddIndex(
            model_name='teamapplication',
            index=models.Index(fields=['idea_post', 'status'], name='team_app_post_status_idx'),
        ),
        migrations.AddIndex(
            model_name='teamapplication',
            index=models.Index(fields=['team', 'status'], name='team_app_team_status_idx'),
        ),
        migrations.AddIndex(
            model_name='teamapplication',
            index=models.Index(fields=['idea_post', 'applied_at'], name='team_app_post_applied_idx'),
        ),
        migrations.AddIndex(
            model_name='teamapplicationleftmember',
            index=models.Index(fields=['idea_post', 'team'], name='team_left_idea_team_idx'),
        ),
    ]
