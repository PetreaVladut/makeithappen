from django.core.management.base import BaseCommand
from authmain.models import ActivityLog

class Command(BaseCommand):
    help = 'Delete all activity logs'

    def add_arguments(self, parser):
        parser.add_argument(
            '--confirm',
            action='store_true',
            help='Confirm deletion of all logs',
        )

    def handle(self, *args, **options):
        if not options['confirm']:
            self.stdout.write(
                self.style.WARNING('This will delete ALL activity logs!')
            )
            self.stdout.write(
                self.style.WARNING('To confirm, run with --confirm flag')
            )
            return

        deleted_count, _ = ActivityLog.objects.all().delete()
        
        self.stdout.write(
            self.style.SUCCESS(f'Successfully deleted {deleted_count} activity logs')
        )
