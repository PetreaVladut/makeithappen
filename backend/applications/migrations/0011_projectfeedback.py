from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0001_initial'),
        ('applications', '0010_reminder_24h_sent_at'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='ProjectFeedback',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('application_type', models.CharField(choices=[('individual', 'Individual'), ('team', 'Team')], max_length=10)),
                ('involvement_description', models.TextField()),
                ('activity_rating', models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])),
                ('learned_domain_specific', models.BooleanField()),
                ('learned_domain_specific_details', models.TextField(blank=True, default='')),
                ('learned_other_domain', models.BooleanField()),
                ('learned_other_domain_details', models.TextField(blank=True, default='')),
                ('mentorship_quality_rating', models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])),
                ('mentorship_description', models.TextField()),
                ('project_results', models.TextField()),
                ('innovation_potential', models.BooleanField()),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('idea_post', models.ForeignKey(on_delete=models.deletion.CASCADE, related_name='feedback_entries', to='posts.ideapost')),
                ('user', models.ForeignKey(on_delete=models.deletion.CASCADE, related_name='project_feedback', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'ordering': ['-created_at'],
                'constraints': [models.UniqueConstraint(fields=('user', 'idea_post'), name='unique_project_feedback_per_user')],
            },
        ),
    ]