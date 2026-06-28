from django.core.mail import send_mail
from datetime import datetime, timedelta
from django.utils.timezone import now
from django.utils import timezone
from django.shortcuts import render
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import IdeaPost, IdeaApplication, TeamApplication, TeamApplicationLeftMember, Notification, ApplicationHistory, ProjectFeedback, FormTemplate, CallFormDispatch
from .serializers import IdeaApplicationSerializer, TeamApplicationSerializer, NotificationSerializer, ProjectFeedbackSerializer
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from django.db.models import Q, Count
from io import BytesIO
import csv
import json
from collections import defaultdict
from backend import settings
from posts.views import send_notification, user_eligible_for_uvt_post, _normalize_faculty_for_match, _uvt_restrictions_list, _post_allowed_faculties, _user_faculties_normalized
from posts.models import Call, TeamMember, Team
from posts.post_serializers import CallSerializer, PostSerializer
from authmain.access import user_has_any_permission, user_has_permission
from authmain.models import UserProfile


def _idea_has_parent_call(idea):
    return bool(getattr(idea, 'uvt_category_id', None))


def _user_has_expired_accepted_offer(user):
    """True if user has any individual or team application with status=accepted and acceptance deadline already passed."""
    tz_now = now()
    for app in IdeaApplication.objects.filter(
        user=user, status='accepted', accepted_at__isnull=False
    ).select_related('idea_post', 'idea_post__uvt_category'):
        cat = getattr(app.idea_post, 'uvt_category', None)
        if not cat:
            continue
        hours = getattr(cat, 'acceptance_deadline_hours', None)
        if hours is None or hours <= 0:
            continue
        if app.accepted_at + timedelta(hours=hours) < tz_now:
            return True
    team_ids = list(TeamMember.objects.filter(user=user).values_list('team_id', flat=True))
    if not team_ids:
        return False
    for app in TeamApplication.objects.filter(
        team_id__in=team_ids, status='accepted', accepted_at__isnull=False
    ).select_related('idea_post', 'idea_post__uvt_category'):
        cat = getattr(app.idea_post, 'uvt_category', None)
        if not cat:
            continue
        hours = getattr(cat, 'acceptance_deadline_hours', None)
        if hours is None or hours <= 0:
            continue
        if app.accepted_at + timedelta(hours=hours) < tz_now:
            return True
    return False


def _acceptance_deadline_passed(application, idea):
    """True if this accepted application's confirmation deadline has passed (remaining_seconds <= 0). For home (no category) use 48h default."""
    if not getattr(application, 'accepted_at', None):
        return False
    cat = getattr(idea, 'uvt_category', None)
    hours = 48
    if cat:
        hours = getattr(cat, 'acceptance_deadline_hours', None) or 48
    if not hours or hours <= 0:
        return False
    deadline = application.accepted_at + timedelta(hours=hours)
    return now() >= deadline


def _log_application_action(request, action, description, request_data=None, response_data=None):
    """Write an activity log entry for application-related actions (inscrieri, acceptari, etc.) with JSON details."""
    from authmain.models import ActivityLog
    from authmain.utils import get_client_ip
    ActivityLog.objects.create(
        user=request.user,
        action=action,
        description=description,
        ip_address=get_client_ip(request),
        user_agent=(request.META.get('HTTP_USER_AGENT') or '')[:255],
        method=request.method,
        path=request.path,
        status_code=200,
        request_data=request_data,
        response_data=response_data,
    )


def _add_application_history(idea_post, application_type, event, user=None, team=None):
    """Append one row to application history for this project (immutable timeline)."""
    ApplicationHistory.objects.create(
        idea_post=idea_post,
        application_type=application_type,
        user=user,
        team=team,
        event=event,
    )


def _context_study_fields(profile, faculty_norm):
    """Return (study_type, specialization, study_year) for the given faculty (main or from other_contexts)."""
    if not profile:
        return "", "", ""
    main_faculty_norm = _normalize_faculty_for_match((profile.faculty or '').strip())
    if main_faculty_norm == faculty_norm:
        return (
            (profile.study_type or '').strip(),
            (profile.specialization or '').strip(),
            (profile.study_year or '').strip() if getattr(profile, 'study_year', None) else '',
        )
    for raw in (getattr(profile, 'other_contexts', None) or []):
        if not isinstance(raw, str) or not raw.strip():
            continue
        parts = raw.split("|")
        ctx_faculty = (parts[0].strip() if parts else '')
        if _normalize_faculty_for_match(ctx_faculty) != faculty_norm:
            continue
        study_type = parts[1].strip() if len(parts) >= 2 else ''
        spec = parts[3].strip() if len(parts) >= 4 else ''
        year = parts[5].strip() if len(parts) >= 6 else ''
        return study_type, spec, year
    return "", "", ""


def _get_allowed_faculties_for_idea(idea):
    """Set of normalized faculty names that correspond to this project's category/restrictions (for export context)."""
    post_faculties = _post_allowed_faculties(idea)
    if post_faculties:
        return post_faculties
    cat = getattr(idea, 'uvt_category', None)
    if cat:
        fac = (getattr(cat, 'restriction_faculty', None) or '').strip()
        if fac and str(fac).upper() != 'ALL_UVT':
            return {_normalize_faculty_for_match(fac)}
    return set()


def _get_context_full(profile, faculty_norm):
    """Return dict with Faculty, Study type, Study program, Specialization, Study year for the given faculty (main or other_contexts)."""
    empty = {'Faculty': '', 'Study type': '', 'Study program': '', 'Specialization': '', 'Study year': ''}
    if not profile:
        return empty
    main_faculty_norm = _normalize_faculty_for_match((profile.faculty or '').strip())
    if main_faculty_norm == faculty_norm:
        return {
            'Faculty': (profile.faculty or '').strip(),
            'Study type': (profile.study_type or '').strip(),
            'Study program': (getattr(profile, 'study_program', None) or '').strip(),
            'Specialization': (profile.specialization or '').strip(),
            'Study year': (getattr(profile, 'study_year', None) or '').strip() if getattr(profile, 'study_year', None) else '',
        }
    for raw in (getattr(profile, 'other_contexts', None) or []):
        if not isinstance(raw, str) or not raw.strip():
            continue
        parts = raw.split("|")
        ctx_faculty = (parts[0].strip() if parts else '')
        if _normalize_faculty_for_match(ctx_faculty) != faculty_norm:
            continue
        return {
            'Faculty': ctx_faculty,
            'Study type': parts[1].strip() if len(parts) >= 2 else '',
            'Study program': parts[2].strip() if len(parts) >= 3 else '',
            'Specialization': parts[3].strip() if len(parts) >= 4 else '',
            'Study year': parts[5].strip() if len(parts) >= 6 else '',
        }
    return empty


def _get_matching_context_for_idea(user, idea):
    """
    Return the user's academic context that corresponds to this project's category (faculty match).
    Used in Excel export so the row shows the context (main or other_contexts) that matches the project.
    """
    profile = getattr(user, 'profile', None)
    if not profile:
        return {'Faculty': '', 'Study type': '', 'Study program': '', 'Specialization': '', 'Study year': ''}
    allowed = _get_allowed_faculties_for_idea(idea)
    user_faculties = _user_faculties_normalized(profile)
    # If project has no faculty restriction (open category), use main context
    if not allowed:
        main_fac = (getattr(profile, 'faculty', None) or '').strip()
        if main_fac:
            return _get_context_full(profile, _normalize_faculty_for_match(main_fac))
        if profile.other_contexts and isinstance(profile.other_contexts, list) and len(profile.other_contexts) > 0:
            first_raw = profile.other_contexts[0]
            if isinstance(first_raw, str) and first_raw.strip():
                parts = first_raw.split("|")
                fac = (parts[0].strip() if parts else '')
                if fac:
                    return _get_context_full(profile, _normalize_faculty_for_match(fac))
        return _get_context_full(profile, '')
    # Pick first user context whose faculty is in allowed
    for fac_norm in user_faculties:
        if fac_norm in allowed:
            return _get_context_full(profile, fac_norm)
    # Fallback: main context
    main_fac = (getattr(profile, 'faculty', None) or '').strip()
    if main_fac:
        return _get_context_full(profile, _normalize_faculty_for_match(main_fac))
    return {'Faculty': '', 'Study type': '', 'Study program': '', 'Specialization': '', 'Study year': ''}


def _check_uvt_eligibility(profile, idea):
    """
    Check if a user profile meets the idea's uvt_restrictions (post-level).
    User can match by main faculty or any faculty from other_contexts; for each, use that context's study_type/spec/year.
    Returns (allowed: bool, reason: str). reason is only set when allowed is False.
    """
    restrictions_list = _uvt_restrictions_list(getattr(idea, 'uvt_restrictions', None))
    if not restrictions_list:
        return True, ""
    if not profile:
        return False, "Profile is missing or incomplete."
    user_faculties = _user_faculties_normalized(profile)
    for restriction in restrictions_list:
        r_faculty = (restriction.get('faculty') or '').strip()
        if not r_faculty:
            continue
        r_faculty_norm = _normalize_faculty_for_match(r_faculty)
        if r_faculty_norm not in user_faculties:
            continue
        user_study_type, user_spec, user_year = _context_study_fields(profile, r_faculty_norm)
        r_study_type = (restriction.get('study_type') or '').strip()
        if r_study_type and _normalize_faculty_for_match(user_study_type) != _normalize_faculty_for_match(r_study_type):
            continue
        allowed_specs = [s.strip() for s in (restriction.get('specializations') or []) if isinstance(s, str) and s.strip()]
        if allowed_specs:
            user_spec_norm = _normalize_faculty_for_match(user_spec)
            allowed_specs_norm = {_normalize_faculty_for_match(s) for s in allowed_specs}
            if not user_spec_norm or user_spec_norm not in allowed_specs_norm:
                continue
        allowed_years = restriction.get('years') or []
        if allowed_years and (not user_year or str(user_year).strip() not in [str(y).strip() for y in allowed_years]):
            continue
        return True, ""
    return False, (
        "Your faculty, study type, specialization or year does not match the project's eligibility criteria."
    )


def _has_uvt_academic_context(user, profile=None):
    """True if user has academic context (faculty, study_type, study_program, specialization, study_year) so they can be treated as eligible for UVT projects by faculty."""
    profile = profile or getattr(user, 'profile', None)
    if not profile:
        return False
    sy = getattr(profile, 'study_year', None)
    study_year_ok = sy is not None and str(sy).strip() != ''
    return bool(
        (getattr(profile, 'faculty', None) or '').strip()
        and (getattr(profile, 'study_type', None) or '').strip()
        and (getattr(profile, 'study_program', None) or '').strip()
        and (getattr(profile, 'specialization', None) or '').strip()
        and study_year_ok
    )


def check_can_apply_to_uvt_idea(user, idea):
    """
    Check if user can apply to a UVT collective idea (eligibility: UVT student + faculty/email).
    Idea must be loaded with select_related('uvt_category').
    Initiators with UVT academic context (university/email) can apply to projects for their faculty like students.
    Returns (can_apply: bool, error_message: str | None). error_message is set only when can_apply is False.
    """
    if not _idea_has_parent_call(idea):
        return True, None
    category = getattr(idea, 'uvt_category', None)
    cat_faculty = (getattr(category, 'restriction_faculty', None) or '').strip()
    has_post_restrictions = bool(_uvt_restrictions_list(getattr(idea, 'uvt_restrictions', None)))
    profile = getattr(user, 'profile', None)
    user_email = (user.email or '').strip().lower()
    if not user_email and getattr(user, 'username', None) and '@' in (user.username or ''):
        user_email = (user.username or '').strip().lower()
    raw_allowed = getattr(category, 'allowed_apply_emails', None) if category else None
    if isinstance(raw_allowed, list):
        cat_allowed_set = set((e or '').strip().lower() for e in raw_allowed if e)
        if user_email and user_email in cat_allowed_set:
            return True, None
    requires_uvt_eligibility = bool(cat_faculty or has_post_restrictions)
    # Block initiators only if they do not have UVT academic context; those with context are eligible by faculty like students
    if requires_uvt_eligibility and profile and profile.role == 'initiator' and not _has_uvt_academic_context(user, profile):
        return False, "Initiators cannot apply to UVT Collective projects. You can apply to normal projects."
    # Same as frontend: allow either classic UVT identity (university/email) or initiator with full academic profile (faculty, study_type, study_program, specialization, study_year)
    is_uvt_student = (
        (profile and profile.university and 'west university' in (profile.university or '').lower())
        or (user.email and (user.email or '').strip().lower().endswith('@e-uvt.ro'))
        or (profile and profile.role == 'initiator' and _has_uvt_academic_context(user, profile))
    )
    if requires_uvt_eligibility and not is_uvt_student:
        return False, "This project is exclusively for students from West University of Timisoara."
    # Faculty/category visibility: same rules as project visibility and post-level restrictions
    if not user_eligible_for_uvt_post(user, idea):
        return False, "This project is not open to your faculty."
    # If post has uvt_restrictions (faculty/spec/year), they must match (use same normalized list as visibility)
    if _uvt_restrictions_list(getattr(idea, 'uvt_restrictions', None)):
        allowed, reason = _check_uvt_eligibility(profile, idea)
        if not allowed:
            return False, (reason or "Your faculty, specialization or year is not eligible for this project.")
    return True, None


def check_profile_complete(user):
    """Check if user profile is complete. Returns (is_complete, missing_fields)"""
    missing_fields = []
    
    # Check User fields
    if not user.first_name or not user.first_name.strip():
        missing_fields.append("First Name")
    if not user.last_name or not user.last_name.strip():
        missing_fields.append("Last Name")
    
    # Check UserProfile fields
    profile = getattr(user, 'profile', None)
    if not profile:
        missing_fields.extend(["Phone", "Institution/Company", "Position", "CV"])
        return False, missing_fields
    
    if not profile.phone or not profile.phone.strip():
        missing_fields.append("Phone Number")
    if not profile.university or not profile.university.strip():
        missing_fields.append("Institution/Company")
    if not profile.position or not profile.position.strip():
        missing_fields.append("Position")
    if not profile.cv:
        missing_fields.append("CV")
    
    return len(missing_fields) == 0, missing_fields

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def check_profile_complete_endpoint(request):
    """Endpoint to check if user profile is complete. Optional ?idea_id= to also check if user can apply to that UVT idea.
    Optional ?team=1: when applying as team, check all team members' profiles; is_complete is true only if all are complete; returns incomplete_members list."""
    team_check = request.query_params.get('team', '').strip().lower() in ('1', 'true', 'yes')
    if team_check:
        try:
            team_member = TeamMember.objects.select_related('team').get(user=request.user)
            if not team_member.is_leader:
                team_check = False
            else:
                team = team_member.team
        except TeamMember.DoesNotExist:
            team_check = False

    if team_check:
        team_members = TeamMember.objects.filter(team=team).select_related('user')
        incomplete_members = []
        for member in team_members:
            mem_complete, mem_missing = check_profile_complete(member.user)
            if not mem_complete:
                name = (member.user.get_full_name() or member.user.username or member.user.email or "Unknown").strip() or "Unknown"
                incomplete_members.append({"name": name, "email": member.user.email or "", "missing_fields": mem_missing})
        is_complete = len(incomplete_members) == 0
        payload = {
            "is_complete": is_complete,
            "missing_fields": [] if is_complete else (incomplete_members[0]["missing_fields"] if len(incomplete_members) == 1 and incomplete_members[0]["email"] == request.user.email else []),
            "incomplete_members": incomplete_members,
        }
    else:
        is_complete, missing_fields = check_profile_complete(request.user)
        payload = {
            "is_complete": is_complete,
            "missing_fields": missing_fields,
        }
    idea_id = request.query_params.get('idea_id')
    if idea_id:
        try:
            idea = IdeaPost.objects.select_related('uvt_category').get(id=int(idea_id))
        except (ValueError, IdeaPost.DoesNotExist):
            idea = None
        if idea and _idea_has_parent_call(idea):
            can_apply, reason = check_can_apply_to_uvt_idea(request.user, idea)
            payload["can_apply_to_idea"] = can_apply
            if not can_apply and reason:
                payload["can_apply_reason"] = reason
    return Response(payload)

def actualizeaza_nr_de_utilizatori(idea):
    # Count only CONFIRMED applications (applicant confirmed acceptance); 'accepted' = offer extended, slot not taken yet
    numar_acceptati_individual = IdeaApplication.objects.filter(idea_post=idea, status='confirmed').count()
    numar_acceptati_echipe = 0
    for team_app in TeamApplication.objects.filter(idea_post=idea, status='confirmed').select_related('team'):
        numar_acceptati_echipe += TeamMember.objects.filter(team=team_app.team).count()
    total_acceptati = numar_acceptati_individual + numar_acceptati_echipe
    IdeaPost.objects.filter(id=idea.id).update(nr_de_utilizatori=total_acceptati)


def _count_user_applications_in_category(user, category_id):
    """
    Count how many active (pending, accepted, confirmed) applications the user has in this category
    across BOTH individual and team applications. Withdrawn/rejected do not count (user can re-apply).
    """
    if not category_id:
        return 0
    ind = IdeaApplication.objects.filter(
        user=user,
        idea_post__uvt_category_id=category_id,
        status__in=['pending', 'accepted', 'confirmed']
    ).count()
    user_team_ids = TeamMember.objects.filter(user=user).values_list('team_id', flat=True)
    team_apps = TeamApplication.objects.filter(
        idea_post__uvt_category_id=category_id,
        status__in=['pending', 'accepted', 'confirmed'],
        team_id__in=user_team_ids
    ).count()
    return ind + team_apps


def _count_user_confirmed_projects_in_category(user, category_id):
    """
    Count how many distinct projects the user has in 'confirmed' state in this category
    (individual confirmed + team confirmed). Used to enforce max_confirm_acceptance_projects.
    """
    if not category_id:
        return 0
    idea_ids = set(
        IdeaApplication.objects.filter(
            user=user,
            status='confirmed',
            idea_post__uvt_category_id=category_id
        ).values_list('idea_post_id', flat=True)
    )
    try:
        team = TeamMember.objects.select_related('team').get(user=user).team
        team_idea_ids = TeamApplication.objects.filter(
            team=team,
            status='confirmed',
            idea_post__uvt_category_id=category_id
        ).values_list('idea_post_id', flat=True)
        idea_ids.update(team_idea_ids)
    except TeamMember.DoesNotExist:
        pass
    return len(idea_ids)


def _get_user_category_applications(user, category_id, statuses, exclude_idea_id=None):
    if not category_id:
        return []

    conflicts = []
    individual_qs = IdeaApplication.objects.filter(
        user=user,
        idea_post__uvt_category_id=category_id,
        status__in=statuses,
    ).select_related('idea_post')
    if exclude_idea_id is not None:
        individual_qs = individual_qs.exclude(idea_post_id=exclude_idea_id)
    for application in individual_qs:
        conflicts.append({
            'application_type': 'individual',
            'status': application.status,
            'idea_name': application.idea_post.nume,
        })

    user_team_ids = TeamMember.objects.filter(user=user).values_list('team_id', flat=True)
    team_qs = TeamApplication.objects.filter(
        team_id__in=user_team_ids,
        idea_post__uvt_category_id=category_id,
        status__in=statuses,
    ).select_related('idea_post', 'team')
    if exclude_idea_id is not None:
        team_qs = team_qs.exclude(idea_post_id=exclude_idea_id)
    for application in team_qs:
        conflicts.append({
            'application_type': 'team',
            'status': application.status,
            'idea_name': application.idea_post.nume,
            'team_name': application.team.name,
        })

    return conflicts


def _get_feedback_application_type(user, idea):
    if IdeaApplication.objects.filter(user=user, idea_post=idea, status='confirmed').exists():
        return 'individual'

    current_team_ids = TeamMember.objects.filter(user=user).values_list('team_id', flat=True)
    confirmed_team_apps = TeamApplication.objects.filter(idea_post=idea, status='confirmed')
    if confirmed_team_apps.filter(team_id__in=current_team_ids).exists():
        return 'team'

    confirmed_team_ids = list(confirmed_team_apps.values_list('team_id', flat=True))
    if confirmed_team_ids and TeamApplicationLeftMember.objects.filter(
        idea_post=idea,
        user=user,
        team_id__in=confirmed_team_ids,
    ).exists():
        return 'team'

    return None


def _format_category_conflicts(conflicts):
    formatted = []
    for conflict in conflicts:
        if conflict['application_type'] == 'team':
            formatted.append(f"{conflict['idea_name']} (team {conflict['team_name']}, {conflict['status']})")
        else:
            formatted.append(f"{conflict['idea_name']} ({conflict['status']})")
    return ', '.join(formatted)


def _send_single_acceptance_conflict_notifications(coordinator, recipients, idea, call_name, details):
    coordinator_message = (
        f"Acceptance blocked for '{idea.nume}'. This participant already has an accepted or confirmed place in call '{call_name}': {details}."
    )
    send_notification(coordinator, coordinator_message, subject=f"Acceptance blocked - {idea.nume}")

    recipient_message = (
        f"A coordinator attempted to accept you for '{idea.nume}', but you already have an accepted or confirmed place in call '{call_name}': {details}."
    )
    for recipient in recipients:
        send_notification(recipient, recipient_message, subject=f"Acceptance blocked - {idea.nume}")


def _get_submission_policy(category):
    if not category:
        return None
    policy = getattr(category, 'submission_policy', None)
    if policy in dict(Call.SUBMISSION_POLICY_CHOICES):
        return policy
    return 'multiple_single_acceptance'


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def apply_to_idea(request, idea_id):
    if not user_has_permission(request.user, 'apply_to_projects'):
        return Response({'error': 'You do not have permission to apply to projects.'}, status=status.HTTP_403_FORBIDDEN)

    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    # For UVT collective: hard block if post has faculty restriction and none of user's faculties match
    # BUT skip if user's email is in category's allowed_apply_emails
    if _idea_has_parent_call(idea):
        post_faculties = _post_allowed_faculties(idea)
        if post_faculties:
            user_email = (request.user.email or '').strip().lower()
            category = getattr(idea, 'uvt_category', None)
            raw_allowed = getattr(category, 'allowed_apply_emails', None) if category else None
            email_whitelisted = False
            if isinstance(raw_allowed, list) and user_email:
                email_whitelisted = user_email in set((e or '').strip().lower() for e in raw_allowed if e)
            if not email_whitelisted:
                profile = getattr(request.user, 'profile', None)
                user_faculties = _user_faculties_normalized(profile) if profile else set()
                if not (user_faculties & post_faculties):
                    return Response({
                        "error": "This project is not open to your faculty.",
                        "details": "This project is not open to your faculty.",
                    }, status=status.HTTP_403_FORBIDDEN)
    # Initiators cannot apply to their own project; admins can apply to projects they created
    profile = getattr(request.user, 'profile', None)
    if profile and profile.role == 'initiator':
        if idea.user_id == request.user.id or (idea.posted_on_behalf_of_id and idea.posted_on_behalf_of_id == request.user.id):
            return Response({
                "error": "You cannot apply to your own project as an initiator."
            }, status=status.HTTP_403_FORBIDDEN)
    existing = IdeaApplication.objects.filter(user=request.user, idea_post=idea).first()
    if existing and existing.status in ('pending', 'accepted', 'confirmed'):
        return Response({
            "error": "You have already applied to this idea.",
            "current_status": existing.status,
        }, status=400)
    if existing and existing.status == 'rejected':
        return Response({
            "error": "You cannot apply to this project again because your previous application was rejected.",
            "details": "Rejected applications cannot be resubmitted for this project.",
        }, status=status.HTTP_400_BAD_REQUEST)

    # Block applying to any project while user has an accepted offer whose deadline has passed (not yet auto-withdrawn)
    if _user_has_expired_accepted_offer(request.user):
        return Response({
            "error": "You have an accepted offer whose response time has expired. Your application will be withdrawn automatically shortly. You cannot apply to other projects until then.",
        }, status=400)

    category = getattr(idea, 'uvt_category', None)
    if category and _get_submission_policy(category) == 'unique_submissions':
        conflicts = _get_user_category_applications(
            request.user,
            category.id,
            statuses=['pending', 'accepted', 'confirmed'],
            exclude_idea_id=idea.id,
        )
        if conflicts:
            return Response({
                "error": f"This call allows only one active submission at a time. You already have: {_format_category_conflicts(conflicts)}."
            }, status=400)
    if category and getattr(category, 'max_applications_per_applicant', None) is not None:
        max_apps = category.max_applications_per_applicant
        current_count = _count_user_applications_in_category(request.user, category.id)
        if current_count >= max_apps:
            return Response({
                "error": f"In this category you can apply to at most {max_apps} project(s) (individual + team). You already have {current_count} active application(s). Withdraw one or leave a team to free a slot."
            }, status=400)
    if category and getattr(category, 'max_confirm_acceptance_projects', None) is not None:
        max_confirm = category.max_confirm_acceptance_projects
        confirmed_count = _count_user_confirmed_projects_in_category(request.user, category.id)
        if confirmed_count >= max_confirm:
            return Response({
                "error": f"In this category you can confirm at most {max_confirm} project(s). You have already confirmed {confirmed_count}. You cannot apply to more projects in this category."
            }, status=400)

    # Check if profile is complete
    is_complete, missing_fields = check_profile_complete(request.user)
    if not is_complete:
        return Response({
            "error": "Profile incomplete",
            "missing_fields": missing_fields,
            "message": "Please complete your profile before applying. Missing fields: " + ", ".join(missing_fields)
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Check UVT collective eligibility: block if not eligible (always 403 when can_apply is False)
    can_apply, uvt_error = check_can_apply_to_uvt_idea(request.user, idea)
    if not can_apply:
        return Response({
            "error": uvt_error or "You are not eligible to apply to this project.",
            "details": uvt_error or "You are not eligible to apply to this project.",
        }, status=status.HTTP_403_FORBIDDEN)

    # Check application deadline
    deadline = idea.data_final
    if idea.milestones:
        for m in idea.milestones:
             if m.get('is_deadline'):
                try:
                    deadline = datetime.strptime(m['date'], '%Y-%m-%d').date()
                except (ValueError, TypeError):
                    pass
                break
    
    if datetime.now().date() > deadline:
        return Response({"error": f"Applications for this project closed on {deadline}."}, status=400)
    
    answers = request.data.get('answers', [])
    # Re-activate existing withdrawn application (rejected cannot re-apply)
    if existing and existing.status == 'withdrawn':
        existing.status = 'pending'
        existing.answers = answers or existing.answers
        existing.accepted_at = None
        existing.save(update_fields=['status', 'answers', 'accepted_at'])
        application = existing
        actualizeaza_nr_de_utilizatori(idea)
        serializer = IdeaApplicationSerializer(application)
        send_notification(application.user, f"You have successfully re-applied to the project: '{idea.nume}'")
        applicant_name = f"{request.user.first_name} {request.user.last_name}".strip() or request.user.username
        send_notification(
            idea.user,
            f"New application received! {applicant_name} ({request.user.username}) has re-applied to your project: '{idea.nume}'. Review their application in your dashboard.",
            subject=f"New Application - {idea.nume}"
        )
        _add_application_history(idea, 'individual', 're_applied', user=request.user)
        _log_application_action(request, 'application_submitted', f"Re-applied to project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'applicant_user_id': request.user.id, 'applicant_username': request.user.username, 'application_id': application.id, 'status': 'pending', 're_applied': True})
        return Response(serializer.data, status=200)
    # New application
    application = IdeaApplication.objects.create(user=request.user, idea_post=idea, answers=answers)
    _add_application_history(idea, 'individual', 'registered', user=request.user)
    serializer = IdeaApplicationSerializer(application)
    send_notification(application.user, f"You have successfully applied to the project: '{idea.nume}'")
    applicant_name = f"{request.user.first_name} {request.user.last_name}".strip() or request.user.username
    send_notification(
        idea.user,
        f"New application received! {applicant_name} ({request.user.username}) has applied to your project: '{idea.nume}'. Review their application in your dashboard.",
        subject=f"New Application - {idea.nume}"
    )
    _log_application_action(request, 'application_submitted', f"Applied to project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'applicant_user_id': request.user.id, 'applicant_username': request.user.username, 'application_id': application.id, 'status': 'pending'})
    return Response(serializer.data, status=201)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_applicants_for_idea(request, idea_id):
    idea = get_object_or_404(IdeaPost, id=idea_id)
    if not _can_view_applicants(idea, request.user):
        return Response({'error': 'You are not authorized to view applicants for this idea.'}, status=403)
    applications = IdeaApplication.objects.filter(idea_post=idea)
    serializer = IdeaApplicationSerializer(applications, many=True)
    return Response(serializer.data)

def _application_payload(app, application_type, team_name=None, idea=None):
    """Build one application entry for my-applications; idea must be loaded with uvt_category for deadline."""
    payload = {
        "idea_id": app.idea_post_id,
        "status": app.status,
        "applied_at": app.applied_at,
        "application_type": application_type,
        "accepted_at": app.accepted_at.isoformat() if getattr(app, 'accepted_at', None) else None,
    }
    if team_name is not None:
        payload["team_name"] = team_name
    if app.status == 'accepted' and getattr(app, 'accepted_at', None):
        idea = idea or getattr(app, 'idea_post', None)
        cat = getattr(idea, 'uvt_category', None) if idea else None
        hours = getattr(cat, 'acceptance_deadline_hours', None) if cat else None
        hours = hours or 48  # 48h default pentru proiecte home (fără categorie)
        if hours and hours > 0:
            from datetime import timedelta
            deadline = app.accepted_at + timedelta(hours=hours)
            remaining = (deadline - now()).total_seconds()
            payload["acceptance_deadline_hours"] = hours
            payload["acceptance_deadline_utc"] = deadline.isoformat()
            payload["remaining_seconds"] = max(0, int(remaining))
    return payload


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_applied_ideas(request):
    # Individual applications (load idea with category for accepted deadline)
    applications = IdeaApplication.objects.filter(user=request.user).select_related('idea_post', 'idea_post__uvt_category')
    data = [_application_payload(app, "individual", idea=app.idea_post) for app in applications]

    try:
        team_member = TeamMember.objects.select_related('team').get(user=request.user)
        team_applications = TeamApplication.objects.filter(team=team_member.team).select_related('idea_post', 'idea_post__uvt_category')
        for app in team_applications:
            data.append(_application_payload(app, "team", team_member.team.name, idea=app.idea_post))
    except TeamMember.DoesNotExist:
        pass

    return Response({"applications": data})


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def project_feedback(request, idea_id):
    idea = get_object_or_404(IdeaPost, id=idea_id)

    if now().date() <= idea.data_final:
        return Response({
            'error': 'Feedback can be submitted only after the project has ended.'
        }, status=status.HTTP_400_BAD_REQUEST)

    application_type = _get_feedback_application_type(request.user, idea)
    if not application_type:
        return Response({
            'error': 'Only confirmed participants can access this feedback form.'
        }, status=status.HTTP_403_FORBIDDEN)

    existing = ProjectFeedback.objects.filter(user=request.user, idea_post=idea).first()

    if request.method == 'GET':
        return Response({
            'submitted': existing is not None,
            'application_type': application_type,
            'feedback': ProjectFeedbackSerializer(existing).data if existing else None,
        })

    if existing:
        return Response({
            'error': 'Feedback has already been submitted for this project.'
        }, status=status.HTTP_400_BAD_REQUEST)

    serializer = ProjectFeedbackSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    feedback = ProjectFeedback.objects.create(
        user=request.user,
        idea_post=idea,
        application_type=application_type,
        **serializer.validated_data,
    )

    return Response({
        'submitted': True,
        'application_type': application_type,
        'feedback': ProjectFeedbackSerializer(feedback).data,
    }, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def accept_applicant(request, idea_id, applicant_id):
    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    if not user_has_permission(request.user, 'manage_any_registrations') and idea.user != request.user:
        return Response({"error": "You do not have permission to modify this idea."}, status=403)
    application = get_object_or_404(IdeaApplication, idea_post=idea, user__id=applicant_id)
    if application.status == 'confirmed':
        return Response({"error": "Cannot change decision: applicant has already confirmed acceptance."}, status=400)
    category = getattr(idea, 'uvt_category', None)
    if category and _get_submission_policy(category) == 'multiple_single_acceptance':
        conflicts = _get_user_category_applications(
            application.user,
            category.id,
            statuses=['accepted', 'confirmed'],
            exclude_idea_id=idea.id,
        )
        if conflicts:
            details = _format_category_conflicts(conflicts)
            _send_single_acceptance_conflict_notifications(
                request.user,
                [application.user],
                idea,
                category.name,
                details,
            )
            return Response({
                "error": f"Acceptance blocked because the applicant already has an accepted or confirmed place in this call: {details}."
            }, status=400)
    # Allow accept when pending or when reversing a previous reject
    application.status = 'accepted'
    application.accepted_at = now()
    application.save(update_fields=['status', 'accepted_at'])
    _add_application_history(idea, 'individual', 'accepted', user=application.user)
    actualizeaza_nr_de_utilizatori(idea)
    send_notification(application.user, f"You have been accepted to the project: '{idea.nume}'. You can confirm or refuse this offer from your Applied projects.")
    _log_application_action(request, 'application_accepted', f"Applicant {application.user.username} accepted for project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'applicant_user_id': application.user.id, 'applicant_username': application.user.username, 'application_id': application.id, 'status': 'accepted', 'accepted_by_user_id': request.user.id})
    return Response({"message": f"Applicant {application.user.username} has been accepted."})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def reject_applicant(request, idea_id, applicant_id):
    idea = get_object_or_404(IdeaPost, id=idea_id)
    # Only admin or project owner can reject applicants
    if not user_has_permission(request.user, 'manage_any_registrations') and idea.user != request.user:
        return Response({"error": "You do not have permission to modify this idea."}, status=403)
    application = get_object_or_404(IdeaApplication, idea_post=idea, user__id=applicant_id)
    if application.status == 'confirmed':
        return Response({"error": "Cannot change decision: applicant has already confirmed acceptance."}, status=400)
    application.status = 'rejected'
    application.accepted_at = None  # clear if was previously accepted
    application.save(update_fields=['status', 'accepted_at'])
    _add_application_history(idea, 'individual', 'rejected', user=application.user)
    actualizeaza_nr_de_utilizatori(idea)
    send_notification(application.user, f"You have been rejected from the project: '{idea.nume}'")
    _log_application_action(request, 'application_rejected', f"Applicant {application.user.username} rejected for project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'applicant_user_id': application.user.id, 'applicant_username': application.user.username, 'application_id': application.id, 'status': 'rejected', 'rejected_by_user_id': request.user.id})
    return Response({"message": f"Applicant {application.user.username} has been rejected."})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_notifications(request):
    notifications = Notification.objects.filter(user=request.user).order_by('-created_at')
    serializer = NotificationSerializer(notifications, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_notification_as_read(request, notification_id):
    try:
        notif = Notification.objects.get(id=notification_id, user=request.user)
        notif.is_read = True
        notif.delete()
        return Response({'message': 'Notification marked as read'})
    except Notification.DoesNotExist:
        return Response({'error': 'Notification not found'}, status=404)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_notifications_as_read(request):
    from .models import Notification
    notifications = Notification.objects.filter(user=request.user)
    count = notifications.count()
    notifications.delete()
    return Response({'message': f'{count} notifications marked as read and deleted.'})

# ==================== TEAM APPLICATION ENDPOINTS ====================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def apply_team_to_idea(request, idea_id):
    """Apply as a team to an idea post - only team leader can apply"""
    if not user_has_permission(request.user, 'apply_to_projects'):
        return Response({'error': 'You do not have permission to apply to projects.'}, status=status.HTTP_403_FORBIDDEN)

    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    # For UVT collective: hard block if post has faculty restriction and none of user's faculties match
    # BUT skip if user's email is in category's allowed_apply_emails
    if _idea_has_parent_call(idea):
        post_faculties = _post_allowed_faculties(idea)
        if post_faculties:
            user_email = (request.user.email or '').strip().lower()
            category = getattr(idea, 'uvt_category', None)
            raw_allowed = getattr(category, 'allowed_apply_emails', None) if category else None
            email_whitelisted = False
            if isinstance(raw_allowed, list) and user_email:
                email_whitelisted = user_email in set((e or '').strip().lower() for e in raw_allowed if e)
            if not email_whitelisted:
                profile = getattr(request.user, 'profile', None)
                user_faculties = _user_faculties_normalized(profile) if profile else set()
                if not (user_faculties & post_faculties):
                    return Response({
                        "error": "This project is not open to your faculty.",
                        "details": "This project is not open to your faculty.",
                    }, status=status.HTTP_403_FORBIDDEN)
    # Initiators cannot apply to their own project; admins can apply to projects they created
    profile = getattr(request.user, 'profile', None)
    if profile and profile.role == 'initiator':
        if idea.user_id == request.user.id or (idea.posted_on_behalf_of_id and idea.posted_on_behalf_of_id == request.user.id):
            return Response({
                "error": "You cannot apply to your own project as an initiator."
            }, status=status.HTTP_403_FORBIDDEN)
    # Check if user is part of a team
    try:
        team_member = TeamMember.objects.select_related('team').get(user=request.user)
        team = team_member.team
    except TeamMember.DoesNotExist:
        return Response({"error": "You are not part of a team. Create or join a team to apply as a team."}, status=400)
    
    # Check if user is team leader
    if not team_member.is_leader:
        return Response({"error": "Only the team leader can apply on behalf of the team."}, status=403)

    # Team must have at least 2 members to apply
    team_member_count = TeamMember.objects.filter(team=team).count()
    if team_member_count < 2:
        return Response({
            "error": "A team must have at least 2 members to apply.",
            "details": "A team must be formed by at least 2 members in order to apply.",
        }, status=status.HTTP_400_BAD_REQUEST)

    # Category team size restrictions: if category has min/max team size, enforce them
    category = getattr(idea, 'uvt_category', None)
    if category and getattr(category, 'team_size_restrictions', False):
        min_size = getattr(category, 'min_team_size', None)
        max_size = getattr(category, 'max_team_size', None)
        if min_size is not None and max_size is not None:
            if team_member_count < min_size:
                return Response({
                    "error": f"This category requires teams to have at least {min_size} members to apply. Your team has {team_member_count}.",
                    "details": f"Minimum team size for this category is {min_size} members.",
                }, status=status.HTTP_400_BAD_REQUEST)
            if team_member_count > max_size:
                return Response({
                    "error": f"This category allows teams of at most {max_size} members to apply. Your team has {team_member_count}.",
                    "details": f"Maximum team size for this category is {max_size} members.",
                }, status=status.HTTP_400_BAD_REQUEST)
    if category and _get_submission_policy(category) == 'unique_submissions':
        team_members = TeamMember.objects.filter(team=team).select_related('user')
        for member in team_members:
            conflicts = _get_user_category_applications(
                member.user,
                category.id,
                statuses=['pending', 'accepted', 'confirmed'],
                exclude_idea_id=idea.id,
            )
            if conflicts:
                member_name = (member.user.get_full_name() or member.user.username or 'Unknown').strip() or 'Unknown'
                return Response({
                    "error": f"This call allows only one active submission at a time. Team member {member_name} already has: {_format_category_conflicts(conflicts)}."
                }, status=400)
    
    # Check if profile is complete (leader)
    is_complete, missing_fields = check_profile_complete(request.user)
    if not is_complete:
        return Response({
            "error": "Profile incomplete",
            "missing_fields": missing_fields,
            "message": "Please complete your profile before applying. Missing fields: " + ", ".join(missing_fields)
        }, status=status.HTTP_400_BAD_REQUEST)

    # Check that ALL team members have complete profiles
    team_members = TeamMember.objects.filter(team=team).select_related('user')
    incomplete_members = []
    for member in team_members:
        mem_complete, mem_missing = check_profile_complete(member.user)
        if not mem_complete:
            name = (member.user.get_full_name() or member.user.username or member.user.email or "Unknown").strip() or "Unknown"
            incomplete_members.append({"name": name, "email": member.user.email or "", "missing_fields": mem_missing})
    if incomplete_members:
        details = "; ".join(
            f"{m['name']}: {', '.join(m['missing_fields'])}" for m in incomplete_members
        )
        return Response({
            "error": "Not all team members have complete profiles.",
            "incomplete_members": incomplete_members,
            "message": "Every team member must have a complete profile (first name, last name, phone, institution, position, CV) before applying. " + details
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Check if this is a UVT collective project - eligibility via check_can_apply_to_uvt_idea (initiators with UVT academic context can apply for their faculty)
    if _idea_has_parent_call(idea):
        can_apply, uvt_error = check_can_apply_to_uvt_idea(request.user, idea)
        if not can_apply:
            return Response({"error": uvt_error or "You are not eligible to apply.", "details": uvt_error or "You are not eligible to apply."}, status=status.HTTP_403_FORBIDDEN)
        # All team members must meet eligibility (faculty, study type, specialization, year) or be in category's allowed_apply_emails
        category = getattr(idea, 'uvt_category', None)
        raw_allowed = getattr(category, 'allowed_apply_emails', None) if category else None
        if not isinstance(raw_allowed, list):
            raw_allowed = []
        cat_allowed_emails = set((e or '').strip().lower() for e in raw_allowed if e)
        if idea.uvt_restrictions or cat_allowed_emails:
            team_members = TeamMember.objects.filter(team=team).select_related('user')
            for member in team_members:
                member_email = (member.user.email or '').strip().lower()
                if member_email and member_email in cat_allowed_emails:
                    continue
                member_profile = getattr(member.user, 'profile', None)
                allowed, reason = _check_uvt_eligibility(member_profile, idea)
                if not allowed:
                    member_name = (member.user.get_full_name() or member.user.username or 'Unknown').strip() or 'Unknown'
                    return Response({
                        "error": "Application could not be completed. Not all team members meet the eligibility criteria.",
                        "details": f"Team member {member_name} does not meet the eligibility criteria (faculty, study type, specialization or year). {reason}"
                    }, status=status.HTTP_403_FORBIDDEN)
    
    existing_team_app = TeamApplication.objects.filter(team=team, idea_post=idea).first()
    if existing_team_app and existing_team_app.status in ('pending', 'accepted', 'confirmed'):
        return Response({"error": "Your team has already applied to this idea."}, status=400)
    if existing_team_app and existing_team_app.status == 'rejected':
        return Response({
            "error": "Your team cannot apply to this project again because your previous application was rejected.",
            "details": "Rejected applications cannot be resubmitted for this project.",
        }, status=status.HTTP_400_BAD_REQUEST)

    # Block applying while user (team) has an accepted offer whose deadline has passed (not yet auto-withdrawn)
    if _user_has_expired_accepted_offer(request.user):
        return Response({
            "error": "You have an accepted offer whose response time has expired. Your application will be withdrawn automatically shortly. You cannot apply to other projects until then.",
        }, status=400)

    category = getattr(idea, 'uvt_category', None)
    if category and getattr(category, 'max_applications_per_applicant', None) is not None:
        max_apps = category.max_applications_per_applicant
        team_members = TeamMember.objects.filter(team=team).select_related('user')
        for member in team_members:
            current_count = _count_user_applications_in_category(member.user, category.id)
            if current_count >= max_apps:
                member_name = (member.user.get_full_name() or member.user.username or 'Unknown').strip() or 'Unknown'
                return Response({
                    "error": f"In this category each person can have at most {max_apps} active application(s) (individual + team). Team member {member_name} already has {current_count}. They can withdraw an individual application or leave the team to free a slot."
                }, status=400)
    if category and getattr(category, 'max_confirm_acceptance_projects', None) is not None:
        max_confirm = category.max_confirm_acceptance_projects
        confirmed_count = _count_user_confirmed_projects_in_category(request.user, category.id)
        if confirmed_count >= max_confirm:
            return Response({
                "error": f"In this category you can confirm at most {max_confirm} project(s). You have already confirmed {confirmed_count}. You cannot apply to more projects in this category."
            }, status=400)

    # Check application deadline
    deadline = idea.data_final
    if idea.milestones:
        for m in idea.milestones:
             if m.get('is_deadline'):
                try:
                    deadline = datetime.strptime(m['date'], '%Y-%m-%d').date()
                except (ValueError, TypeError):
                    pass
                break
    
    if datetime.now().date() > deadline:
        return Response({"error": f"Applications for this project closed on {deadline}."}, status=400)
    
    answers = request.data.get('answers', [])
    # Re-activate existing withdrawn team application (rejected cannot re-apply)
    if existing_team_app and existing_team_app.status == 'withdrawn':
        existing_team_app.status = 'pending'
        existing_team_app.answers = answers or existing_team_app.answers
        existing_team_app.applied_by = request.user
        existing_team_app.accepted_at = None
        existing_team_app.save(update_fields=['status', 'answers', 'applied_by_id', 'accepted_at'])
        application = existing_team_app
        actualizeaza_nr_de_utilizatori(idea)
        team_members = TeamMember.objects.filter(team=team).select_related('user')
        for member in team_members:
            send_notification(
                member.user,
                f"Your team '{team.name}' has re-applied to the project: '{idea.nume}'"
            )
        team_leader = TeamMember.objects.filter(team=team, is_leader=True).first()
        leader_name = f"{team_leader.user.first_name} {team_leader.user.last_name}".strip() if team_leader else team.name
        send_notification(
            idea.user,
            f"Team '{team.name}' (leader: {leader_name}) has re-applied to your project: '{idea.nume}'. Review their application in your dashboard.",
            subject=f"New Application - {idea.nume}"
        )
        _add_application_history(idea, 'team', 're_applied', team=team)
        _log_application_action(request, 'application_submitted', f"Team '{team.name}' re-applied to project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'team_id': team.id, 'team_name': team.name, 'application_id': application.id, 'status': 'pending', 're_applied': True})
        serializer = TeamApplicationSerializer(application)
        return Response(serializer.data, status=200)
    
    # Create new team application
    application = TeamApplication.objects.create(
        team=team,
        idea_post=idea,
        applied_by=request.user,
        answers=answers
    )
    _add_application_history(idea, 'team', 'registered', team=team)
    team_members = TeamMember.objects.filter(team=team).select_related('user')
    for member in team_members:
        send_notification(
            member.user, 
            f"Your team '{team.name}' has applied to the project: '{idea.nume}'"
        )
    
    team_leader = TeamMember.objects.filter(team=team, is_leader=True).first()
    leader_name = f"{team_leader.user.first_name} {team_leader.user.last_name}".strip() if team_leader else team.name
    send_notification(
        idea.user,
        f"New team application received! Team '{team.name}' (led by {leader_name}) has applied to your project: '{idea.nume}'. Review their application in your dashboard.",
        subject=f"New Team Application - {idea.nume}"
    )
    _log_application_action(request, 'application_submitted', f"Team '{team.name}' applied to project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'team_id': team.id, 'team_name': team.name, 'application_id': application.id, 'status': 'pending'})
    serializer = TeamApplicationSerializer(application)
    return Response(serializer.data, status=201)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_team_applicants_for_idea(request, idea_id):
    """Get all team applications for a specific idea (all statuses)."""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    if not _can_view_applicants(idea, request.user):
        return Response({'error': 'You do not have permission to view applicants for this idea.'}, status=403)
    applications = TeamApplication.objects.filter(idea_post=idea).select_related('team', 'applied_by')
    serializer = TeamApplicationSerializer(applications, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def accept_team_applicant(request, idea_id, team_id):
    """Accept a team application"""
    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    if not user_has_permission(request.user, 'manage_any_registrations') and idea.user != request.user:
        return Response({"error": "You do not have permission to modify this idea."}, status=403)
    application = get_object_or_404(TeamApplication, idea_post=idea, team__id=team_id)
    if application.status == 'confirmed':
        return Response({"error": "Cannot change decision: applicant has already confirmed acceptance."}, status=400)
    category = getattr(idea, 'uvt_category', None)
    if category and _get_submission_policy(category) == 'multiple_single_acceptance':
        team_members = TeamMember.objects.filter(team=application.team).select_related('user')
        member_conflicts = []
        for member in team_members:
            conflicts = _get_user_category_applications(
                member.user,
                category.id,
                statuses=['accepted', 'confirmed'],
                exclude_idea_id=idea.id,
            )
            if conflicts:
                member_name = (member.user.get_full_name() or member.user.username or 'Unknown').strip() or 'Unknown'
                member_conflicts.append(f"{member_name}: {_format_category_conflicts(conflicts)}")
        if member_conflicts:
            details = '; '.join(member_conflicts)
            _send_single_acceptance_conflict_notifications(
                request.user,
                [member.user for member in team_members],
                idea,
                category.name,
                details,
            )
            return Response({
                "error": f"Acceptance blocked because one or more team members already have an accepted or confirmed place in this call: {details}."
            }, status=400)
    # Allow accept when pending or when reversing a previous reject
    application.status = 'accepted'
    application.accepted_at = now()
    application.save(update_fields=['status', 'accepted_at'])
    _add_application_history(idea, 'team', 'accepted', team=application.team)
    actualizeaza_nr_de_utilizatori(idea)
    team_members = TeamMember.objects.filter(team=application.team).select_related('user')
    for member in team_members:
        send_notification(
            member.user,
            f"Your team '{application.team.name}' has been accepted to the project: '{idea.nume}'. You can confirm or refuse this offer from your Applied projects."
        )
    _log_application_action(request, 'application_accepted', f"Team '{application.team.name}' accepted for project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'team_id': application.team.id, 'team_name': application.team.name, 'application_id': application.id, 'status': 'accepted', 'accepted_by_user_id': request.user.id})
    return Response({"message": f"Team {application.team.name} has been accepted."})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def reject_team_applicant(request, idea_id, team_id):
    """Reject a team application"""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    # Only admin or project owner can reject teams
    if not user_has_permission(request.user, 'manage_any_registrations') and idea.user != request.user:
        return Response({"error": "You do not have permission to modify this idea."}, status=403)
    
    application = get_object_or_404(TeamApplication, idea_post=idea, team__id=team_id)
    if application.status == 'confirmed':
        return Response({"error": "Cannot change decision: applicant has already confirmed acceptance."}, status=400)
    application.status = 'rejected'
    application.accepted_at = None  # clear if was previously accepted
    application.save(update_fields=['status', 'accepted_at'])
    _add_application_history(idea, 'team', 'rejected', team=application.team)
    actualizeaza_nr_de_utilizatori(idea)
    # Notify all team members
    team_members = TeamMember.objects.filter(team=application.team).select_related('user')
    for member in team_members:
        send_notification(
            member.user,
            f"Your team '{application.team.name}' has been rejected from the project: '{idea.nume}'"
        )
    _log_application_action(request, 'application_rejected', f"Team '{application.team.name}' rejected for project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'team_id': application.team.id, 'team_name': application.team.name, 'application_id': application.id, 'status': 'rejected', 'rejected_by_user_id': request.user.id})
    return Response({"message": f"Team {application.team.name} has been rejected."})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_team_applied_ideas(request):
    """Get all ideas that user's team has applied to"""
    try:
        team_member = TeamMember.objects.select_related('team').get(user=request.user)
        team = team_member.team
    except TeamMember.DoesNotExist:
        return Response({"applications": []})
    
    applications = TeamApplication.objects.filter(team=team)
    data = [
        {
            "idea_id": app.idea_post.id,
            "status": app.status,
            "applied_at": app.applied_at,
            "team_name": team.name,
        }
        for app in applications
    ]
    return Response({"applications": data})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def check_user_team_status(request):
    """Check if user is part of a team"""
    try:
        team_member = TeamMember.objects.select_related('team').get(user=request.user)
        return Response({
            "has_team": True,
            "team_name": team_member.team.name,
            "team_code": team_member.team.code,
            "is_leader": team_member.is_leader
        })
    except TeamMember.DoesNotExist:
        return Response({"has_team": False})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def check_application_status(request, idea_id):
    """Check if user has already applied to this idea (individually or as a team); returns status for each.
    Withdrawn/rejected count as 'can apply again' so has_*_application is True only for pending/accepted/confirmed."""
    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    individual_app = IdeaApplication.objects.filter(user=request.user, idea_post=idea).first()
    active_statuses = ['pending', 'accepted', 'confirmed']
    has_individual_application = individual_app is not None and individual_app.status in active_statuses
    individual_application_status = individual_app.status if individual_app else None
    has_team_application = False
    team_application_status = None
    try:
        team_member = TeamMember.objects.select_related('team').get(user=request.user)
        team_app = TeamApplication.objects.filter(team=team_member.team, idea_post=idea).first()
        if team_app:
            team_application_status = team_app.status
            has_team_application = team_app.status in active_statuses
    except TeamMember.DoesNotExist:
        pass
    payload = {
        "has_individual_application": has_individual_application,
        "has_team_application": has_team_application,
        "individual_application_status": individual_application_status,
        "team_application_status": team_application_status,
        "has_any_application": has_individual_application or has_team_application,
        "has_expired_accepted_offer": _user_has_expired_accepted_offer(request.user),
    }
    cat = getattr(idea, 'uvt_category', None)
    if cat and getattr(cat, 'max_confirm_acceptance_projects', None) is not None:
        payload["category_max_confirm_acceptance"] = cat.max_confirm_acceptance_projects
        payload["user_confirmed_count_in_category"] = _count_user_confirmed_projects_in_category(request.user, cat.id)
    if individual_app and individual_app.status == 'accepted' and getattr(individual_app, 'accepted_at', None):
        cat = getattr(idea, 'uvt_category', None)
        hours = getattr(cat, 'acceptance_deadline_hours', None) if cat else None
        hours = hours or 48  # 48h default pentru proiecte home (fără categorie UVT)
        if hours and hours > 0:
            from datetime import timedelta
            deadline = individual_app.accepted_at + timedelta(hours=hours)
            payload["remaining_seconds"] = max(0, int((deadline - now()).total_seconds()))
    try:
        tm = TeamMember.objects.select_related('team').get(user=request.user)
        team_app = TeamApplication.objects.filter(team=tm.team, idea_post=idea).first()
        if team_app and team_app.status == 'accepted' and getattr(team_app, 'accepted_at', None):
            cat = getattr(idea, 'uvt_category', None)
            hours = getattr(cat, 'acceptance_deadline_hours', None) if cat else None
            hours = hours or 48  # 48h default pentru proiecte home
            if hours and hours > 0:
                from datetime import timedelta
                deadline = team_app.accepted_at + timedelta(hours=hours)
                payload["team_remaining_seconds"] = max(0, int((deadline - now()).total_seconds()))
    except TeamMember.DoesNotExist:
        pass
    return Response(payload)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_individual_application(request, idea_id, applicant_id):
    """Withdraw an individual application (admin/owner). Record kept with status=withdrawn."""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    
    # Check if user is admin or the idea owner
    if not user_has_permission(request.user, 'manage_any_registrations') and idea.user != request.user:
        return Response({"error": "You do not have permission to delete this application."}, status=403)
    
    try:
        application = IdeaApplication.objects.get(idea_post=idea, user__id=applicant_id)
        if application.status == 'confirmed':
            return Response({"error": "A confirmed application cannot be withdrawn or modified."}, status=400)
        applicant_username = application.user.username
        application.status = 'withdrawn'
        application.save(update_fields=['status'])
        _add_application_history(idea, 'individual', 'withdrawn', user=application.user)
        actualizeaza_nr_de_utilizatori(idea)
        return Response({
            "message": f"Application from {applicant_username} has been withdrawn."
        }, status=200)
    except IdeaApplication.DoesNotExist:
        return Response({"error": "Application not found."}, status=404)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_team_application(request, idea_id, team_id):
    """Withdraw a team application (admin/owner). Record kept with status=withdrawn."""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    if not user_has_permission(request.user, 'manage_any_registrations') and idea.user != request.user:
        return Response({"error": "You do not have permission to delete this application."}, status=403)
    try:
        application = TeamApplication.objects.get(idea_post=idea, team__id=team_id)
        if application.status == 'confirmed':
            return Response({"error": "A confirmed application cannot be withdrawn or modified."}, status=400)
        team_name = application.team.name
        application.status = 'withdrawn'
        application.save(update_fields=['status'])
        _add_application_history(idea, 'team', 'withdrawn', team=application.team)
        actualizeaza_nr_de_utilizatori(idea)
        return Response({
            "message": f"Team application from {team_name} has been withdrawn."
        }, status=200)
    except TeamApplication.DoesNotExist:
        return Response({"error": "Team application not found."}, status=404)

# ==================== USER SELF-WITHDRAW ENDPOINTS ====================

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def withdraw_individual_application(request, idea_id):
    """Allow user to withdraw their own individual application"""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    
    try:
        application = IdeaApplication.objects.get(idea_post=idea, user=request.user)
        
        if application.status == 'confirmed':
            return Response({"error": "A confirmed application cannot be withdrawn."}, status=400)
        if application.status != 'pending':
            return Response({"error": "You cannot withdraw an application that has already been processed. Use Refuse offer for accepted offers."}, status=400)
        application.status = 'withdrawn'
        application.save(update_fields=['status'])
        _add_application_history(idea, 'individual', 'withdrawn', user=request.user)
        actualizeaza_nr_de_utilizatori(idea)
        send_notification(request.user, f"You have withdrawn your application from the project: '{idea.nume}'")
        _log_application_action(request, 'application_withdrawn', f"Withdrew individual application from project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'applicant_user_id': request.user.id, 'application_id': application.id, 'status': 'withdrawn'})
        return Response({"message": "Your application has been withdrawn successfully.", "status": "withdrawn"}, status=200)
    except IdeaApplication.DoesNotExist:
        return Response({"error": "You do not have an application for this idea."}, status=404)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def withdraw_team_application(request, idea_id):
    """Allow team leader to withdraw team application"""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    
    # Check if user is part of a team
    try:
        team_member = TeamMember.objects.select_related('team').get(user=request.user)
        team = team_member.team
    except TeamMember.DoesNotExist:
        return Response({"error": "You are not part of a team."}, status=400)
    
    # Check if user is team leader
    if not team_member.is_leader:
        return Response({"error": "Only the team leader can withdraw the team application."}, status=403)
    
    try:
        application = TeamApplication.objects.get(idea_post=idea, team=team)
        
        if application.status == 'confirmed':
            return Response({"error": "A confirmed application cannot be withdrawn."}, status=400)
        if application.status != 'pending':
            return Response({"error": "You cannot withdraw an application that has already been processed. Use Refuse offer for accepted offers."}, status=400)
        team_name = team.name
        application.status = 'withdrawn'
        application.save(update_fields=['status'])
        _add_application_history(idea, 'team', 'withdrawn', team=team)
        actualizeaza_nr_de_utilizatori(idea)
        team_members = TeamMember.objects.filter(team=team).select_related('user')
        for member in team_members:
            send_notification(
                member.user,
                f"Team '{team_name}' application to project '{idea.nume}' has been withdrawn."
            )
        _log_application_action(request, 'application_withdrawn', f"Withdrew team '{team_name}' application from project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'team_id': team.id, 'team_name': team_name, 'application_id': application.id, 'status': 'withdrawn'})
        return Response({"message": f"Team {team_name} application has been withdrawn successfully."}, status=200)
    except TeamApplication.DoesNotExist:
        return Response({"error": "Your team does not have an application for this idea."}, status=404)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def confirm_acceptance_individual(request, idea_id):
    """Applicant confirms acceptance (irreversible). Other accepted applications in same category become withdrawn; those owners get email."""
    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    application = IdeaApplication.objects.filter(idea_post=idea, user=request.user).first()
    if not application:
        return Response({"error": "You do not have an application for this project."}, status=404)
    if application.status != 'accepted':
        return Response({"error": "Only an accepted offer can be confirmed."}, status=400)
    if _acceptance_deadline_passed(application, idea):
        return Response({
            "error": "The acceptance deadline has passed. Your application will be automatically withdrawn shortly. You cannot confirm or refuse anymore.",
        }, status=400)
    category_id = getattr(idea, 'uvt_category_id', None)
    if category_id:
        cat = idea.uvt_category
        max_confirm = getattr(cat, 'max_confirm_acceptance_projects', None) or 1
        already_confirmed = IdeaApplication.objects.filter(
            user=request.user, status='confirmed',
            idea_post__uvt_category_id=category_id
        ).count()
        if already_confirmed >= max_confirm:
            return Response({
                "error": f"You can confirm at most {max_confirm} project(s) in this category. You have already confirmed {already_confirmed}."
            }, status=400)
    application.status = 'confirmed'
    application.save()
    _add_application_history(idea, 'individual', 'confirmed', user=request.user)
    actualizeaza_nr_de_utilizatori(idea)
    applicant_label = f"{request.user.get_full_name() or request.user.username}".strip() or request.user.username
    if category_id and _get_submission_policy(idea.uvt_category) == 'unique_submissions':
        others = IdeaApplication.objects.filter(
            user=request.user, status__in=['accepted', 'pending'], idea_post__uvt_category_id=category_id
        ).exclude(idea_post_id=idea_id).select_related('idea_post', 'idea_post__user')
        for other in others:
            other.status = 'withdrawn'
            other.save()
            other_idea = other.idea_post
            _add_application_history(other_idea, 'individual', 'withdrawn_accepted_elsewhere', user=request.user)
            actualizeaza_nr_de_utilizatori(other_idea)
            send_notification(
                other_idea.user,
                f"The applicant {applicant_label} has accepted another offer. Their application to your project '{other_idea.nume}' is now withdrawn.",
                subject="Application withdrawn - applicant accepted elsewhere"
            )
    send_notification(request.user, f"You have confirmed your acceptance to the project: '{idea.nume}'.")
    _log_application_action(request, 'application_confirmed', f"Confirmed acceptance to project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'applicant_user_id': request.user.id, 'application_id': application.id, 'status': 'confirmed'})
    return Response({"message": "Acceptance confirmed."})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def confirm_acceptance_team(request, idea_id):
    """Team leader confirms team acceptance. Other accepted team applications in same category become withdrawn."""
    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    try:
        team_member = TeamMember.objects.select_related('team').get(user=request.user)
    except TeamMember.DoesNotExist:
        return Response({"error": "You are not in a team."}, status=400)
    if not team_member.is_leader:
        return Response({"error": "Only the team leader can confirm acceptance."}, status=403)
    application = TeamApplication.objects.filter(idea_post=idea, team=team_member.team).first()
    if not application:
        return Response({"error": "Your team does not have an application for this project."}, status=404)
    if application.status != 'accepted':
        return Response({"error": "Only an accepted offer can be confirmed."}, status=400)
    if _acceptance_deadline_passed(application, idea):
        return Response({
            "error": "The acceptance deadline has passed. Your application will be automatically withdrawn shortly. You cannot confirm or refuse anymore.",
        }, status=400)
    category_id = getattr(idea, 'uvt_category_id', None)
    if category_id:
        cat = idea.uvt_category
        max_confirm = getattr(cat, 'max_confirm_acceptance_projects', None) or 1
        already_confirmed = TeamApplication.objects.filter(
            team=team_member.team, status='confirmed',
            idea_post__uvt_category_id=category_id
        ).count()
        if already_confirmed >= max_confirm:
            return Response({
                "error": f"Your team can confirm at most {max_confirm} project(s) in this category."
            }, status=400)
    application.status = 'confirmed'
    application.save()
    _add_application_history(idea, 'team', 'confirmed', team=team_member.team)
    actualizeaza_nr_de_utilizatori(idea)
    team_name = team_member.team.name
    if category_id and _get_submission_policy(idea.uvt_category) == 'unique_submissions':
        others = TeamApplication.objects.filter(
            team=team_member.team, status__in=['accepted', 'pending'], idea_post__uvt_category_id=category_id
        ).exclude(idea_post_id=idea_id).select_related('idea_post', 'idea_post__user')
        for other in others:
            other.status = 'withdrawn'
            other.save()
            other_idea = other.idea_post
            _add_application_history(other_idea, 'team', 'withdrawn_accepted_elsewhere', team=team_member.team)
            actualizeaza_nr_de_utilizatori(other_idea)
            send_notification(
                other_idea.user,
                f"The team '{team_name}' has accepted another offer. Their application to your project '{other_idea.nume}' is now withdrawn.",
                subject="Application withdrawn - team accepted elsewhere"
            )
        for member in TeamMember.objects.filter(team=team_member.team).select_related('user'):
            send_notification(member.user, f"Your team has confirmed acceptance to the project: '{idea.nume}'.")
    _log_application_action(request, 'application_confirmed', f"Team '{team_member.team.name}' confirmed acceptance to project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'team_id': team_member.team.id, 'team_name': team_member.team.name, 'application_id': application.id, 'status': 'confirmed'})
    return Response({"message": "Team acceptance confirmed."})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def refuse_acceptance_individual(request, idea_id):
    """Applicant refuses the accepted offer; application becomes withdrawn so they can apply elsewhere (within category limit)."""
    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    application = IdeaApplication.objects.filter(idea_post=idea, user=request.user).first()
    if not application:
        return Response({"error": "You do not have an application for this project."}, status=404)
    if application.status != 'accepted':
        return Response({"error": "Only an accepted offer can be refused."}, status=400)
    if _acceptance_deadline_passed(application, idea):
        return Response({
            "error": "The acceptance deadline has passed. Your application will be automatically withdrawn shortly. You cannot confirm or refuse anymore.",
        }, status=400)
    application.status = 'withdrawn'
    application.save()
    _add_application_history(idea, 'individual', 'refused', user=request.user)
    actualizeaza_nr_de_utilizatori(idea)
    send_notification(request.user, f"You have refused the offer for the project: '{idea.nume}'. You can apply to other projects within the category limit.")
    _log_application_action(request, 'application_refused', f"Refused offer for project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'applicant_user_id': request.user.id, 'application_id': application.id, 'status': 'withdrawn'})
    return Response({"message": "Offer refused."})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def refuse_acceptance_team(request, idea_id):
    """Team leader refuses the accepted offer."""
    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    try:
        team_member = TeamMember.objects.select_related('team').get(user=request.user)
    except TeamMember.DoesNotExist:
        return Response({"error": "You are not in a team."}, status=400)
    if not team_member.is_leader:
        return Response({"error": "Only the team leader can refuse the offer."}, status=403)
    application = TeamApplication.objects.filter(idea_post=idea, team=team_member.team).first()
    if not application:
        return Response({"error": "Your team does not have an application for this project."}, status=404)
    if application.status != 'accepted':
        return Response({"error": "Only an accepted offer can be refused."}, status=400)
    if _acceptance_deadline_passed(application, idea):
        return Response({
            "error": "The acceptance deadline has passed. Your application will be automatically withdrawn shortly. You cannot confirm or refuse anymore.",
        }, status=400)
    application.status = 'withdrawn'
    application.save()
    _add_application_history(idea, 'team', 'refused', team=team_member.team)
    actualizeaza_nr_de_utilizatori(idea)
    team_name = team_member.team.name
    for member in TeamMember.objects.filter(team=team_member.team).select_related('user'):
        send_notification(member.user, f"Your team has refused the offer for the project: '{idea.nume}'. You can apply to other projects within the category limit.")
    _log_application_action(request, 'application_refused', f"Team '{team_name}' refused offer for project '{idea.nume}' (id={idea.id})", request_data={'idea_id': idea.id, 'idea_name': idea.nume, 'team_id': team_member.team.id, 'team_name': team_name, 'application_id': application.id, 'status': 'withdrawn'})
    return Response({"message": "Offer refused."})


def _can_view_applicants(idea, user):
    """Admin, sub-admin, actual poster (idea.user), or initiator (posted_on_behalf_of) can view applicants."""
    if user_has_permission(user, 'view_any_registrations'):
        return True
    if idea.user == user:
        return True
    if getattr(idea, 'posted_on_behalf_of_id', None) and idea.posted_on_behalf_of_id and idea.posted_on_behalf_of == user:
        return True
    return False


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_application_history(request, idea_id):
    """Get application history (timeline) for a project, grouped by user/team. Same permission as viewing applicants."""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    if not _can_view_applicants(idea, request.user):
        return Response({'error': 'You are not authorized to view application history for this project.'}, status=403)
    history = ApplicationHistory.objects.filter(idea_post=idea).select_related('user', 'team').order_by('created_at')
    # Group by (application_type, account_id) so each applicant has one entry with their events in chronological order
    by_account = {}
    for h in history:
        if h.application_type == 'individual' and h.user:
            key = ('individual', h.user.id)
            account_id = h.user.id
            account_label = f"{h.user.get_full_name() or h.user.username}".strip() or h.user.username
        elif h.application_type == 'team' and h.team:
            key = ('team', h.team.id)
            account_id = h.team.id
            account_label = h.team.name
        else:
            continue
        if key not in by_account:
            by_account[key] = {
                'application_type': h.application_type,
                'account_id': account_id,
                'account_label': account_label,
                'events': [],
            }
        by_account[key]['events'].append({
            'event': h.event,
            'event_display': dict(ApplicationHistory.EVENT_CHOICES).get(h.event, h.event),
            'created_at': h.created_at.isoformat(),
        })
    # Add "member left" events from TeamApplicationLeftMember for each team
    for left in TeamApplicationLeftMember.objects.filter(idea_post=idea).select_related('user', 'team').order_by('left_at'):
        key = ('team', left.team_id)
        if key not in by_account:
            by_account[key] = {
                'application_type': 'team',
                'account_id': left.team_id,
                'account_label': left.team.name,
                'events': [],
            }
        by_account[key]['events'].append({
            'event': 'member_left',
            'event_display': 'Left the team',
            'created_at': left.left_at.isoformat(),
            'user_id': left.user_id,
            'user_label': (left.user.get_full_name() or left.user.username).strip() or left.user.username,
        })
    # Sort events chronologically within each account
    for acc in by_account.values():
        acc['events'].sort(key=lambda e: e['created_at'])
    # Return as list; order by most recent event first (last event in each group)
    result = list(by_account.values())
    result.sort(key=lambda x: x['events'][-1]['created_at'] if x['events'] else '', reverse=True)
    return Response(result)


def _participant_row(user, include_academic, application_type='individual', team_name=None, participant_status='accepted', idea=None):
    """Build a dict of participant fields for Excel. include_academic=True for UVT collective (full data).
    When idea is provided (UVT project), academic columns use the context that matches the project's category."""
    profile = getattr(user, 'profile', None)
    row = {
        'Status': participant_status,
        'First name': user.first_name or '',
        'Last name': user.last_name or '',
        'Email': user.email or '',
        'Phone': profile.phone if profile else '',
        'Institution/Company': profile.university if profile else '',
        'Position': profile.position if profile else '',
        'Application type': application_type,
        'Team name': team_name or '',
    }
    if include_academic and profile:
        if idea:
            ctx = _get_matching_context_for_idea(user, idea)
            row['Faculty'] = ctx.get('Faculty', '')
            row['Study type'] = ctx.get('Study type', '')
            row['Study program'] = ctx.get('Study program', '')
            row['Specialization'] = ctx.get('Specialization', '')
            row['Study year'] = ctx.get('Study year', '')
        else:
            row['Faculty'] = profile.faculty or ''
            row['Study type'] = profile.study_type or ''
            row['Study program'] = profile.study_program or ''
            row['Specialization'] = profile.specialization or ''
            row['Study year'] = profile.study_year or ''
    return row


def _get_all_participants_for_idea(idea, include_academic):
    """Return list of participant row dicts for all individual + team applicants (accepted, rejected, pending, withdrawn) with Status. Includes members who left the team as 'Left team'."""
    rows = []
    for app in IdeaApplication.objects.filter(idea_post=idea).select_related('user', 'user__profile'):
        rows.append(_participant_row(app.user, include_academic, 'individual', None, app.status, idea=idea))
    team_apps = list(TeamApplication.objects.filter(idea_post=idea).select_related('team'))
    team_ids = [app.team_id for app in team_apps]
    members_by_team_id = defaultdict(list)
    left_by_team_id = defaultdict(list)
    if team_ids:
        members = TeamMember.objects.filter(team_id__in=team_ids).select_related('user', 'user__profile')
        for member in members:
            members_by_team_id[member.team_id].append(member)

        left_members = TeamApplicationLeftMember.objects.filter(
            idea_post=idea,
            team_id__in=team_ids,
        ).select_related('user', 'user__profile')
        for left in left_members:
            left_by_team_id[left.team_id].append(left)

    for team_app in team_apps:
        for member in members_by_team_id.get(team_app.team_id, []):
            rows.append(_participant_row(member.user, include_academic, 'team', team_app.team.name, team_app.status, idea=idea))
        for left in left_by_team_id.get(team_app.team_id, []):
            rows.append(_participant_row(left.user, include_academic, 'team', team_app.team.name, 'Left team', idea=idea))
    return rows


def _get_filtered_participants_for_idea(idea, include_academic, application_types=None, statuses=None):
    """Same as _get_all_participants_for_idea but filter by application_types (['individual','team'] or None=both) and statuses (list or None=all)."""
    rows = []
    if application_types is None:
        application_types = ['individual', 'team']
    if statuses is not None:
        statuses = set(s.strip().lower() for s in statuses if s)
    if 'individual' in application_types:
        qs = IdeaApplication.objects.filter(idea_post=idea).select_related('user', 'user__profile')
        if statuses:
            qs = qs.filter(status__in=statuses)
        for app in qs:
            rows.append(_participant_row(app.user, include_academic, 'individual', None, app.status, idea=idea))
    if 'team' in application_types:
        qs = TeamApplication.objects.filter(idea_post=idea).select_related('team')
        if statuses:
            qs = qs.filter(status__in=statuses)
        team_apps = list(qs)
        team_ids = [app.team_id for app in team_apps]
        members_by_team_id = defaultdict(list)
        left_by_team_id = defaultdict(list)
        if team_ids:
            members = TeamMember.objects.filter(team_id__in=team_ids).select_related('user', 'user__profile')
            for member in members:
                members_by_team_id[member.team_id].append(member)

            left_members = TeamApplicationLeftMember.objects.filter(
                idea_post=idea,
                team_id__in=team_ids,
            ).select_related('user', 'user__profile')
            for left in left_members:
                left_by_team_id[left.team_id].append(left)

        for team_app in team_apps:
            for member in members_by_team_id.get(team_app.team_id, []):
                rows.append(_participant_row(member.user, include_academic, 'team', team_app.team.name, team_app.status, idea=idea))
            for left in left_by_team_id.get(team_app.team_id, []):
                rows.append(_participant_row(left.user, include_academic, 'team', team_app.team.name, 'Left team', idea=idea))
    return rows


def _get_accepted_participants_for_idea(idea, include_academic):
    """Return list of participant row dicts for accepted + confirmed individual + team members (includes Status). Includes members who left the team as 'Left team'."""
    rows = []
    for app in IdeaApplication.objects.filter(idea_post=idea, status__in=['accepted', 'confirmed']).select_related('user', 'user__profile'):
        rows.append(_participant_row(app.user, include_academic, 'individual', None, app.status, idea=idea))
    team_apps = list(
        TeamApplication.objects.filter(idea_post=idea, status__in=['accepted', 'confirmed']).select_related('team')
    )
    team_ids = [app.team_id for app in team_apps]
    members_by_team_id = defaultdict(list)
    left_by_team_id = defaultdict(list)
    if team_ids:
        members = TeamMember.objects.filter(team_id__in=team_ids).select_related('user', 'user__profile')
        for member in members:
            members_by_team_id[member.team_id].append(member)

        left_members = TeamApplicationLeftMember.objects.filter(
            idea_post=idea,
            team_id__in=team_ids,
        ).select_related('user', 'user__profile')
        for left in left_members:
            left_by_team_id[left.team_id].append(left)

    for team_app in team_apps:
        for member in members_by_team_id.get(team_app.team_id, []):
            rows.append(_participant_row(member.user, include_academic, 'team', team_app.team.name, team_app.status, idea=idea))
        for left in left_by_team_id.get(team_app.team_id, []):
            rows.append(_participant_row(left.user, include_academic, 'team', team_app.team.name, 'Left team', idea=idea))
    return rows


_VALID_EXPORT_STATUSES = {'pending', 'accepted', 'confirmed', 'rejected', 'withdrawn'}
_VALID_APPLICATION_TYPES = {'individual', 'team', 'all'}


def _can_manage_call_projects(user, call):
    if user_has_permission(user, 'moderate_posts'):
        return True
    return bool(call and getattr(call, 'owner_id', None) == getattr(user, 'id', None))


def _can_moderate_call_project(user, idea):
    category = getattr(idea, 'uvt_category', None)
    return _can_manage_call_projects(user, category)


def _can_edit_registration_project(user, idea):
    if user_has_permission(user, 'edit_any_post'):
        return True
    user_id = getattr(user, 'id', None)
    if user_id is None:
        return False
    if getattr(idea, 'user_id', None) == user_id:
        return True
    return getattr(idea, 'posted_on_behalf_of_id', None) == user_id


def _registration_project_status_label(idea):
    if getattr(idea, 'enable_disable', False) and not getattr(idea, 'isPending', False):
        return 'published'
    if getattr(idea, 'revision_requested', False):
        return 'revision_requested'
    if getattr(idea, 'isPending', False):
        return 'pending'
    return 'rejected'


def _serialize_registration_call_projects(request, projects):
    projects = list(projects)
    serialized = PostSerializer(projects, many=True, context={'request': request}).data
    projects_by_id = {idea.id: idea for idea in projects}
    for item in serialized:
        idea = projects_by_id.get(item['id'])
        if idea is None:
            continue
        item['status_label'] = _registration_project_status_label(idea)
        item['can_moderate_post'] = _can_moderate_call_project(request.user, idea)
        item['can_edit_post'] = _can_edit_registration_project(request.user, idea)
    return serialized


def _owned_calls_snapshot(request, target_user=None):
    owner = target_user or request.user
    calls = list(
        Call.objects.filter(owner=owner)
        .select_related('owner')
        .order_by('order', 'name')
    )
    if not calls:
        return []

    call_projects = list(
        IdeaPost.objects.filter(uvt_category__in=calls)
        .select_related('uvt_category', 'user', 'posted_on_behalf_of', 'industrie')
        .order_by('-created_at', '-id')
    )
    projects_by_call_id = {}
    for project in call_projects:
        projects_by_call_id.setdefault(project.uvt_category_id, []).append(project)

    serialized_calls = CallSerializer(calls, many=True, context={'request': request}).data
    calls_by_id = {call.id: call for call in calls}
    snapshot = []
    for item in serialized_calls:
        call = calls_by_id.get(item['id'])
        projects = projects_by_call_id.get(item['id'], [])
        pending_count = sum(1 for project in projects if project.isPending)
        published_count = sum(1 for project in projects if project.enable_disable and not project.isPending)
        rejected_count = sum(1 for project in projects if not project.enable_disable and not project.isPending)
        snapshot.append({
            **item,
            'project_count': len(projects),
            'pending_project_count': pending_count,
            'published_project_count': published_count,
            'rejected_project_count': rejected_count,
            'can_moderate_projects': _can_manage_call_projects(request.user, call),
            'projects': _serialize_registration_call_projects(request, projects),
        })
    return snapshot


def _initiator_managed_posts(request, target_user=None):
    """Queryset of challenges the user can manage (published + pending/revision/rejected).
    Initiator: own + posted_on_behalf_of; admin/sub_admin: same.
    If target_user is provided (admin view_as), returns that user's challenges instead."""
    user = target_user or request.user
    return IdeaPost.objects.filter(
        Q(user=user) | Q(posted_on_behalf_of=user)
    ).select_related('uvt_category').order_by('id')


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def initiator_registrations(request):
    """
    For initiator (and admin/sub_admin): list managed challenges with registration stats and a flat list of all
    registrations for filtering/sorting. Includes projects the user owns or is posted_on_behalf_of,
    regardless of moderation status (published/pending/revision/rejected).
    Also returns calls owned by that user together with every challenge created under each call.
    Admin/sub_admin may pass ?view_as=<user_id> to see another coordinator's view.
    """
    if not getattr(request.user, 'profile', None):
        return Response({'error': 'Profile required.'}, status=403)
    if not user_has_any_permission(request.user, {'view_registrations', 'view_any_registrations'}):
        return Response({'error': 'Only initiators and administrators can access registrations.'}, status=403)

    target_user = None
    view_as_id = request.GET.get('view_as')
    if view_as_id and user_has_permission(request.user, 'view_any_registrations'):
        from django.contrib.auth.models import User as AuthUser
        target_user = AuthUser.objects.filter(id=view_as_id).first()

    projects_qs = _initiator_managed_posts(request, target_user=target_user)
    projects_list = list(projects_qs)
    serialized_projects = PostSerializer(projects_list, many=True, context={'request': request}).data
    serialized_projects_by_id = {item['id']: item for item in serialized_projects}
    project_ids = [idea.id for idea in projects_list]

    if not project_ids:
        return Response({
            'projects': [],
            'registrations': [],
            'owned_calls': _owned_calls_snapshot(request, target_user=target_user),
            'total_individual_applications': 0,
            'total_team_applications': 0,
        })

    include_academic_by_project_id = {idea.id: _idea_has_parent_call(idea) for idea in projects_list}

    individual_counts = defaultdict(lambda: defaultdict(int))
    team_counts = defaultdict(lambda: defaultdict(int))
    for row in IdeaApplication.objects.filter(idea_post_id__in=project_ids).values('idea_post_id', 'status').annotate(total=Count('id')):
        individual_counts[row['idea_post_id']][row['status']] = row['total']
    for row in TeamApplication.objects.filter(idea_post_id__in=project_ids).values('idea_post_id', 'status').annotate(total=Count('id')):
        team_counts[row['idea_post_id']][row['status']] = row['total']

    individual_apps = list(
        IdeaApplication.objects.filter(idea_post_id__in=project_ids).select_related('idea_post', 'user', 'user__profile')
    )
    team_apps = list(
        TeamApplication.objects.filter(idea_post_id__in=project_ids).select_related('idea_post', 'team')
    )
    team_ids = [app.team_id for app in team_apps]

    members_by_team_id = defaultdict(list)
    if team_ids:
        for member in TeamMember.objects.filter(team_id__in=team_ids).select_related('user', 'user__profile'):
            members_by_team_id[member.team_id].append(member)

    left_by_project_team = defaultdict(list)
    if team_ids:
        left_members = TeamApplicationLeftMember.objects.filter(
            idea_post_id__in=project_ids,
            team_id__in=team_ids,
        ).select_related('user', 'user__profile')
        for left in left_members:
            left_by_project_team[(left.idea_post_id, left.team_id)].append(left)

    individual_by_project_id = defaultdict(list)
    for app in individual_apps:
        individual_by_project_id[app.idea_post_id].append(app)

    team_by_project_id = defaultdict(list)
    for app in team_apps:
        team_by_project_id[app.idea_post_id].append(app)

    projects = []
    all_registrations = []

    for idea in projects_list:
        ind_pending = individual_counts[idea.id].get('pending', 0)
        ind_accepted = individual_counts[idea.id].get('accepted', 0)
        ind_confirmed = individual_counts[idea.id].get('confirmed', 0)
        ind_rejected = individual_counts[idea.id].get('rejected', 0)
        ind_withdrawn = individual_counts[idea.id].get('withdrawn', 0)
        team_pending = team_counts[idea.id].get('pending', 0)
        team_accepted = team_counts[idea.id].get('accepted', 0)
        team_confirmed = team_counts[idea.id].get('confirmed', 0)
        team_rejected = team_counts[idea.id].get('rejected', 0)
        team_withdrawn = team_counts[idea.id].get('withdrawn', 0)

        project_payload = dict(serialized_projects_by_id.get(idea.id, {}))
        project_payload.update({
            'name': idea.nume or '',
            'status_label': _registration_project_status_label(idea),
            'enable_disable': bool(getattr(idea, 'enable_disable', False)),
            'isPending': bool(getattr(idea, 'isPending', False)),
            'revision_requested': bool(getattr(idea, 'revision_requested', False)),
            'can_moderate_post': _can_moderate_call_project(request.user, idea),
            'can_edit_post': _can_edit_registration_project(request.user, idea),
            'confirmed_people': idea.nr_de_utilizatori or 0,
            'max_people': idea.nr_max_de_utilizatori or 0,
            'individual_pending': ind_pending,
            'individual_accepted': ind_accepted,
            'individual_confirmed': ind_confirmed,
            'individual_rejected': ind_rejected,
            'individual_withdrawn': ind_withdrawn,
            'team_pending': team_pending,
            'team_accepted': team_accepted,
            'team_confirmed': team_confirmed,
            'team_rejected': team_rejected,
            'team_withdrawn': team_withdrawn,
            'total_pending': ind_pending + team_pending,
            'total_accepted': ind_accepted + team_accepted,
            'total_confirmed': ind_confirmed + team_confirmed,
            'total_rejected': ind_rejected + team_rejected,
            'total_withdrawn': ind_withdrawn + team_withdrawn,
        })
        projects.append(project_payload)

        include_academic = include_academic_by_project_id.get(idea.id, False)
        for app in individual_by_project_id.get(idea.id, []):
            row = _participant_row(app.user, include_academic, 'individual', None, app.status, idea=idea)
            row['project_id'] = idea.id
            row['project_name'] = idea.nume or ''
            row['user_id'] = app.user_id
            row['team_id'] = None
            all_registrations.append(row)
        for team_app in team_by_project_id.get(idea.id, []):
            for member in members_by_team_id.get(team_app.team_id, []):
                row = _participant_row(member.user, include_academic, 'team', team_app.team.name, team_app.status, idea=idea)
                row['project_id'] = idea.id
                row['project_name'] = idea.nume or ''
                row['user_id'] = member.user_id
                row['team_id'] = team_app.team_id
                all_registrations.append(row)
            for left in left_by_project_team.get((idea.id, team_app.team_id), []):
                row = _participant_row(left.user, include_academic, 'team', team_app.team.name, 'Left team', idea=idea)
                row['project_id'] = idea.id
                row['project_name'] = idea.nume or ''
                row['user_id'] = left.user_id
                row['team_id'] = left.team_id
                all_registrations.append(row)

    total_individual_applications = len(individual_apps)
    total_team_applications = len(team_apps)

    return Response({
        'projects': projects,
        'registrations': all_registrations,
        'owned_calls': _owned_calls_snapshot(request, target_user=target_user),
        'total_individual_applications': total_individual_applications,
        'total_team_applications': total_team_applications,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_initiators(request):
    """Admin/sub_admin only: list initiators and call owners for the registrations 'View as' dropdown."""
    if not user_has_permission(request.user, 'view_any_registrations'):
        return Response({'error': 'Only administrators can list initiators.'}, status=403)
    profiles = UserProfile.objects.filter(role__in=['initiator', 'call_owner']).select_related('user')
    result = []
    for p in profiles:
        u = p.user
        name = u.get_full_name().strip() or u.username or u.email or 'Unknown'
        result.append({'id': u.id, 'name': name, 'email': u.email or '', 'role': p.role})
    result.sort(key=lambda x: x['name'].lower())
    return Response({'initiators': result})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def initiator_registrations_export(request):
    """
    Download Excel of all registrations across initiator's published projects.
    Query params: application_type=individual|team|all, status=comma-separated (pending,accepted,confirmed,rejected,withdrawn).
    Admin/sub_admin may pass ?view_as=<user_id> to export another initiator's data.
    """
    if not getattr(request.user, 'profile', None):
        return Response({'error': 'Profile required.'}, status=403)
    if not user_has_any_permission(request.user, {'export_registrations', 'export_any_registrations'}):
        return Response({'error': 'Only initiators and administrators can export registrations.'}, status=403)

    target_user = None
    view_as_id = request.GET.get('view_as')
    if view_as_id and user_has_permission(request.user, 'export_any_registrations'):
        from django.contrib.auth.models import User as AuthUser
        target_user = AuthUser.objects.filter(id=view_as_id).first()

    projects_qs = _initiator_managed_posts(request, target_user=target_user)
    application_type = (request.GET.get('application_type') or 'all').strip().lower()
    if application_type not in _VALID_APPLICATION_TYPES:
        application_type = 'all'
    application_types = None if application_type == 'all' else [application_type]
    status_param = (request.GET.get('status') or request.GET.get('statuses') or '').strip()
    statuses = None
    if status_param:
        statuses = [s.strip().lower() for s in status_param.split(',') if s.strip()]
        statuses = [s for s in statuses if s in _VALID_EXPORT_STATUSES]
        if not statuses:
            statuses = None

    all_rows = []
    for idea in projects_qs:
        include_academic = _idea_has_parent_call(idea)
        rows = _get_filtered_participants_for_idea(idea, include_academic, application_types=application_types, statuses=statuses)
        project_name = idea.nume or ''
        for row_data in rows:
            all_rows.append({'Project': project_name, **row_data})

    try:
        from openpyxl import Workbook
    except ImportError:
        return Response({'error': 'Excel export not available (openpyxl missing).'}, status=500)

    wb = Workbook()
    ws = wb.active
    ws.title = 'Registrations'[:31]
    if all_rows:
        headers = list(all_rows[0].keys())
        for col, h in enumerate(headers, 1):
            ws.cell(row=1, column=col, value=h)
        for row_idx, row_data in enumerate(all_rows, 2):
            for col_idx, h in enumerate(headers, 1):
                ws.cell(row=row_idx, column=col_idx, value=row_data.get(h, ''))
    else:
        ws.cell(row=1, column=1, value='Project')
        ws.cell(row=1, column=2, value='Status')
        ws.cell(row=2, column=1, value='(No registrations)')

    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    response = HttpResponse(buffer.getvalue(), content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    response['Content-Disposition'] = 'attachment; filename="registrations_all_projects.xlsx"'
    return response


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def accepted_participants_export(request, idea_id):
    """Download Excel of participants. Query params: application_type=individual|team|all, status=comma-separated (pending,accepted,confirmed,rejected,withdrawn)."""
    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    if not _can_view_applicants(idea, request.user):
        return Response({'error': 'You are not authorized to export participants for this project.'}, status=403)
    include_academic = _idea_has_parent_call(idea)

    application_type = (request.GET.get('application_type') or 'all').strip().lower()
    if application_type not in _VALID_APPLICATION_TYPES:
        application_type = 'all'
    application_types = None if application_type == 'all' else [application_type]

    status_param = (request.GET.get('status') or request.GET.get('statuses') or '').strip()
    statuses = None
    if status_param:
        statuses = [s.strip().lower() for s in status_param.split(',') if s.strip()]
        statuses = [s for s in statuses if s in _VALID_EXPORT_STATUSES]
        if not statuses:
            statuses = None

    rows = _get_filtered_participants_for_idea(idea, include_academic, application_types=application_types, statuses=statuses)

    try:
        from openpyxl import Workbook
    except ImportError:
        return Response({'error': 'Excel export not available (openpyxl missing).'}, status=500)

    wb = Workbook()
    ws = wb.active
    ws.title = 'Participants'[:31]
    headers = ['Status', 'First name', 'Last name', 'Email', 'Phone', 'Institution/Company', 'Position', 'Application type', 'Team name']
    if include_academic:
        headers.extend(['Faculty', 'Study type', 'Study program', 'Specialization', 'Study year'])
    for col, h in enumerate(headers, 1):
        ws.cell(row=1, column=col, value=h)
    for row_idx, row_data in enumerate(rows, 2):
        for col_idx, h in enumerate(headers, 1):
            ws.cell(row=row_idx, column=col_idx, value=row_data.get(h, ''))
    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    response = HttpResponse(buffer.getvalue(), content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    safe_name = (idea.nume or 'project').replace('/', '-')[:50]
    response['Content-Disposition'] = f'attachment; filename="participants_{safe_name}.xlsx"'
    return response


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def collective_projects_export(request):
    """Admin and sub-admin: download Excel of all UVT collective projects' accepted participants. First sheet 'ALL' with all data, then one sheet per project."""
    if not user_has_permission(request.user, 'export_collective_projects'):
        return Response({'error': 'Only administrators can export all collective projects.'}, status=403)

    collective = IdeaPost.objects.filter(uvt_category__isnull=False).select_related('uvt_category').order_by('id')
    if not collective.exists():
        return Response({'error': 'No collective projects found.'}, status=400)

    try:
        from openpyxl import Workbook
    except ImportError:
        return Response({'error': 'Excel export not available (openpyxl missing).'}, status=500)

    # Build combined list for "ALL" sheet: each row has Project + participant fields (all statuses, with Status column)
    all_rows = []
    for idea in collective:
        rows = _get_all_participants_for_idea(idea, include_academic=True)
        project_name = idea.nume or ''
        for row_data in rows:
            all_rows.append({'Project': project_name, **row_data})

    wb = Workbook()
    ws_all = wb.active
    ws_all.title = 'ALL'
    if all_rows:
        headers = list(all_rows[0].keys())
        for col, h in enumerate(headers, 1):
            ws_all.cell(row=1, column=col, value=h)
        for row_idx, row_data in enumerate(all_rows, 2):
            for col_idx, h in enumerate(headers, 1):
                ws_all.cell(row=row_idx, column=col_idx, value=row_data.get(h, ''))
    else:
        ws_all.cell(row=1, column=1, value='Project')
        ws_all.cell(row=1, column=2, value='Status')
        ws_all.cell(row=2, column=1, value='(No participants in any collective project)')

    for idea in collective:
        rows = _get_all_participants_for_idea(idea, include_academic=True)
        sheet_name = (idea.nume or f'Project_{idea.id}')[:31].replace('/', '-').replace('\\', '-')
        ws = wb.create_sheet(title=sheet_name)
        if rows:
            headers = list(rows[0].keys())
            for col, h in enumerate(['Project'] + headers, 1):
                ws.cell(row=1, column=col, value=h)
            for row_idx, row_data in enumerate(rows, 2):
                ws.cell(row=row_idx, column=1, value=idea.nume or '')
                for col_idx, h in enumerate(headers, 2):
                    ws.cell(row=row_idx, column=col_idx, value=row_data.get(h, ''))
        else:
            ws.cell(row=1, column=1, value='Project')
            ws.cell(row=1, column=2, value='Status')
            ws.cell(row=2, column=1, value=idea.nume or '')
            ws.cell(row=2, column=2, value='(No participants)')

    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    response = HttpResponse(buffer.getvalue(), content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    response['Content-Disposition'] = 'attachment; filename="collective_projects_participants.xlsx"'
    return response


def _can_manage_forms(user):
    return user_has_any_permission(user, {'manage_calls', 'create_calls'})


def _can_view_form_results_for_call(user, call):
    if user_has_permission(user, 'manage_calls'):
        return True
    return bool(call and getattr(call, 'owner_id', None) == getattr(user, 'id', None))


def _normalize_template_schema(raw_schema):
    if isinstance(raw_schema, str):
        try:
            raw_schema = json.loads(raw_schema)
        except (TypeError, ValueError):
            return None
    if not isinstance(raw_schema, list):
        return None

    out = []
    seen = set()
    for idx, item in enumerate(raw_schema):
        if not isinstance(item, dict):
            continue
        qid = str(item.get('id') or f'q_{idx + 1}').strip()
        label = str(item.get('label') or '').strip()
        qtype = str(item.get('type') or 'text').strip().lower()
        required = bool(item.get('required', False))
        options = item.get('options') if isinstance(item.get('options'), list) else []
        options = [str(opt).strip() for opt in options if str(opt).strip()]
        if not label or qid in seen:
            continue
        seen.add(qid)
        if qtype not in {'text', 'textarea', 'single_choice', 'multiple_choice', 'number', 'rating', 'boolean'}:
            qtype = 'text'
        out.append({
            'id': qid,
            'label': label,
            'type': qtype,
            'required': required,
            'options': options,
        })
    return out


def _serialize_form_template(template):
    return {
        'id': template.id,
        'title': template.title,
        'description': template.description,
        'schema': template.schema,
        'created_at': template.created_at,
        'updated_at': template.updated_at,
    }


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def form_templates(request):
    if not _can_manage_forms(request.user):
        return Response({'error': 'You do not have permission to manage form templates.'}, status=403)

    if request.method == 'GET':
        templates = FormTemplate.objects.all().order_by('title', '-updated_at')
        return Response([_serialize_form_template(template) for template in templates])

    title = (request.data.get('title') or '').strip()
    description = (request.data.get('description') or '').strip()
    schema = _normalize_template_schema(request.data.get('schema'))

    if not title:
        return Response({'error': 'Template title is required.'}, status=400)
    if schema is None:
        return Response({'error': 'Template schema must be a list of questions.'}, status=400)
    if not schema:
        return Response({'error': 'Template schema must contain at least one valid question.'}, status=400)

    template = FormTemplate.objects.create(
        title=title,
        description=description,
        schema=schema,
        created_by=request.user,
        updated_by=request.user,
    )
    return Response(_serialize_form_template(template), status=201)


@api_view(['PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def form_template_detail(request, template_id):
    if not _can_manage_forms(request.user):
        return Response({'error': 'You do not have permission to manage form templates.'}, status=403)

    template = get_object_or_404(FormTemplate, id=template_id)
    if request.method == 'DELETE':
        template.delete()
        return Response(status=204)

    if 'title' in request.data:
        title = str(request.data.get('title') or '').strip()
        if not title:
            return Response({'error': 'Template title is required.'}, status=400)
        template.title = title
    if 'description' in request.data:
        template.description = str(request.data.get('description') or '').strip()
    if 'schema' in request.data:
        schema = _normalize_template_schema(request.data.get('schema'))
        if schema is None:
            return Response({'error': 'Template schema must be a list of questions.'}, status=400)
        if not schema:
            return Response({'error': 'Template schema must contain at least one valid question.'}, status=400)
        template.schema = schema

    template.updated_by = request.user
    template.save()
    return Response(_serialize_form_template(template))


def _call_form_summary(call):
    dispatches = CallFormDispatch.objects.filter(call=call)
    total_sent = dispatches.exclude(sent_at__isnull=True).count()
    total_submitted = dispatches.exclude(submitted_at__isnull=True).count()
    return {
        'call_id': call.id,
        'call_name': call.name,
        'call_slug': call.slug,
        'template_id': call.call_form_template_id,
        'template_title': call.call_form_template.title if call.call_form_template else None,
        'release_at': call.call_form_release_at,
        'dispatched_at': call.call_form_dispatched_at,
        'sent_count': total_sent,
        'submitted_count': total_submitted,
    }


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def call_forms_overview(request):
    if not user_has_any_permission(request.user, {'view_admin_calls', 'create_calls', 'manage_calls'}):
        return Response({'error': 'You do not have permission to view call forms.'}, status=403)

    calls = Call.objects.filter(call_form_template__isnull=False).select_related('call_form_template', 'owner').order_by('order', 'name')
    if not user_has_permission(request.user, 'manage_calls'):
        calls = calls.filter(owner=request.user)
    return Response([_call_form_summary(call) for call in calls])


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def call_form_results(request, call_id):
    call = get_object_or_404(Call.objects.select_related('call_form_template'), id=call_id)
    if not _can_view_form_results_for_call(request.user, call):
        return Response({'error': 'You do not have permission to view these form results.'}, status=403)
    if not call.call_form_template:
        return Response({'error': 'No form template configured for this call.'}, status=400)

    dispatches = CallFormDispatch.objects.filter(call=call).select_related('recipient').order_by('-submitted_at', '-sent_at')
    rows = []
    for dispatch in dispatches:
        rows.append({
            'dispatch_id': dispatch.id,
            'recipient_id': dispatch.recipient_id,
            'recipient_username': dispatch.recipient.username,
            'recipient_email': dispatch.recipient.email,
            'recipient_role': dispatch.recipient_role,
            'sent_at': dispatch.sent_at,
            'submitted_at': dispatch.submitted_at,
            'answers': dispatch.answers or {},
        })

    return Response({
        'call': _call_form_summary(call),
        'template': _serialize_form_template(call.call_form_template),
        'results': rows,
    })


def _build_form_results_ecsv(call, template, dispatches):
    questions = template.schema if isinstance(template.schema, list) else []
    question_ids = [str(q.get('id')) for q in questions if isinstance(q, dict) and q.get('id')]
    question_labels = {str(q.get('id')): str(q.get('label') or q.get('id')) for q in questions if isinstance(q, dict) and q.get('id')}

    response = HttpResponse(content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = f'attachment; filename="call_{call.id}_form_results.ecsv"'
    writer = csv.writer(response)
    writer.writerow(['recipient_username', 'recipient_email', 'recipient_role', 'sent_at', 'submitted_at'] + [question_labels[qid] for qid in question_ids])

    for dispatch in dispatches:
        answers = dispatch.answers or {}
        row = [
            dispatch.recipient.username,
            dispatch.recipient.email,
            dispatch.recipient_role,
            dispatch.sent_at.isoformat() if dispatch.sent_at else '',
            dispatch.submitted_at.isoformat() if dispatch.submitted_at else '',
        ]
        for qid in question_ids:
            value = answers.get(qid, '')
            if isinstance(value, list):
                value = '|'.join(str(v) for v in value)
            elif isinstance(value, dict):
                value = json.dumps(value, ensure_ascii=False)
            row.append(value)
        writer.writerow(row)
    return response


def _build_form_results_stats(call, template, dispatches):
    questions = template.schema if isinstance(template.schema, list) else []
    counters = {}
    numeric = {}
    for question in questions:
        if not isinstance(question, dict):
            continue
        qid = str(question.get('id') or '').strip()
        if not qid:
            continue
        counters[qid] = {}
        numeric[qid] = []

    for dispatch in dispatches:
        answers = dispatch.answers or {}
        for qid in counters.keys():
            if qid not in answers:
                continue
            value = answers.get(qid)
            if isinstance(value, list):
                for item in value:
                    key = str(item)
                    counters[qid][key] = counters[qid].get(key, 0) + 1
            elif isinstance(value, bool):
                key = 'Yes' if value else 'No'
                counters[qid][key] = counters[qid].get(key, 0) + 1
            else:
                key = str(value)
                counters[qid][key] = counters[qid].get(key, 0) + 1
            try:
                numeric[qid].append(float(value))
            except (TypeError, ValueError):
                pass

    response = HttpResponse(content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = f'attachment; filename="call_{call.id}_form_stats.csv"'
    writer = csv.writer(response)
    writer.writerow(['question_id', 'question_label', 'metric', 'value'])

    for question in questions:
        if not isinstance(question, dict):
            continue
        qid = str(question.get('id') or '').strip()
        if not qid:
            continue
        qlabel = str(question.get('label') or qid)
        options_counts = counters.get(qid, {})
        for key, count in sorted(options_counts.items(), key=lambda item: (-item[1], item[0])):
            writer.writerow([qid, qlabel, f'count:{key}', count])
        values = numeric.get(qid, [])
        if values:
            avg = sum(values) / len(values)
            writer.writerow([qid, qlabel, 'numeric_avg', f'{avg:.4f}'])
            writer.writerow([qid, qlabel, 'numeric_count', len(values)])

    return response


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def call_form_results_ecsv(request, call_id):
    call = get_object_or_404(Call.objects.select_related('call_form_template'), id=call_id)
    if not _can_view_form_results_for_call(request.user, call):
        return Response({'error': 'You do not have permission to export these results.'}, status=403)
    if not call.call_form_template:
        return Response({'error': 'No form template configured for this call.'}, status=400)
    dispatches = CallFormDispatch.objects.filter(call=call, submitted_at__isnull=False).select_related('recipient').order_by('-submitted_at')
    return _build_form_results_ecsv(call, call.call_form_template, dispatches)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def call_form_results_stats(request, call_id):
    call = get_object_or_404(Call.objects.select_related('call_form_template'), id=call_id)
    if not _can_view_form_results_for_call(request.user, call):
        return Response({'error': 'You do not have permission to export these results.'}, status=403)
    if not call.call_form_template:
        return Response({'error': 'No form template configured for this call.'}, status=400)
    dispatches = CallFormDispatch.objects.filter(call=call, submitted_at__isnull=False).select_related('recipient').order_by('-submitted_at')
    return _build_form_results_stats(call, call.call_form_template, dispatches)


@api_view(['GET', 'POST'])
def form_access_by_token(request, token):
    dispatch = get_object_or_404(
        CallFormDispatch.objects.select_related('call', 'template', 'recipient'),
        token=token,
    )
    if dispatch.template is None:
        return Response({'error': 'This form invitation is no longer valid.'}, status=410)

    if request.method == 'GET':
        return Response({
            'call': {
                'id': dispatch.call_id,
                'name': dispatch.call.name,
            },
            'recipient': {
                'username': dispatch.recipient.username,
                'email': dispatch.recipient.email,
                'role': dispatch.recipient_role,
            },
            'template': _serialize_form_template(dispatch.template),
            'sent_at': dispatch.sent_at,
            'submitted_at': dispatch.submitted_at,
            'already_submitted': bool(dispatch.submitted_at),
            'answers': dispatch.answers or {},
        })

    if dispatch.submitted_at:
        return Response({'error': 'This form was already submitted.'}, status=400)

    answers = request.data.get('answers')
    if isinstance(answers, str):
        try:
            answers = json.loads(answers)
        except (TypeError, ValueError):
            answers = None
    if not isinstance(answers, dict):
        return Response({'error': 'Answers must be an object keyed by question id.'}, status=400)

    required_missing = []
    schema = dispatch.template.schema if isinstance(dispatch.template.schema, list) else []
    for question in schema:
        if not isinstance(question, dict):
            continue
        qid = str(question.get('id') or '').strip()
        if not qid:
            continue
        if question.get('required') and (qid not in answers or answers.get(qid) in (None, '', [])):
            required_missing.append(qid)
    if required_missing:
        return Response({'error': 'Missing required answers.', 'missing_question_ids': required_missing}, status=400)

    dispatch.answers = answers
    dispatch.submitted_at = timezone.now()
    dispatch.save(update_fields=['answers', 'submitted_at', 'updated_at'])
    return Response({'message': 'Form submitted successfully.'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def call_form_resend(request, call_id):
    """Call owner resends the form invitation to one or more recipients.

    Body: { "dispatch_ids": [1, 2, ...] }
    The call-owner may only target dispatches belonging to their own call.
    """
    call = get_object_or_404(Call.objects.select_related('call_form_template'), id=call_id)
    if not _can_view_form_results_for_call(request.user, call):
        return Response({'error': 'You do not have permission to resend forms for this call.'}, status=403)
    if not call.call_form_template:
        return Response({'error': 'No form template configured for this call.'}, status=400)

    dispatch_ids = request.data.get('dispatch_ids')
    if not isinstance(dispatch_ids, list) or not dispatch_ids:
        return Response({'error': 'dispatch_ids must be a non-empty list.'}, status=400)

    dispatches = CallFormDispatch.objects.filter(
        id__in=dispatch_ids,
        call=call,
    ).select_related('recipient', 'template')

    if not dispatches.exists():
        return Response({'error': 'No matching dispatches found.'}, status=404)

    frontend_public_url = (os.getenv('FRONTEND_PUBLIC_URL') or 'https://makeithappen.e-uvt.ro').rstrip('/')
    now_dt = timezone.now()
    sent_count = 0

    for dispatch in dispatches:
        user = dispatch.recipient
        if not user or not user.email:
            continue

        dispatch.sent_at = now_dt
        dispatch.save(update_fields=['sent_at', 'updated_at'])

        form_url = f"{frontend_public_url}/forms/access/{dispatch.token}"
        message = (
            f"A reminder: you have a feedback form to complete for the call '{call.name}'. "
            f"Please submit your response here: {form_url}"
        )
        Notification.objects.create(user=user, message=message)

        try:
            from authmain.email_template import make_email_html, get_email_display_name, EMAIL_CLOSING
            from django.core.mail import EmailMessage as DjangoEmailMessage
            reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
            extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
            name = get_email_display_name(user)
            body = make_email_html(
                f"Hello {name},\n\n"
                f"This is a reminder to complete the feedback form for the call '{call.name}'.\n"
                f"Open the form here: {form_url}\n\n"
                f"{EMAIL_CLOSING}",
                footer_text=f"Call form reminder - {call.name}",
            )
            email = DjangoEmailMessage(
                subject=f"Reminder: form for call '{call.name}'",
                body=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[user.email],
                headers=extra,
            )
            email.content_subtype = 'html'
            email.send(fail_silently=True)
            sent_count += 1
        except Exception as e:
            print(f"[Forms] Resend error for {user.username}: {e}")

    return Response({'message': f'Resent form to {sent_count} recipient(s).', 'sent_count': sent_count})