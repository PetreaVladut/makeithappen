from django.apps import AppConfig
import threading
import time
import os
import sys
def start_scheduler():
    from .reminders import (
        send_milestone_reminders,
        withdraw_expired_acceptances,
        send_acceptance_reminder_24h,
        get_seconds_until_next_acceptance_deadline,
        dispatch_due_call_forms,
    )

    # Run once on startup
    print("[Scheduler] Running startup check for milestones...")
    try:
        send_milestone_reminders()
    except Exception as e:
        print(f"[Scheduler] Error during startup check (milestones): {e}")
    print("[Scheduler] Running startup check for expired acceptances...")
    try:
        withdraw_expired_acceptances()
    except Exception as e:
        print(f"[Scheduler] Error during startup check (expired acceptances): {e}")
    print("[Scheduler] Running startup check for 24h acceptance reminders...")
    try:
        send_acceptance_reminder_24h()
    except Exception as e:
        print(f"[Scheduler] Error during startup check (24h reminders): {e}")
    print("[Scheduler] Running startup check for call form dispatch...")
    try:
        dispatch_due_call_forms()
    except Exception as e:
        print(f"[Scheduler] Error during startup check (call forms): {e}")

    # Loop: sleep until next acceptance deadline (real-time) or 1 hour max, then run both tasks
    max_interval = 3600  # never sleep more than 1 hour (for milestone reminders)
    min_interval = 10   # wake at least every 10s when a deadline is very soon (near real-time)
    while True:
        seconds_until_deadline = get_seconds_until_next_acceptance_deadline()
        if seconds_until_deadline is not None:
            sleep_seconds = min(max_interval, max(min_interval, int(seconds_until_deadline)))
            print(f"[Scheduler] Next acceptance deadline in {seconds_until_deadline:.0f}s; sleeping {sleep_seconds}s...")
        else:
            sleep_seconds = max_interval
            print(f"[Scheduler] No upcoming acceptance deadlines; sleeping {sleep_seconds}s...")
        time.sleep(sleep_seconds)

        print("[Scheduler] Waking up...")
        try:
            withdraw_expired_acceptances()
        except Exception as e:
            print(f"[Scheduler] Error executing expired acceptances check: {e}")
        try:
            send_acceptance_reminder_24h()
        except Exception as e:
            print(f"[Scheduler] Error executing 24h acceptance reminders: {e}")
        try:
            send_milestone_reminders()
        except Exception as e:
            print(f"[Scheduler] Error executing milestone reminders: {e}")
        try:
            dispatch_due_call_forms()
        except Exception as e:
            print(f"[Scheduler] Error executing call forms dispatch: {e}")

class PostsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'posts'

    def ready(self):
        # Only run in the main process (not the reloader)
        if os.environ.get('RUN_MAIN') == 'true':
            # Start the background thread
            print("[Scheduler] Starting scheduler (hourly: expired acceptances + milestone reminders)...")
            t = threading.Thread(target=start_scheduler, daemon=True)
            t.start()
