# Generated manually

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('authmain', '0020_problemreport_resolution_message'),
    ]

    operations = [
        migrations.CreateModel(
            name='ProblemReportAttachment',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('file', models.FileField(upload_to='problem_reports/%Y/%m/')),
                ('original_name', models.CharField(blank=True, max_length=255)),
                ('problem_report', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='attachments', to='authmain.problemreport')),
            ],
            options={
                'ordering': ['id'],
            },
        ),
    ]
