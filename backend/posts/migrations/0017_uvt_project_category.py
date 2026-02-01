# Generated manually for UVT project categories

import django.db.models.deletion
from django.db import migrations, models


def create_uncategorized(apps, schema_editor):
    UVTProjectCategory = apps.get_model('posts', 'UVTProjectCategory')
    UVTProjectCategory.objects.get_or_create(
        slug='uncategorized',
        defaults={'name': 'Uncategorized', 'order': 9999}
    )


def reverse_noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('posts', '0016_ideapost_posted_on_behalf_of'),
    ]

    operations = [
        migrations.CreateModel(
            name='UVTProjectCategory',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=100)),
                ('slug', models.SlugField(max_length=100, unique=True)),
                ('order', models.PositiveIntegerField(default=0, help_text='Display order; lower = first')),
            ],
            options={
                'ordering': ['order', 'name'],
                'verbose_name': 'UVT Project Category',
                'verbose_name_plural': 'UVT Project Categories',
            },
        ),
        migrations.AddField(
            model_name='ideapost',
            name='uvt_category',
            field=models.ForeignKey(
                blank=True,
                help_text='Category for UVT collective projects; null = Uncategorized',
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='uvt_posts',
                to='posts.uvtprojectcategory'
            ),
        ),
        migrations.RunPython(create_uncategorized, reverse_noop),
    ]
