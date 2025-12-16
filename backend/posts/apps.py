from django.apps import AppConfig
import threading
import time
import os
import sys
from django.utils import timezone
from datetime import datetime, timedelta

def start_scheduler():
    from .reminders import send_milestone_reminders
    
    # Run once on startup to ensure coverage for today
    print("[Scheduler] Running startup check for milestones...")
    try:
        send_milestone_reminders()
    except Exception as e:
        print(f"[Scheduler] Error during startup check: {e}")
    
    while True:
        now = datetime.now()
        # Calculate next run time (tomorrow 00:00:00)
        tomorrow = now.date() + timedelta(days=1)
        next_run = datetime.combine(tomorrow, datetime.min.time())
        
        # Calculate seconds to sleep
        seconds_until_run = (next_run - now).total_seconds()
        
        print(f"[Scheduler] Sleeping for {seconds_until_run:.2f} seconds until next run at {next_run}...")
        
        # Sleep until scheduled time
        time.sleep(seconds_until_run)
        
        # Run the task
        print("[Scheduler] Waking up to check milestones...")
        try:
            send_milestone_reminders()
        except Exception as e:
            print(f"[Scheduler] Error executing task: {e}")
            
        # Sleep a bit to ensure we don't double trigger if calc is slightly off
        time.sleep(60)

class PostsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'posts'

    def ready(self):
        # Only run in the main process (not the reloader)
        if os.environ.get('RUN_MAIN') == 'true':
            # Start the background thread
            print("[Scheduler] Starting milestone reminder scheduler...")
            t = threading.Thread(target=start_scheduler, daemon=True)
            t.start()
