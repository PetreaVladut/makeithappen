from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from authmain.models import ActivityLog

class Command(BaseCommand):
    help = 'Delete activity logs older than 10 days'

    def add_arguments(self, parser):
        parser.add_argument(
            '--days',
            type=int,
            default=10,
            help='Number of days to keep logs (default: 10)',
        )

    def handle(self, *args, **options):
        days = options['days']
        cutoff_date = timezone.now() - timedelta(days=days)
        
        # Delete old logs
        deleted_count, _ = ActivityLog.objects.filter(created_at__lt=cutoff_date).delete()
        
        self.stdout.write(
            self.style.SUCCESS(f'Successfully deleted {deleted_count} activity logs older than {days} days')
        )
