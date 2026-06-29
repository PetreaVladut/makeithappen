from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('applications', '0012_formtemplate_callformdispatch'),
        ('posts', '0034_ideapost_revision_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='call',
            name='call_form_dispatched_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='call',
            name='call_form_release_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='call',
            name='call_form_template',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='calls', to='applications.formtemplate'),
        ),
    ]
