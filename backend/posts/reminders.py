from django.utils import timezone
from django.core.mail import EmailMessage
from django.conf import settings
from authmain.email_template import make_email_html
from datetime import timedelta, datetime
from posts.models import IdeaPost
from applications.models import Notification

def send_milestone_reminders():
    # Calculate tomorrow's date
    tomorrow = timezone.now().date() + timedelta(days=1)
    print(f"[Scheduler] Checking milestones for {tomorrow}...")

    # Get active posts that have milestones
    posts = IdeaPost.objects.filter(enable_disable=True).exclude(milestones__exact=[])
    
    count = 0
    email_count = 0

    for post in posts:
        if not post.milestones:
            continue
        
        for milestone in post.milestones:
            try:
                # Parse milestone date
                ms_date_str = milestone.get('date')
                if not ms_date_str:
                    continue
                    
                ms_date = datetime.strptime(ms_date_str, '%Y-%m-%d').date()
                
                if ms_date == tomorrow:
                    title = milestone.get('title', 'Untitled Milestone')
                    
                    # Create unique message
                    msg = f"Reminder: Milestone '{title}' for project '{post.nume}' is due tomorrow ({ms_date})."
                    
                    # Prevent duplicate notifications for the same day
                    already_sent = Notification.objects.filter(
                        user=post.user,
                        message=msg,
                        created_at__date=timezone.now().date()
                    ).exists()

                    if not already_sent:
                        # Create Notification
                        Notification.objects.create(
                            user=post.user,
                            message=msg
                        )
                        count += 1
                        
                        # Send Email
                        if post.user.email:
                            reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
                            extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
                            body = make_email_html(
                                f"Hello {post.user.username},\n\n"
                                f"This is a reminder that the milestone '{title}' for your project '{post.nume}' "
                                f"is due tomorrow, {ms_date}.\n\n"
                                f"Good luck!\nMakeItHappen UVT Team",
                                footer_text=f"Milestone reminder: {post.nume}",
                            )
                            msg = EmailMessage(
                                subject=f"Milestone Reminder: {post.nume}",
                                body=body,
                                from_email=settings.DEFAULT_FROM_EMAIL,
                                to=[post.user.email],
                                headers=extra,
                            )
                            msg.content_subtype = 'html'
                            msg.send(fail_silently=True)
                            email_count += 1
                            print(f"[Scheduler] Sent reminder to {post.user.username} for '{title}'")
                    else:
                        print(f"[Scheduler] Skipped '{title}' (already sent today)")
                    
            except ValueError:
                pass
            except Exception as e:
                print(f"[Scheduler] Error processing post {post.id}: {e}")
    
    print(f"[Scheduler] Check complete. Created {count} notifications, sent {email_count} emails.")
