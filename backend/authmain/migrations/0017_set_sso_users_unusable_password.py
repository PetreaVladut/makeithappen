# Data migration: golim câmpul password pentru utilizatori SSO (Google, Microsoft, e-UVT)
# Verificarea "fără parolă" se face în DB: password = ''.

from django.db import migrations
from django.db.models import Q


def set_sso_empty_password(apps, schema_editor):
    User = apps.get_model("auth", "User")
    sso_users = User.objects.filter(
        Q(username__endswith="_m")
        | Q(username__endswith="_g")
        | Q(username__endswith="_euvt")
    )
    for user in sso_users:
        user.password = ""
        user.save(update_fields=["password"])


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("authmain", "0016_merge_20260130_1626"),
    ]

    operations = [
        migrations.RunPython(set_sso_empty_password, noop),
    ]
