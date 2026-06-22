from django.utils import timezone
from django.core.mail import EmailMessage
from django.conf import settings
from authmain.email_template import make_email_html, get_email_display_name, EMAIL_CLOSING
from datetime import timedelta, datetime
from posts.models import IdeaPost, TeamMember, Call
from applications.models import Notification, IdeaApplication, TeamApplication, ApplicationHistory, CallFormDispatch
import os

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
                            name = get_email_display_name(post.user)
                            body = make_email_html(
                                f"Hello {name},\n\n"
                                f"This is a reminder that the milestone '{title}' for your project '{post.nume}' "
                                f"is due tomorrow, {ms_date}.\n\n"
                                f"{EMAIL_CLOSING}",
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


def dispatch_due_call_forms():
    """Send call form invitations when release datetime is reached."""
    now_dt = timezone.now()
    due_calls = Call.objects.filter(
        call_form_template__isnull=False,
        call_form_release_at__isnull=False,
        call_form_release_at__lte=now_dt,
        call_form_dispatched_at__isnull=True,
    ).select_related('call_form_template')

    if not due_calls.exists():
        return

    frontend_public_url = (os.getenv('FRONTEND_PUBLIC_URL') or 'https://makeithappen.e-uvt.ro').rstrip('/')
    sent_count = 0
    dispatch_count = 0

    for call in due_calls:
        recipients = {}
        projects = IdeaPost.objects.filter(uvt_category=call).select_related('user', 'posted_on_behalf_of')

        for project in projects:
            initiator = project.posted_on_behalf_of or project.user
            if initiator and initiator.email:
                recipients[initiator.id] = {'user': initiator, 'role': 'initiator'}

            ind_apps = IdeaApplication.objects.filter(idea_post=project, status__in=['accepted', 'confirmed']).select_related('user')
            for app in ind_apps:
                if app.user and app.user.email:
                    recipients[app.user.id] = {'user': app.user, 'role': 'participant'}

            team_apps = TeamApplication.objects.filter(idea_post=project, status__in=['accepted', 'confirmed']).select_related('team')
            for team_app in team_apps:
                for member in TeamMember.objects.filter(team=team_app.team).select_related('user'):
                    user = member.user
                    if user and user.email:
                        recipients[user.id] = {'user': user, 'role': 'participant'}

        template = call.call_form_template
        for item in recipients.values():
            user = item['user']
            role = item['role']
            dispatch, created = CallFormDispatch.objects.get_or_create(
                call=call,
                recipient=user,
                defaults={
                    'template': template,
                    'recipient_role': role,
                },
            )
            if created:
                dispatch_count += 1
            if dispatch.sent_at:
                continue
            dispatch.template = template
            dispatch.recipient_role = role
            dispatch.sent_at = now_dt
            dispatch.save(update_fields=['template', 'recipient_role', 'sent_at', 'updated_at'])

            form_url = f"{frontend_public_url}/forms/access/{dispatch.token}"
            message = (
                f"A feedback form was released for call '{call.name}'. "
                f"Please submit your response here: {form_url}"
            )
            Notification.objects.create(user=user, message=message)

            try:
                reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
                extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
                name = get_email_display_name(user)
                body = make_email_html(
                    f"Hello {name},\n\n"
                    f"A feedback form was released for the call '{call.name}'.\n"
                    f"Open the form here: {form_url}\n\n"
                    f"{EMAIL_CLOSING}",
                    footer_text=f"Call form - {call.name}",
                )
                email = EmailMessage(
                    subject=f"Form released for call: {call.name}",
                    body=body,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[user.email],
                    headers=extra,
                )
                email.content_subtype = 'html'
                email.send(fail_silently=True)
                sent_count += 1
            except Exception as e:
                print(f"[Scheduler] Error sending call form email to {user.username}: {e}")

        call.call_form_dispatched_at = now_dt
        call.save(update_fields=['call_form_dispatched_at'])

    print(f"[Scheduler] Call forms dispatch complete. Invitations: {dispatch_count}, emails: {sent_count}.")


def _notify_expired_acceptance_individual(user, project_name):
    """Notify and email user when their individual application is auto-withdrawn (not accepted in time)."""
    message = (
        f"Your application to the project '{project_name}' was automatically withdrawn because "
        "the acceptance deadline has passed (you did not confirm in time). You can apply to other projects."
    )
    Notification.objects.create(user=user, message=message)
    if user.email:
        try:
            reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
            extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
            name = get_email_display_name(user)
            body = make_email_html(
                f"Hello {name},\n\n{message}\n\n{EMAIL_CLOSING}",
                footer_text="Application withdrawn - not accepted in time",
            )
            msg = EmailMessage(
                subject="Application withdrawn - not accepted in time",
                body=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[user.email],
                headers=extra,
            )
            msg.content_subtype = 'html'
            msg.send(fail_silently=True)
        except Exception as e:
            print(f"[Scheduler] Error sending expiry email to {user.username}: {e}")


def _send_24h_reminder_individual(user, project_name):
    """Send email and notification: you have 24 hours left to confirm acceptance for project X."""
    message = (
        f"You have 24 hours left to confirm your acceptance for the project '{project_name}'. "
        "Please confirm or refuse the offer before the deadline."
    )
    Notification.objects.create(user=user, message=message)
    if user.email:
        try:
            reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
            extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
            name = get_email_display_name(user)
            body = make_email_html(
                f"Hello {name},\n\n{message}\n\n{EMAIL_CLOSING}",
                footer_text="Acceptance deadline reminder",
            )
            msg = EmailMessage(
                subject=f"Reminder: 24 hours left to confirm – {project_name}",
                body=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[user.email],
                headers=extra,
            )
            msg.content_subtype = 'html'
            msg.send(fail_silently=True)
        except Exception as e:
            print(f"[Scheduler] Error sending 24h reminder email to {user.username}: {e}")


def _send_24h_reminder_team(team, project_name):
    """Send email and notification to each team member: 24 hours left to confirm for project X."""
    message = (
        f"Your team has 24 hours left to confirm acceptance for the project '{project_name}'. "
        "Please confirm or refuse the offer before the deadline."
    )
    for member in TeamMember.objects.filter(team=team).select_related('user'):
        user = member.user
        Notification.objects.create(user=user, message=message)
        if user.email:
            try:
                reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
                extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
                name = get_email_display_name(user)
                body = make_email_html(
                    f"Hello {name},\n\n{message}\n\n{EMAIL_CLOSING}",
                    footer_text="Acceptance deadline reminder",
                )
                msg = EmailMessage(
                    subject=f"Reminder: 24 hours left to confirm – {project_name}",
                    body=body,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[user.email],
                    headers=extra,
                )
                msg.content_subtype = 'html'
                msg.send(fail_silently=True)
            except Exception as e:
                print(f"[Scheduler] Error sending 24h reminder email to {user.username}: {e}")


def send_acceptance_reminder_24h():
    """
    For applications with status='accepted' and a category acceptance deadline:
    when 24 hours or less remain to confirm, send one reminder email (and in-app notification)
    to the user or to each team member. Only send once per application (reminder_24h_sent_at).
    """
    now = timezone.now()
    window_24h = timedelta(hours=24)
    count_individual = 0
    count_team = 0

    # Individual: accepted, has category deadline, reminder not yet sent, deadline in (0, 24h]
    for app in IdeaApplication.objects.filter(
        status='accepted',
        accepted_at__isnull=False,
        reminder_24h_sent_at__isnull=True,
    ).select_related('idea_post', 'idea_post__uvt_category', 'user'):
        idea = app.idea_post
        cat = getattr(idea, 'uvt_category', None)
        if not cat:
            continue
        hours = getattr(cat, 'acceptance_deadline_hours', None)
        if hours is None or hours <= 0:
            continue
        deadline = app.accepted_at + timedelta(hours=hours)
        remaining = deadline - now
        if remaining <= timedelta(0) or remaining > window_24h:
            continue
        _send_24h_reminder_individual(app.user, idea.nume)
        app.reminder_24h_sent_at = now
        app.save(update_fields=['reminder_24h_sent_at'])
        count_individual += 1
        print(f"[Scheduler] Sent 24h reminder to {app.user.username} for project '{idea.nume}'.")

    # Team: same logic
    for app in TeamApplication.objects.filter(
        status='accepted',
        accepted_at__isnull=False,
        reminder_24h_sent_at__isnull=True,
    ).select_related('idea_post', 'idea_post__uvt_category', 'team'):
        idea = app.idea_post
        cat = getattr(idea, 'uvt_category', None)
        if not cat:
            continue
        hours = getattr(cat, 'acceptance_deadline_hours', None)
        if hours is None or hours <= 0:
            continue
        deadline = app.accepted_at + timedelta(hours=hours)
        remaining = deadline - now
        if remaining <= timedelta(0) or remaining > window_24h:
            continue
        _send_24h_reminder_team(app.team, idea.nume)
        app.reminder_24h_sent_at = now
        app.save(update_fields=['reminder_24h_sent_at'])
        count_team += 1
        print(f"[Scheduler] Sent 24h reminder to team {app.team.name} for project '{idea.nume}'.")

    if count_individual or count_team:
        print(f"[Scheduler] 24h acceptance reminders: {count_individual} individual, {count_team} team.")


def _notify_expired_acceptance_team(team, project_name):
    """Notify and email each team member when their team application is auto-withdrawn (not accepted in time)."""
    message = (
        f"Your team's application to the project '{project_name}' was automatically withdrawn because "
        "the acceptance deadline has passed (not accepted in time). Your team can apply to other projects."
    )
    for member in TeamMember.objects.filter(team=team).select_related('user'):
        user = member.user
        Notification.objects.create(user=user, message=message)
        if user.email:
            try:
                reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
                extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
                name = get_email_display_name(user)
                body = make_email_html(
                    f"Hello {name},\n\n{message}\n\n{EMAIL_CLOSING}",
                    footer_text="Team application withdrawn - not accepted in time",
                )
                msg = EmailMessage(
                    subject="Team application withdrawn - not accepted in time",
                    body=body,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[user.email],
                    headers=extra,
                )
                msg.content_subtype = 'html'
                msg.send(fail_silently=True)
            except Exception as e:
                print(f"[Scheduler] Error sending expiry email to {user.username}: {e}")


def withdraw_expired_acceptances():
    """
    Find applications with status='accepted' whose confirmation deadline has passed
    (accepted_at + category acceptance_deadline_hours). Set them to withdrawn and
    record history event 'withdrawn_not_accepted_in_time' (Not accepted in time).
    """
    now = timezone.now()
    withdrawn_count = 0

    # Individual applications: status=accepted, accepted_at set, idea has category with deadline
    for app in IdeaApplication.objects.filter(
        status='accepted',
        accepted_at__isnull=False,
    ).select_related('idea_post', 'idea_post__uvt_category', 'user'):
        idea = app.idea_post
        cat = getattr(idea, 'uvt_category', None)
        if not cat:
            continue
        hours = getattr(cat, 'acceptance_deadline_hours', None)
        if hours is None or hours <= 0:
            continue
        deadline = app.accepted_at + timedelta(hours=hours)
        if now <= deadline:
            continue
        app.status = 'withdrawn'
        app.save(update_fields=['status'])
        ApplicationHistory.objects.create(
            idea_post=idea,
            application_type='individual',
            user=app.user,
            team=None,
            event='withdrawn_not_accepted_in_time',
        )
        withdrawn_count += 1
        _notify_expired_acceptance_individual(app.user, idea.nume)
        print(f"[Scheduler] Auto-withdrew individual application (user={app.user.username}, idea={idea.id}): not accepted in time.")

    # Team applications
    for app in TeamApplication.objects.filter(
        status='accepted',
        accepted_at__isnull=False,
    ).select_related('idea_post', 'idea_post__uvt_category', 'team'):
        idea = app.idea_post
        cat = getattr(idea, 'uvt_category', None)
        if not cat:
            continue
        hours = getattr(cat, 'acceptance_deadline_hours', None)
        if hours is None or hours <= 0:
            continue
        deadline = app.accepted_at + timedelta(hours=hours)
        if now <= deadline:
            continue
        app.status = 'withdrawn'
        app.save(update_fields=['status'])
        ApplicationHistory.objects.create(
            idea_post=idea,
            application_type='team',
            user=None,
            team=app.team,
            event='withdrawn_not_accepted_in_time',
        )
        withdrawn_count += 1
        _notify_expired_acceptance_team(app.team, idea.nume)
        print(f"[Scheduler] Auto-withdrew team application (team={app.team.name}, idea={idea.id}): not accepted in time.")

    if withdrawn_count:
        print(f"[Scheduler] Expired acceptances check: {withdrawn_count} application(s) set to withdrawn (not accepted in time).")
    else:
        print(f"[Scheduler] Expired acceptances check: no expired confirmations found.")


def get_seconds_until_next_acceptance_deadline():
    """
    Return seconds until the next acceptance confirmation deadline (accepted_at + acceptance_deadline_hours).
    Only considers applications with status='accepted' and category with a positive deadline.
    Returns None if there are no such deadlines in the future.
    """
    now = timezone.now()
    next_deadline = None  # datetime of next deadline in the future

    for app in IdeaApplication.objects.filter(
        status='accepted',
        accepted_at__isnull=False,
    ).select_related('idea_post', 'idea_post__uvt_category'):
        cat = getattr(app.idea_post, 'uvt_category', None)
        if not cat:
            continue
        hours = getattr(cat, 'acceptance_deadline_hours', None)
        if hours is None or hours <= 0:
            continue
        deadline = app.accepted_at + timedelta(hours=hours)
        if deadline > now and (next_deadline is None or deadline < next_deadline):
            next_deadline = deadline

    for app in TeamApplication.objects.filter(
        status='accepted',
        accepted_at__isnull=False,
    ).select_related('idea_post', 'idea_post__uvt_category'):
        cat = getattr(app.idea_post, 'uvt_category', None)
        if not cat:
            continue
        hours = getattr(cat, 'acceptance_deadline_hours', None)
        if hours is None or hours <= 0:
            continue
        deadline = app.accepted_at + timedelta(hours=hours)
        if deadline > now and (next_deadline is None or deadline < next_deadline):
            next_deadline = deadline

    if next_deadline is None:
        return None
    return max(0, (next_deadline - now).total_seconds())
