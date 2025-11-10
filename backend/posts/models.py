from django.contrib.postgres.fields import ArrayField
from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db.models import JSONField
from django.utils.timezone import now
from django.conf import settings


# Modelul pentru ideea care va fi stocata in baza de date
class IdeaPost(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    nume = models.CharField(max_length=45)
    industrie = models.ForeignKey('Industry', on_delete=models.PROTECT)
    descriere = models.TextField()
    data_inceput = models.DateField()
    data_final = models.DateField()
    nr_de_utilizatori = models.PositiveIntegerField(default=0)
    nr_max_de_utilizatori = models.PositiveIntegerField(default=0)
    enable_disable = models.BooleanField(default=True)
    isPending = models.BooleanField(default=True)
    documents = JSONField(blank=True, null=True, default=list)


    def clean(self):
        today = now().date()
        if self.data_inceput < today:
            raise ValidationError({"data_inceput": "Data de început nu poate fi în trecut."})
        if self.data_final < self.data_inceput:
            raise ValidationError({"data_final": "Data de final trebuie să fie după data de început."})

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.nume

class Industry(models.Model):
    id = models.PositiveSmallIntegerField(primary_key=True)
    code = models.CharField(max_length=10, unique=True)
    label = models.CharField(max_length=100)

    def __str__(self):
        return self.label


class Team(models.Model):
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=10, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

class TeamMember(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    team = models.ForeignKey(Team, related_name="members", on_delete=models.CASCADE)
    is_leader = models.BooleanField(default=False)
    is_founder = models.BooleanField(default=False)

    class Meta:
        unique_together = ('user', 'team')