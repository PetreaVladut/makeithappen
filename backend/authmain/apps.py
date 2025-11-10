from django.apps import AppConfig

class AuthmainConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'authmain'

    def ready(self):
        import authmain.signals