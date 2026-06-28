import json
import os
import random
import re
import string
import unicodedata
from datetime import timedelta
from django.conf import settings
from django.contrib.auth.models import User
from django.db.models import Max
from django.shortcuts import render, get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from django.core.mail import EmailMessage
from authmain.email_template import make_email_html, get_email_display_name, EMAIL_CLOSING
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from applications.models import Notification, IdeaApplication, TeamApplication
from authmain.access import user_has_permission
from authmain.models import ActivityLog
from authmain.utils import get_client_ip
from .models import IdeaPost, Industry, TeamMember, Team, Call
from .post_serializers import PostSerializer, IndustrySerializer, TeamSerializer, PublicPostSerializer, CallSerializer


def _can_moderate_post(user, post):
    if user_has_permission(user, 'moderate_posts'):
        return True
    category = getattr(post, 'uvt_category', None)
    return bool(category and getattr(category, 'owner_id', None) == getattr(user, 'id', None))


def _normalize_faculty_for_match(s):
    """Normalize faculty string for comparison: NFC unicode, lowercase, strip. Handles diacritics (e.g. ă vs a)."""
    if not s or not isinstance(s, str):
        return ""
    s = (s or "").strip().lower()
    s = unicodedata.normalize("NFC", s)
    # Collapse common Romanian diacritics so "informatică" matches "informatica" if API returns ASCII
    for old, new in [("\u0103", "a"), ("\u0219", "s"), ("\u021b", "t"), ("\u00ee", "i"), ("\u0163", "t")]:
        s = s.replace(old, new)
    return s


def _uvt_restrictions_list(uvt_restrictions):
    """Return a list of restriction dicts. DB can store one dict (legacy), list of dicts, or sometimes JSON string."""
    if uvt_restrictions is None:
        return []
    if isinstance(uvt_restrictions, str):
        try:
            uvt_restrictions = json.loads(uvt_restrictions)
        except (TypeError, ValueError):
            return []
    if not uvt_restrictions:
        return []
    if isinstance(uvt_restrictions, dict):
        return [uvt_restrictions]
    if isinstance(uvt_restrictions, list):
        return [r for r in uvt_restrictions if isinstance(r, dict)]
    return []


def _post_allowed_faculties(post):
    """Set of normalized faculty strings from post's uvt_restrictions. Empty = no faculty restriction at post level."""
    out = set()
    for r in _uvt_restrictions_list(getattr(post, 'uvt_restrictions', None)):
        f = (r.get('faculty') or '').strip()
        if f:
            out.add(_normalize_faculty_for_match(f))
    return out


def _user_faculties_normalized(profile):
    """Set of normalized faculty names for this user: main faculty + faculties from other_contexts (e.g. second faculty)."""
    out = set()
    if not profile:
        return out
    main = (getattr(profile, 'faculty', None) or '').strip()
    if main:
        out.add(_normalize_faculty_for_match(main))
    for raw in (getattr(profile, 'other_contexts', None) or []):
        if isinstance(raw, str) and raw.strip():
            faculty_name = raw.split("|")[0].strip()
            if faculty_name:
                out.add(_normalize_faculty_for_match(faculty_name))
    return out


def _eligible_call_coordinators():
    return User.objects.filter(profile__role__in=['initiator', 'admin', 'call_owner']).distinct()


def _resolve_call_owner(raw_owner, fallback_user):
    if raw_owner in (None, ''):
        return fallback_user
    try:
        owner_id = int(raw_owner)
    except (TypeError, ValueError):
        return None
    return _eligible_call_coordinators().filter(id=owner_id).first()


def _as_bool(value):
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        return value.strip().lower() in {'1', 'true', 'yes', 'on'}
    return bool(value)


def _as_list(value):
    if isinstance(value, list):
        return value
    if isinstance(value, str):
        try:
            parsed = json.loads(value)
        except (TypeError, ValueError):
            return []
        return parsed if isinstance(parsed, list) else []
    return []


def _normalize_learning_outcome_items(value):
    items = _as_list(value) if not isinstance(value, list) else value
    if isinstance(value, dict):
        items = [value]

    normalized = []
    seen = set()
    for item in items:
        uri = ''
        label = ''
        if isinstance(item, dict):
            uri = str(item.get('uri') or '').strip()
            label = str(item.get('label') or item.get('title') or '').strip()
        elif isinstance(item, str):
            label = item.strip()
        if not uri and not label:
            continue
        key = uri or label.lower()
        if key in seen:
            continue
        seen.add(key)
        normalized.append({'uri': uri or None, 'label': label})
    return normalized


def _resolve_form_template(raw_template_id):
    if raw_template_id in (None, ''):
        return None
    try:
        template_id = int(raw_template_id)
    except (TypeError, ValueError):
        return 'invalid'
    from applications.models import FormTemplate
    return FormTemplate.objects.filter(id=template_id).first()


def _parse_release_datetime(raw_value):
    if raw_value in (None, ''):
        return None
    if hasattr(raw_value, 'tzinfo'):
        dt = raw_value
    else:
        parsed = parse_datetime(str(raw_value))
        if parsed is None:
            return 'invalid'
        dt = parsed
    if timezone.is_naive(dt):
        dt = timezone.make_aware(dt, timezone.get_current_timezone())
    return dt


def _extract_revision_mentions(comment):
    if not isinstance(comment, str):
        return []
    return list(dict.fromkeys(match.group(0) for match in re.finditer(r'@[A-Za-z0-9._-]+', comment)))


def _format_revision_documents(paths):
    out = []
    for path in paths or []:
        if not path:
            continue
        out.append(os.path.basename(str(path)))
    return out


def _build_revision_snapshot(post):
    industry_label = ''
    try:
        industry_label = post.industrie.label or ''
    except Exception:
        industry_label = ''

    return {
        'nume': {'label': 'Project name', 'value': post.nume or ''},
        'industrie': {'label': 'Industry / domain', 'value': industry_label},
        'dates': {
            'label': 'Start and end dates',
            'value': {
                'start': str(post.data_inceput or ''),
                'end': str(post.data_final or ''),
            },
        },
        'nr_max_de_utilizatori': {'label': 'Team size', 'value': post.nr_max_de_utilizatori or 0},
        'descriere': {'label': 'Description', 'value': post.descriere or ''},
        'milestones': {'label': 'Milestones', 'value': post.milestones or []},
        'contact_persons': {'label': 'Contact persons', 'value': post.contact_persons or []},
        'leadership_acknowledged': {'label': 'Leadership acknowledgement', 'value': bool(post.leadership_acknowledged)},
        'initiator_resources': {'label': 'Initiator resources', 'value': post.initiator_resources or []},
        'university_resources': {'label': 'University resources', 'value': post.university_resources or []},
        'application_questions': {'label': 'Application questions', 'value': post.application_questions or []},
        'team_application_questions': {'label': 'Team application questions', 'value': post.team_application_questions or []},
        'uvt_restrictions': {'label': 'UVT restrictions', 'value': post.uvt_restrictions or []},
        'selected_learning_outcomes': {'label': 'Selected learning outcomes', 'value': post.selected_learning_outcomes or []},
        'documents': {'label': 'Documents', 'value': _format_revision_documents(post.documents)},
        'partner_institution': {'label': 'Partner institution', 'value': post.partner_institution or ''},
    }


def _revision_values_equal(before_value, after_value):
    return json.dumps(before_value, sort_keys=True, ensure_ascii=False) == json.dumps(after_value, sort_keys=True, ensure_ascii=False)


def _build_revision_change_list(before_snapshot, after_snapshot):
    changes = []
    for field_key, before_entry in before_snapshot.items():
        after_entry = after_snapshot.get(field_key)
        if not after_entry:
            continue
        if _revision_values_equal(before_entry.get('value'), after_entry.get('value')):
            continue
        changes.append({
            'field': field_key,
            'label': after_entry.get('label') or before_entry.get('label') or field_key,
            'before': before_entry.get('value'),
            'after': after_entry.get('value'),
        })
    return changes


def _user_has_any_academic_info(profile):
    """True if profile has at least one Academic Information detail (faculty, study type, program, specialization, year, or other_contexts)."""
    if not profile:
        return False
    if (getattr(profile, 'faculty', None) or '').strip():
        return True
    if (getattr(profile, 'study_type', None) or '').strip():
        return True
    if (getattr(profile, 'study_program', None) or '').strip():
        return True
    if (getattr(profile, 'specialization', None) or '').strip():
        return True
    if (getattr(profile, 'study_year', None) or '').strip():
        return True
    other = getattr(profile, 'other_contexts', None)
    if isinstance(other, list) and len(other) > 0:
        return True
    return False


def _user_can_access_uvt_projects(user, profile=None):
    """True if user can access UVT Projects section: @e-uvt.ro email, all academic fields completed, OR already has active applications in UVT projects."""
    profile = profile or getattr(user, 'profile', None)
    email = (getattr(user, 'email', None) or '').strip().lower()
    if email.endswith('@e-uvt.ro'):
        return True
    if not profile:
        return False
    for attr in ('faculty', 'study_type', 'study_program', 'specialization', 'study_year'):
        if not (getattr(profile, attr, None) or '').strip():
            break
    else:
        return True
    # Fallback: allow access if user has any active application on a call-linked project
    active = ('pending', 'accepted', 'confirmed')
    if IdeaApplication.objects.filter(user=user, status__in=active, idea_post__uvt_category__isnull=False).exists():
        return True
    user_team_ids = list(TeamMember.objects.filter(user=user).values_list('team_id', flat=True))
    if user_team_ids and TeamApplication.objects.filter(team_id__in=user_team_ids, status__in=active, idea_post__uvt_category__isnull=False).exists():
        return True
    return False


def _user_has_active_application_on_post(user, post_id):
    """True if the user has an active individual or team application (pending/accepted/confirmed) on this post."""
    active = ('pending', 'accepted', 'confirmed')
    if IdeaApplication.objects.filter(user=user, idea_post_id=post_id, status__in=active).exists():
        return True
    user_team_ids = TeamMember.objects.filter(user=user).values_list('team_id', flat=True)
    if user_team_ids and TeamApplication.objects.filter(team_id__in=user_team_ids, idea_post_id=post_id, status__in=active).exists():
        return True
    return False


def _user_category_ids_with_active_applications(user):
    """Set of UVT category IDs where the user has at least one active application (individual or team)."""
    active = ('pending', 'accepted', 'confirmed')
    cat_ids = set(
        IdeaApplication.objects.filter(user=user, status__in=active, idea_post__uvt_category__isnull=False)
        .exclude(idea_post__uvt_category__isnull=True)
        .values_list('idea_post__uvt_category_id', flat=True)
    )
    user_team_ids = list(TeamMember.objects.filter(user=user).values_list('team_id', flat=True))
    if user_team_ids:
        cat_ids |= set(
            TeamApplication.objects.filter(team_id__in=user_team_ids, status__in=active, idea_post__uvt_category__isnull=False)
            .exclude(idea_post__uvt_category__isnull=True)
            .values_list('idea_post__uvt_category_id', flat=True)
        )
    return cat_ids


def user_eligible_for_uvt_post(user, post, profile=None):
    """
    Returns True if the user is allowed to see and apply to this UVT post.
    Same rules as list visibility: allowed_apply_emails, explicit call-wide UVT restrictions,
    or post-level faculty restrictions.
    Also returns True if the user already has an active application on this post.
    Post must have uvt_category loaded (select_related).
    """
    profile = profile or getattr(user, 'profile', None)
    user_faculties = _user_faculties_normalized(profile)
    user_email = (user.email or '').strip().lower()
    # 0) User already has an active application on this post → always visible
    if _user_has_active_application_on_post(user, post.id):
        return True
    # 1) Category allowed_apply_emails
    if post.uvt_category:
        raw_allowed = getattr(post.uvt_category, 'allowed_apply_emails', None)
        cat_emails = list(raw_allowed) if isinstance(raw_allowed, list) else []
        if user_email and any((e or '').strip().lower() == user_email for e in cat_emails if e):
            return True
    # 2) Post uvt_restrictions: when present, faculty must match (main or other_contexts)
    cat_faculty_raw = (getattr(post.uvt_category, 'restriction_faculty', None) or '').strip() if post.uvt_category else ''
    restrictions_list = _uvt_restrictions_list(getattr(post, 'uvt_restrictions', None))
    if restrictions_list:
        has_restriction_with_faculty = False
        for restriction in restrictions_list:
            res_faculty = restriction.get('faculty') or ''
            if not res_faculty:
                continue
            has_restriction_with_faculty = True
            res_faculty_norm = _normalize_faculty_for_match(res_faculty)
            if res_faculty_norm in user_faculties:
                return True
        if has_restriction_with_faculty:
            return False
    # 3) Category restriction_faculty: null/empty = unrestricted; ALL_UVT = UVT-wide; any other value = faculty-specific
    if post.uvt_category:
        cat_faculty = (getattr(post.uvt_category, 'restriction_faculty', None) or '').strip()
        if not cat_faculty:
            return True
        if str(cat_faculty).upper() == 'ALL_UVT':
            return True
        cat_faculty_norm = _normalize_faculty_for_match(cat_faculty)
        if cat_faculty_norm in user_faculties:
            return True
        return False
    return True


def send_notification(user, message, subject="New notification - MakeItHappen"):
    Notification.objects.create(user=user, message=message)
    try:
        reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
        extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
        name = get_email_display_name(user)
        body = make_email_html(f"Hello {name},\n\n{message}\n\n{EMAIL_CLOSING}", footer_text='MakeItHappen notification')
        msg = EmailMessage(
            subject=subject,
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[user.email],
            headers=extra,
        )
        msg.content_subtype = 'html'
        msg.send(fail_silently=False)
    except Exception as e:
        print(f"Error sending email: {e}")

def generate_team_code(length=6):
    return ''.join(random.choices(string.ascii_letters + string.digits, k=length))

def is_admin_or_student(user):
    return user.profile.role in ["admin", "student"]


def _log_post_action(request, action, description, request_data=None, response_data=None, status_code=200):
    request._skip_activity_log = True
    ActivityLog.objects.create(
        user=request.user,
        action=action,
        description=description,
        ip_address=get_client_ip(request),
        user_agent=(request.META.get('HTTP_USER_AGENT') or '')[:255],
        method=request.method,
        path=request.path,
        status_code=status_code,
        request_data=request_data,
        response_data=response_data,
    )

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_post(request):
    profile = request.user.profile
    role = profile.role
    now = timezone.now()
    can_post_on_behalf = user_has_permission(request.user, 'post_on_behalf')
    can_moderate_posts = user_has_permission(request.user, 'moderate_posts')
    can_access_call_owner_portal = user_has_permission(request.user, 'access_call_owner_portal')
    
    # Allow roles with create_posts permission to create posts
    if not user_has_permission(request.user, 'create_posts'):
        return Response({"error": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
    
    
    # Initiators and delegates can create UVT collective projects; they go to pending (admin approval).
    # Admins create UVT collective projects as published immediately.
    # Build plain dict from request.data; multipart often gives list per key (e.g. ["test"]), so unpack single-element lists.
    raw = request.data
    data = {}
    if hasattr(raw, 'items'):
        for k, v in raw.items():
            if k == 'documents':
                continue  # Handled via request.FILES in serializer create()
            if isinstance(v, list):
                data[k] = v[0] if len(v) == 1 else v
            else:
                data[k] = v
    elif isinstance(raw, dict):
        data = {k: v for k, v in raw.items() if k != 'documents'}
    else:
        data = {}

    # Unpack single-element lists (multipart parsers sometimes send each value as a list)
    for k in list(data.keys()):
        if isinstance(data[k], list) and len(data[k]) == 1:
            data[k] = data[k][0]

    # Coerce string numbers from FormData for serializer
    if isinstance(data.get('industrie'), str) and data.get('industrie').isdigit():
        data['industrie'] = int(data['industrie'])
    if isinstance(data.get('nr_max_de_utilizatori'), str) and data.get('nr_max_de_utilizatori').isdigit():
        data['nr_max_de_utilizatori'] = int(data['nr_max_de_utilizatori'])
    if isinstance(data.get('posted_on_behalf_of'), str) and data.get('posted_on_behalf_of').isdigit():
        data['posted_on_behalf_of'] = int(data['posted_on_behalf_of'])

    # Call-owner portal users create call-type posts. Other create-post users create standard idea posts.
    data['post_type'] = 'call' if can_access_call_owner_portal and not can_moderate_posts and not can_post_on_behalf else 'idea'

    posted_on_behalf_of_id = data.get('posted_on_behalf_of')
    requires_post_on_behalf_target = can_post_on_behalf and not can_moderate_posts
    if requires_post_on_behalf_target and not posted_on_behalf_of_id:
        return Response({"error": "You must specify the initiator you are posting on behalf of."}, status=status.HTTP_400_BAD_REQUEST)

    if posted_on_behalf_of_id:
        if not can_post_on_behalf:
            return Response({"error": "You do not have permission to post on behalf of another account."}, status=status.HTTP_403_FORBIDDEN)

        # Verify the target user exists and is an initiator or admin
        try:
            target_user = User.objects.get(id=posted_on_behalf_of_id)
            target_role = target_user.profile.role if hasattr(target_user, 'profile') else None
            if target_role not in ['initiator', 'admin']:
                return Response({"error": "You can only post on behalf of initiators or admins."}, status=status.HTTP_400_BAD_REQUEST)
        except User.DoesNotExist:
            return Response({"error": "The specified user does not exist."}, status=status.HTTP_404_NOT_FOUND)
            
    # Parse JSON fields when sent as strings (FormData sends everything as string)
    for key in ('uvt_restrictions', 'application_questions', 'team_application_questions', 'milestones', 'contact_persons', 'initiator_resources', 'university_resources', 'selected_learning_outcomes'):
        if key in data and isinstance(data.get(key), str):
            try:
                data[key] = json.loads(data[key])
            except (ValueError, TypeError):
                if key == 'uvt_restrictions':
                    data[key] = []
                else:
                    data[key] = []

    # Parse uvt_category: accept id (int) or slug (str); slug "uncategorized" or null => no category
    if 'uvt_category' in data and data['uvt_category'] is not None:
        ucat = data['uvt_category']
        if isinstance(ucat, str) and ucat.strip().lower() in ('', 'uncategorized'):
            data['uvt_category'] = None
        elif isinstance(ucat, str):
            try:
                cat = Call.objects.get(slug=ucat.strip())
                data['uvt_category'] = cat.id
            except Call.DoesNotExist:
                data['uvt_category'] = None
        # int already valid for serializer
    else:
        data['uvt_category'] = None

    data.pop('is_uvt_collective', None)

    serializer = PostSerializer(data=data, context={'request': request})
    if serializer.is_valid():
        # Users with moderation capability publish immediately; others go through approval.
        is_pending = not can_moderate_posts
        post = serializer.save(enable_disable=can_moderate_posts, isPending=is_pending)
        _log_post_action(
            request,
            'call_created' if post.post_type == 'call' else 'post_created',
            (
                f"{request.user.username} created call '{post.nume}' (id={post.id})"
                if post.post_type == 'call'
                else f"{request.user.username} created project '{post.nume}' (id={post.id})"
            ),
            request_data={
                'post_id': post.id,
                'post_name': post.nume,
                'post_type': post.post_type,
                'is_pending': is_pending,
                'is_published': bool(post.enable_disable),
                'uvt_category_id': post.uvt_category_id,
            },
            status_code=201,
        )
        profile.last_post_time = now
        profile.save()
        
        # Determine who should receive the notification
        # If delegate posted on behalf of someone, notify that person instead
        notification_recipient = post.posted_on_behalf_of if post.posted_on_behalf_of else request.user
        
        if post.post_type == 'call':
            mesaj = f"Your call '{post.nume}' has been created successfully and has been submitted for processing! You will be able to see it in your calls list shortly!"
        elif post.uvt_category_id:
            if can_moderate_posts:
                mesaj = f"Your project '{post.nume}' has been created successfully under the call '{post.uvt_category.name}'."
            else:
                mesaj = f"Your project '{post.nume}' has been submitted for processing under the call '{post.uvt_category.name}'."
        else:
            mesaj = f"Your idea '{post.nume}' has been created successfully and has been submitted for processing! You will be able to see it in your projects list shortly!"
        
        # If the post was created on behalf of another user, add that info.
        if can_post_on_behalf and not can_moderate_posts and post.posted_on_behalf_of:
            delegate_name = f"{request.user.first_name} {request.user.last_name}".strip() or request.user.username
            mesaj += f"\n\n(Posted on your behalf by: {delegate_name})"
        
        # Send notification to the represented person (not the delegate)
        send_notification(notification_recipient, mesaj)
        
        return Response({'message': 'Post created successfully!', 'post': PostSerializer(post, context={'request': request}).data}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_posts(request):
    if not user_has_permission(request.user, 'view_all_posts'):
        return Response({"error": "Only admins can access all posts."}, status=status.HTTP_403_FORBIDDEN)
    posts = IdeaPost.objects.all().order_by("id")
    serializer = PostSerializer(posts, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
def get_public_posts(request):
    posts = IdeaPost.objects.filter(enable_disable=True).select_related('uvt_category').order_by("id")

    # Legacy call-type posts are visible only to users with call-access capabilities.
    can_view_call_posts = (
        getattr(request, 'user', None)
        and getattr(request.user, 'is_authenticated', False)
        and (
            user_has_permission(request.user, 'bypass_call_access')
            or user_has_permission(request.user, 'view_admin_calls')
            or user_has_permission(request.user, 'create_calls')
        )
    )
    if not can_view_call_posts:
        posts = posts.exclude(post_type='call')

    serializer = PublicPostSerializer(posts, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_uvt_collective_posts(request):
    """
    Get published projects that belong to a parent call.
    """
    posts = IdeaPost.objects.filter(enable_disable=True, uvt_category__isnull=False).select_related('uvt_category').order_by("-created_at")

    # Optional filter by category slug (query param: category=slug)
    category_slug = request.query_params.get('category', '').strip()
    if category_slug:
        if category_slug.lower() == 'uncategorized':
            posts = posts.filter(uvt_category__isnull=True)
        else:
            posts = posts.filter(uvt_category__slug=category_slug)

    # Optional filter by search term (query param: search=...) – title (nume) contains, case-insensitive
    search_term = request.query_params.get('search', '').strip()
    if search_term:
        posts = posts.filter(nume__icontains=search_term)

    serializer = PublicPostSerializer(posts, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)

def _can_delete_post(user, post):
    """User can delete if they are the actual creator (post.user), the initiator (posted_on_behalf_of), or admin (not sub_admin)."""
    if user_has_permission(user, 'moderate_posts'):
        return True
    if post.user == user:
        return True
    if post.posted_on_behalf_of_id and post.posted_on_behalf_of == user:
        return True
    return False


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_post_delete_code(request, post_id):
    """Send a 6-digit confirmation code to request.user's email for project deletion."""
    post = get_object_or_404(IdeaPost, id=post_id)
    if not _can_delete_post(request.user, post):
        return Response({"error": "You do not have permission to delete this post."}, status=status.HTTP_403_FORBIDDEN)
    code = ''.join([str(random.randint(0, 9)) for _ in range(6)])
    from django.core.cache import cache
    cache_key = f'delete_post_code_{post_id}_{request.user.id}'
    cache.set(cache_key, code, timeout=120)
    try:
        reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
        extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
        name = get_email_display_name(request.user)
        body = make_email_html(
            f"Hello {name},\n\nYou have requested to delete project: {post.nume}\n\nYour confirmation code is: {code}\n\nThis code is valid for 2 minutes.\n\nIf you did not request this action, please ignore this email.\n\n{EMAIL_CLOSING}",
            footer_text='Project deletion confirmation code',
        )
        msg = EmailMessage(
            subject='Project Deletion Confirmation Code',
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[request.user.email],
            headers=extra,
        )
        msg.content_subtype = 'html'
        msg.send(fail_silently=False)
    except Exception as e:
        print(f"Error sending delete code email: {e}")
        return Response({"error": "Failed to send confirmation code. Please try again."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    return Response({"detail": "Confirmation code sent to your email.", "code_expires_in": 120}, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def confirm_delete_post(request, post_id):
    """Confirm project deletion with the code sent by email."""
    post = get_object_or_404(IdeaPost, id=post_id)
    if not _can_delete_post(request.user, post):
        return Response({"error": "You do not have permission to delete this post."}, status=status.HTTP_403_FORBIDDEN)
    provided_code = request.data.get('code')
    if not provided_code:
        return Response({"error": "Confirmation code is required."}, status=status.HTTP_400_BAD_REQUEST)
    from django.core.cache import cache
    cache_key = f'delete_post_code_{post_id}_{request.user.id}'
    stored_code = cache.get(cache_key)
    if not stored_code:
        return Response({"error": "Code has expired or was not found. Please request a new code."}, status=status.HTTP_400_BAD_REQUEST)
    if provided_code != stored_code:
        return Response({"error": "Invalid confirmation code."}, status=status.HTTP_400_BAD_REQUEST)
    post_name = post.nume
    owner_user = post.posted_on_behalf_of or post.user
    # Institution: partner_institution on post or owner's profile university
    institution = (post.partner_institution or '').strip()
    if not institution and owner_user:
        try:
            institution = (owner_user.profile.university or '').strip() if getattr(owner_user, 'profile', None) else ''
        except Exception:
            pass
    # Build snapshot of project and all participants (before delete) for audit log (JSON-serializable)
    def _dt_iso(d):
        return d.isoformat() if d else None
    individual_apps = list(
        IdeaApplication.objects.filter(idea_post=post).values('id', 'user_id', 'status', 'applied_at', 'accepted_at')
    )
    for app in individual_apps:
        app['applied_at'] = _dt_iso(app.get('applied_at'))
        app['accepted_at'] = _dt_iso(app.get('accepted_at'))
        u = User.objects.filter(pk=app['user_id']).values('username', 'email', 'first_name', 'last_name').first()
        if u:
            app['username'] = u.get('username')
            app['email'] = u.get('email')
            app['first_name'] = u.get('first_name')
            app['last_name'] = u.get('last_name')
    team_apps = list(
        TeamApplication.objects.filter(idea_post=post).values('id', 'team_id', 'applied_by_id', 'status', 'applied_at', 'accepted_at')
    )
    for app in team_apps:
        app['applied_at'] = _dt_iso(app.get('applied_at'))
        app['accepted_at'] = _dt_iso(app.get('accepted_at'))
        app['team_name'] = Team.objects.filter(pk=app['team_id']).values_list('name', flat=True).first()
        app['applied_by_username'] = User.objects.filter(pk=app['applied_by_id']).values_list('username', flat=True).first()
        members = list(TeamMember.objects.filter(team_id=app['team_id']).values('user_id', 'is_leader'))
        for m in members:
            u = User.objects.filter(pk=m['user_id']).values('username', 'email', 'first_name', 'last_name').first()
            if u:
                m['username'] = u.get('username')
                m['email'] = u.get('email')
        app['members'] = members
    log_snapshot = {
        'post_id': post.id,
        'post_title': post_name,
        'institution': institution,
        'deleted_by_user_id': request.user.id,
        'deleted_by_username': request.user.username,
        'individual_applications': individual_apps,
        'team_applications': team_apps,
    }
    ActivityLog.objects.create(
        user=request.user,
        action='post_deleted',
        description=f"Project '{post_name}' (id={post.id}) deleted by {request.user.username}. Institution: {institution or 'N/A'}.",
        ip_address=get_client_ip(request),
        user_agent=(request.META.get('HTTP_USER_AGENT') or '')[:255],
        method=request.method,
        path=request.path,
        status_code=200,
        request_data=log_snapshot,
    )
    # Collect all users to notify (accepted/pending/confirmed applicants – individual + team members)
    users_to_notify = set()
    for app in IdeaApplication.objects.filter(idea_post=post).select_related('user'):
        users_to_notify.add(app.user)
    for team_app in TeamApplication.objects.filter(idea_post=post).select_related('team'):
        for m in TeamMember.objects.filter(team=team_app.team).select_related('user'):
            users_to_notify.add(m.user)
    # Don't notify the deleter; optionally skip owner if admin deleted
    users_to_notify.discard(request.user)
    msg = f"The project '{post_name}' has been deleted by the initiator."
    if institution:
        msg += f" It was proposed by: {institution}."
    email_subject = f"Project deleted: {post_name} – MakeItHappen"
    for u in users_to_notify:
        send_notification(u, msg, subject=email_subject)
    for file_path in post.documents or []:
        full_path = os.path.join(settings.MEDIA_ROOT, file_path)
        if os.path.isfile(full_path):
            try:
                os.remove(full_path)
            except Exception as e:
                print(f"⚠️ Could not delete file {full_path}: {e}")
    post.delete()
    cache.delete(cache_key)
    if request.user != owner_user:
        send_notification(owner_user, f"Your project '{post_name}' has been deleted by an administrator.")
    return Response({'message': 'The post and associated documents have been deleted successfully!'}, status=status.HTTP_200_OK)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_post(request, post_id):
    """Legacy; use send_post_delete_code + confirm_delete_post with email verification."""
    return Response({"error": "Use send-delete-code and confirm-delete endpoints with email verification."}, status=status.HTTP_410_GONE)

def _parse_documents_to_remove(request):
    """Parse documents_to_remove from request (JSON string or list)."""
    raw = request.data.get('documents_to_remove') if hasattr(request.data, 'get') else None
    if raw is None:
        return []
    if isinstance(raw, list):
        return [str(p).strip() for p in raw if p]
    if isinstance(raw, str):
        try:
            parsed = json.loads(raw)
            return parsed if isinstance(parsed, list) else []
        except (ValueError, TypeError):
            return []
    return []


def _save_uploaded_document(f) -> str:
    """Save one uploaded file to MEDIA_ROOT/documents/ and return relative path."""
    import uuid as uuid_mod
    name = getattr(f, 'name', '') or 'document.pdf'
    if not name.lower().endswith('.pdf'):
        ext = '.pdf'
    else:
        ext = os.path.splitext(name)[1] or '.pdf'
    fname = f"documents/{uuid_mod.uuid4()}{ext}"
    full_path = os.path.join(settings.MEDIA_ROOT, fname)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, 'wb+') as dest:
        for chunk in f.chunks():
            dest.write(chunk)
    return fname


def _apply_post_update(request, post):
    """Apply edits from the request payload to an existing post via PostSerializer.

    Handles document add/remove and field normalization. Does NOT handle rate limiting,
    permission checks, or notifications. Returns (serializer, None) on success or
    (None, error_response) on failure.
    """
    # Document handling: remove requested files from disk and build new list
    documents_to_remove = _parse_documents_to_remove(request)
    current_docs = list(post.documents or [])
    for path in documents_to_remove:
        path = path.strip()
        if not path:
            continue
        full_path = os.path.join(settings.MEDIA_ROOT, path)
        if os.path.isfile(full_path):
            try:
                os.remove(full_path)
            except Exception as e:
                print(f"⚠️ Could not delete file {full_path}: {e}")
        if path in current_docs:
            current_docs.remove(path)
    new_files = request.FILES.getlist('documents') if request.FILES else []
    for f in new_files:
        fname = getattr(f, 'name', '') or ''
        if not fname.lower().endswith('.pdf'):
            return None, Response({"error": "Only .pdf files are accepted."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            current_docs.append(_save_uploaded_document(f))
        except Exception as e:
            return None, Response({"error": f"Failed to save document: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    # Build request data for serializer (exclude document-related keys; serializer does not write documents)
    data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
    data.pop('documents_to_remove', None)
    data.pop('documents', None)
    data.pop('skip_notifications', None)
    # Unpack single-element lists from FormData
    for k in list(data.keys()):
        if isinstance(data.get(k), list) and len(data[k]) == 1 and k != 'uvt_restrictions':
            data[k] = data[k][0]
    if isinstance(data.get('industrie'), str) and str(data.get('industrie')).isdigit():
        data['industrie'] = int(data['industrie'])
    if isinstance(data.get('nr_max_de_utilizatori'), str) and str(data.get('nr_max_de_utilizatori')).isdigit():
        data['nr_max_de_utilizatori'] = int(data['nr_max_de_utilizatori'])
    for key in ('application_questions', 'team_application_questions', 'milestones', 'contact_persons', 'initiator_resources', 'university_resources', 'selected_learning_outcomes'):
        if key in data and isinstance(data[key], str):
            try:
                data[key] = json.loads(data[key])
            except (ValueError, TypeError):
                pass
    data.pop('is_uvt_collective', None)
    # Parse uvt_restrictions: FormData sends list with one JSON string; normalize then parse
    if 'uvt_restrictions' in data:
        raw = data['uvt_restrictions']
        if isinstance(raw, list) and len(raw) == 1:
            raw = raw[0]
        if isinstance(raw, str):
            try:
                data['uvt_restrictions'] = json.loads(raw)
            except (ValueError, TypeError):
                data['uvt_restrictions'] = []
    # Parse uvt_category (id or slug)
    if 'uvt_category' in data:
        ucat = data['uvt_category']
        if ucat is None or (isinstance(ucat, str) and ucat.strip().lower() in ('', 'uncategorized')):
            data['uvt_category'] = None
        elif isinstance(ucat, str):
            try:
                cat = Call.objects.get(slug=ucat.strip())
                data['uvt_category'] = cat.id
            except Call.DoesNotExist:
                data['uvt_category'] = None

    # Convert to plain dict preserving values (dict(QueryDict) would iterate keys only and break data)
    data = {k: data[k] for k in data}
    # Ensure uvt_restrictions is never a string when passed to serializer (JSONField expects list/dict)
    if 'uvt_restrictions' in data and isinstance(data['uvt_restrictions'], str):
        try:
            data['uvt_restrictions'] = json.loads(data['uvt_restrictions'])
        except (ValueError, TypeError):
            data['uvt_restrictions'] = []
    if 'uvt_restrictions' in data and not isinstance(data['uvt_restrictions'], (list, dict)):
        data['uvt_restrictions'] = []

    serializer = PostSerializer(post, data=data, partial=True, context={'request': request})
    if not serializer.is_valid():
        return None, Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    serializer.save()
    # Apply document list (removed + new files already handled above)
    post.documents = current_docs
    post.save(update_fields=['documents'])
    post.refresh_from_db()
    return serializer, None


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_post(request, post_id):
    post = get_object_or_404(IdeaPost, id=post_id)
    profile = request.user.profile
    is_admin = user_has_permission(request.user, 'edit_any_post')
    is_actual_poster = post.user == request.user
    is_initiator_on_behalf = post.posted_on_behalf_of_id and post.posted_on_behalf_of == request.user
    if not is_admin and not is_actual_poster and not is_initiator_on_behalf:
        return Response({"error": "You do not have permission to update this post."}, status=status.HTTP_403_FORBIDDEN)

    # Check edit rate limit for non-admins (3 edits per 24 hours) — ține minte în cache, fără câmpuri noi în DB
    if not is_admin:
        from django.core.cache import cache
        now_utc = timezone.now()
        cache_key = f"post_edits_24h_{post.id}"
        edit_times = cache.get(cache_key) or []  # list of epoch seconds
        cutoff = (now_utc - timedelta(hours=24)).timestamp()
        recent = [t for t in edit_times if t >= cutoff]
        if len(recent) >= 3:
            oldest_in_window = min(recent)
            hours_remaining = 24 - (now_utc.timestamp() - oldest_in_window) / 3600
            return Response({
                "error": f"You can edit your project at most 3 times per 24 hours. Please wait {max(0, int(hours_remaining))} hours before editing again.",
                "hours_remaining": max(0, hours_remaining)
            }, status=status.HTTP_429_TOO_MANY_REQUESTS)

    # Silent edit: admin can update without notifying owner or participants (e.g. fix category)
    skip_notifications = (
        request.query_params.get('skip_notifications') == 'true' or
        request.data.get('skip_notifications') in (True, 'true', '1')
    )
    if skip_notifications and not is_admin:
        skip_notifications = False

    serializer, error_response = _apply_post_update(request, post)
    if error_response is not None:
        return error_response

    # When the owner resubmits after a call owner sent the challenge back, clear the revision flag.
    if post.revision_requested:
        IdeaPost.objects.filter(id=post.id).update(revision_requested=False, revision_note=None, revision_metadata=None)

        # Notify the call owner that the challenge has been resubmitted for review
        call_owner = getattr(getattr(post, 'uvt_category', None), 'owner', None)
        if call_owner:
            resubmit_msg = (
                f"The challenger '{post.user.get_full_name() or post.user.username}' has resubmitted "
                f"the challenge '{post.nume}' after your requested changes. Please review it in the Registrations panel."
            )
            send_notification(call_owner, resubmit_msg, subject="Challenge resubmitted for review - MakeItHappen")

    # Ține minte editarea în cache (3 la 24h), și last_edited_at în DB doar pentru afișare
    if not is_admin:
        from django.core.cache import cache
        now_utc = timezone.now()
        cache_key = f"post_edits_24h_{post.id}"
        edit_times = cache.get(cache_key) or []
        cutoff = (now_utc - timedelta(hours=24)).timestamp()
        recent = [t for t in edit_times if t >= cutoff]
        recent.append(now_utc.timestamp())
        recent = sorted(recent)[-3:]
        cache.set(cache_key, recent, timeout=60 * 60 * 25)
        post.last_edited_at = now_utc
        post.save(update_fields=['last_edited_at'])
    if not skip_notifications:
        # Notify Owner
        mesaj = f"Your idea '{post.nume}' has been updated successfully!"
        send_notification(post.user, mesaj, subject="Project Update - MakeItHappen")

        # Notify Accepted Individual Participants
        accepted_apps = IdeaApplication.objects.filter(idea_post=post, status='accepted')
        for app in accepted_apps:
            if app.user != post.user:
                participant_msg = f"The project '{post.nume}' you have joined has been updated."
                send_notification(app.user, participant_msg, subject="Project Update - MakeItHappen")

        # Notify Accepted Team Participants
        accepted_teams = TeamApplication.objects.filter(idea_post=post, status='accepted')
        for t_app in accepted_teams:
            members = TeamMember.objects.filter(team=t_app.team)
            for m in members:
                if m.user != post.user:
                    participant_msg = f"The project '{post.nume}' your team has joined has been updated."
                    send_notification(m.user, participant_msg, subject="Project Update - MakeItHappen")

    return Response({'message': 'The post has been updated successfully!', 'post': serializer.data}, status=status.HTTP_200_OK)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def request_post_revision(request, post_id):
    """Call owner (or admin) edits a submitted challenge and sends it back to the challenger
    for re-approval, optionally attaching a suggestion note. The challenge returns to a
    pending/revision state and the challenger is notified."""
    post = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=post_id)
    if not _can_moderate_post(request.user, post):
        return Response(
            {"error": "Only administrators or the owner of the parent call can send this challenge back."},
            status=status.HTTP_403_FORBIDDEN,
        )

    revision_note = request.data.get('revision_note')
    if isinstance(revision_note, (list, tuple)):
        revision_note = revision_note[0] if revision_note else ''
    revision_note = (revision_note or '').strip()

    before_snapshot = _build_revision_snapshot(post)

    serializer, error_response = _apply_post_update(request, post)
    if error_response is not None:
        return error_response

    after_snapshot = _build_revision_snapshot(post)
    revision_changes = _build_revision_change_list(before_snapshot, after_snapshot)
    revision_metadata = {
        'comment': revision_note,
        'mentions': _extract_revision_mentions(revision_note),
        'changes': revision_changes,
        'requested_at': timezone.now().isoformat(),
        'requested_by': {
            'id': request.user.id,
            'username': request.user.username,
            'full_name': request.user.get_full_name().strip() or request.user.username,
        },
    }

    IdeaPost.objects.filter(id=post.id).update(
        isPending=True,
        enable_disable=False,
        revision_requested=True,
        revision_note=revision_note or None,
        revision_metadata=revision_metadata,
    )

    note_suffix = f" Suggested changes: {revision_note}" if revision_note else ""
    mesaj = (
        f"The owner of the call reviewed your challenge '{post.nume}' and suggested some changes "
        f"before it can be published. Please review the proposed updates and resubmit.{note_suffix}"
    )
    send_notification(post.user, mesaj, subject="Challenge revision requested - MakeItHappen")

    post.refresh_from_db()
    _log_post_action(
        request,
        'post_revision_requested',
        f"{request.user.username} requested revision for project '{post.nume}' (id={post.id})",
        request_data={
            'post_id': post.id,
            'post_name': post.nume,
            'revision_note': revision_note,
        },
    )
    return Response(
        {
            'message': 'The challenge has been sent back to the challenger for revision.',
            'post': PostSerializer(post, context={'request': request}).data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(['GET'])
def get_industries(request):
    industries = Industry.objects.all()
    serializer = IndustrySerializer(industries, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_posts(request):
    from django.db.models import Q
    user = request.user
    # Include posts created by the user (as initiator or delegate) and posts posted on their behalf
    posts = IdeaPost.objects.filter(Q(user=user) | Q(posted_on_behalf_of=user)).order_by("id")
    serializer = PostSerializer(posts, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_team(request):
    if not user_has_permission(request.user, 'create_teams'):
        return Response({"error": "You do not have permission to create teams."}, status=status.HTTP_403_FORBIDDEN)

    team_name = request.data.get("name")
    if not team_name:
        return Response({"error": "Missing 'name' field."}, status=400)
    if TeamMember.objects.filter(user=request.user).exists():
        return Response({"error": "You are already in a team."}, status=400)
    code = generate_team_code()
    team = Team.objects.create(name=team_name, code=code)
    TeamMember.objects.create(user=request.user, team=team, is_leader=True, is_founder=True)
    mesaj = f"Your team '{team_name}' has been created successfully! Invite your colleagues by sharing the unique code: {code} or the QR code!"
    send_notification(request.user, mesaj)
    return Response({"message": "Team created successfully!", "code": code}, status=201)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def join_team(request):
    try:
        code = request.data.get("code")
        user = request.user
        if not code:
            return Response({"error": "Missing 'code' parameter."}, status=400)
        try:
            team = Team.objects.get(code=code)
        except Team.DoesNotExist:
            return Response({"error": "Invalid team code."}, status=404)
        if TeamMember.objects.filter(user=user, team=team).exists():
            return Response({"message": "You are already a member of this team."}, status=200)
        if TeamMember.objects.filter(user=user).exclude(team=team).exists():
            return Response({"error": "You are already in a different team."}, status=400)
        if TeamMember.objects.filter(team=team).count() >= 10:
            return Response({"error": "Team is full (max 10 members)."}, status=400)
        if TeamMember.objects.filter(user=request.user, team=team).exists():
            return Response({"error": "User already in team."}, status=400)
        TeamMember.objects.create(user=user, team=team)
        membership = TeamMember.objects.get(team=team, is_founder=True)
        mesaj = f"User '{request.user.username}' has joined your team!"
        send_notification(membership.user, mesaj)
        mesaj = f"You have successfully joined team '{team.name}'!"
        send_notification(request.user, mesaj)
        return Response({"message": "Joined team successfully!"}, status=200)
    except Exception as e:
        import traceback
        traceback.print_exc()
        return Response({"error": f"Internal server error: {str(e)}"}, status=500)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_team(request):
    user = request.user
    try:
        membership = TeamMember.objects.get(user=user, is_founder=True)
    except TeamMember.DoesNotExist:
        return Response({"error": "Only the team founder can delete the team."}, status=403)
    team = membership.team
    # Block deletion if team has any application in selection process (pending, accepted, confirmed)
    from applications.models import TeamApplication
    if TeamApplication.objects.filter(team=team, status__in=['pending', 'accepted', 'confirmed']).exists():
        return Response({
            "error": "You cannot delete the team while it has applications in the selection process (pending, accepted, or confirmed). Withdraw from those projects first."
        }, status=400)
    team.delete()
    mesaj = f"Your team '{team.name}' has been deleted successfully"
    send_notification(request.user, mesaj)
    return Response({"message": "Team deleted successfully."}, status=200)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def leave_team(request):
    user = request.user
    try:
        membership = TeamMember.objects.select_related('team').get(user=user)
    except TeamMember.DoesNotExist:
        return Response({"error": "You are not part of any team."}, status=400)
    team = membership.team
    total_members = TeamMember.objects.filter(team=team).count()
    if total_members == 1:
        return Response({"error": "You are the only member in the team. If you want to leave, you must delete the team."}, status=400)
    if membership.is_founder:
        return Response({"error": "You are the founder of the team. You must transfer leadership before leaving."}, status=400)
    from applications.models import TeamApplication, TeamApplicationLeftMember
    from django.utils import timezone
    for app in TeamApplication.objects.filter(team=team, status__in=['pending', 'accepted', 'confirmed']).select_related('idea_post'):
        TeamApplicationLeftMember.objects.get_or_create(
            idea_post=app.idea_post, team=team, user=user,
            defaults={'left_at': timezone.now()}
        )
    membership.delete()
    mesaj = f"You have successfully left team '{team.name}!'"
    send_notification(request.user, mesaj)
    return Response({"message": "You have left the team successfully."}, status=200)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def kick_member(request):
    target_user_id = request.data.get("user_id")
    if not target_user_id:
        return Response({"error": "Missing 'user_id' parameter."}, status=400)
    try:
        leader_membership = TeamMember.objects.get(user=request.user, is_leader=True)
    except TeamMember.DoesNotExist:
        return Response({"error": "You are not authorized to kick members."}, status=403)
    team = leader_membership.team
    try:
        target_membership = TeamMember.objects.get(user__id=target_user_id, team=team)
    except TeamMember.DoesNotExist:
        return Response({"error": "Target user is not in your team."}, status=404)
    if target_membership.user == request.user:
        return Response({"error": "You can't kick yourself."}, status=400)
    if target_membership.is_founder:
        return Response({"error": "You can't kick the founder of the team."}, status=403)
    from applications.models import TeamApplication, TeamApplicationLeftMember
    from django.utils import timezone
    target_user = target_membership.user
    for app in TeamApplication.objects.filter(team=team, status__in=['pending', 'accepted', 'confirmed']).select_related('idea_post'):
        TeamApplicationLeftMember.objects.get_or_create(
            idea_post=app.idea_post, team=team, user=target_user,
            defaults={'left_at': timezone.now()}
        )
    target_membership.delete()
    mesaj = f"You have been removed from team '{team.name}' by: {request.user.username}!"
    send_notification(target_user, mesaj)
    return Response({"message": "User kicked from team."}, status=200)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def transfer_founder(request):
    new_leader_id = request.data.get("user_id")
    if not new_leader_id:
        return Response({"error": "Missing 'user_id' parameter."}, status=400)
    try:
        current_leader = TeamMember.objects.get(user=request.user, is_leader=True)
    except TeamMember.DoesNotExist:
        return Response({"error": "Only leaders can transfer leadership."}, status=403)
    team = current_leader.team
    try:
        new_leader = TeamMember.objects.get(user__id=new_leader_id, team=team)
    except TeamMember.DoesNotExist:
        return Response({"error": "The selected user is not in your team."}, status=404)
    current_leader.is_leader = False
    current_leader.is_founder = False
    current_leader.save()
    new_leader.is_leader = True
    new_leader.is_founder = True
    new_leader.save()
    new_user = new_leader.user
    full_name = f"{new_user.first_name} {new_user.last_name}".strip()
    username = new_user.username
    mesaj = f"You have been promoted to 'Leader' for team '{team.name}'!"
    send_notification(new_leader.user, mesaj)
    mesaj = f"You are no longer the leader of team: '{team.name}'!"
    send_notification(current_leader.user, mesaj)
    return Response({"message": f"Leadership transferred successfully to {full_name or username} ({username})."}, status=200)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_team_members(request):
    try:
        current_member = TeamMember.objects.select_related('team', 'user').get(user=request.user)
    except TeamMember.DoesNotExist:
        return Response({"error": "You are not part of any team."}, status=403)
    team_members = TeamMember.objects.filter(team=current_member.team).select_related('user')
    members_data = []
    for member in team_members:
        user = member.user
        profile = getattr(user, 'profile', None)
        members_data.append({
            "user_id": user.id,
            "username": user.username,
            "numePrenume": f"{user.first_name} {user.last_name}".strip(),
            "email": user.email,
            "cv_link": profile.cv.url if profile and profile.cv else None,
            "role": profile.role if profile else None,
            "is_leader": member.is_leader,
            "is_founder": member.is_founder,
        })
    return Response({"team": current_member.team.name, "code": current_member.team.code, "members": members_data}, status=200)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def accept_post(request, post_id):
    user = request.user
    post = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=post_id)
    if not _can_moderate_post(user, post):
        return Response({"error": "Only administrators or the owner of the parent call can accept this project."}, status=status.HTTP_403_FORBIDDEN)
    updated = IdeaPost.objects.filter(id=post_id).update(enable_disable=True, isPending=False, revision_requested=False, revision_note=None, revision_metadata=None)
    if updated == 0:
        return Response({"error": "Project not found."}, status=status.HTTP_404_NOT_FOUND)
    mesaj = f"Congratulations! Your project '{post.nume}' has been approved by our team. It is now visible on the dashboard and open for applications."
    send_notification(post.user, mesaj)
    _log_post_action(
        request,
        'post_review_approved',
        f"{request.user.username} approved project '{post.nume}' (id={post.id})",
        request_data={'post_id': post.id, 'post_name': post.nume, 'result': 'approved'},
    )
    return Response({"message": "Project accepted successfully."}, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def reject_post(request, post_id):
    user = request.user
    post = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=post_id)
    if not _can_moderate_post(user, post):
        return Response({"error": "Only administrators or the owner of the parent call can reject this project."}, status=status.HTTP_403_FORBIDDEN)
    updated = IdeaPost.objects.filter(id=post_id).update(enable_disable=False, isPending=False, revision_requested=False, revision_note=None, revision_metadata=None)
    if updated == 0:
        return Response({"error": "Project not found."}, status=status.HTTP_404_NOT_FOUND)
    mesaj = f"We regret to inform you that your project '{post.nume}' was not approved at this time. Please review your submission and consider resubmitting with the necessary revisions."
    send_notification(post.user, mesaj)
    _log_post_action(
        request,
        'post_review_rejected',
        f"{request.user.username} rejected project '{post.nume}' (id={post.id})",
        request_data={'post_id': post.id, 'post_name': post.nume, 'result': 'rejected'},
    )
    return Response({"message": "Project rejected successfully."}, status=status.HTTP_200_OK)


# ---------- UVT Project Categories ----------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_calls(request):
    """List available parent calls in display order."""
    if not getattr(request.user, 'is_authenticated', False):
        return Response({"error": "Authentication required."}, status=status.HTTP_403_FORBIDDEN)

    categories = Call.objects.all().order_by('order', 'name')
    serializer = CallSerializer(categories, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def admin_calls(request):
    """List (GET) or create (POST) UVT project categories."""
    can_view_all = user_has_permission(request.user, 'view_admin_calls')
    can_create = user_has_permission(request.user, 'create_calls')
    if not can_view_all and not can_create:
        return Response({"error": "You do not have permission to view calls."}, status=status.HTTP_403_FORBIDDEN)
    if request.method == 'POST' and not can_create:
        return Response({"error": "You do not have permission to create calls."}, status=status.HTTP_403_FORBIDDEN)
    if request.method == 'GET':
        categories = Call.objects.all().order_by('order', 'name') if can_view_all else Call.objects.filter(owner=request.user).order_by('order', 'name')
        return Response(CallSerializer(categories, many=True, context={'include_allowed_apply_emails': True, 'request': request}).data)
    # POST
    name = (request.data.get('name') or '').strip()
    slug = (request.data.get('slug') or (name and name.lower().replace(' ', '-').replace('/', '-')[:100]) or '').strip().lower()
    description = (request.data.get('description') or '').strip()
    learning_outcomes = (request.data.get('learning_outcomes') or '').strip()
    learning_outcomes_pool = _normalize_learning_outcome_items(request.data.get('learning_outcomes_pool'))
    owner = _resolve_call_owner(request.data.get('owner'), request.user)
    if owner is None:
        return Response({"error": "Invalid call coordinator."}, status=status.HTTP_400_BAD_REQUEST)
    if not name or not slug:
        return Response({"error": "Name is required."}, status=status.HTTP_400_BAD_REQUEST)
    if Call.objects.filter(slug=slug).exists():
        return Response({"error": "A call with this name already exists."}, status=status.HTTP_400_BAD_REQUEST)

    restriction_faculty = (request.data.get('restriction_faculty') or '').strip() or None
    has_specific_faculty = bool(restriction_faculty and restriction_faculty.upper() != 'ALL_UVT')
    restriction_study_type = (request.data.get('restriction_study_type') or '').strip() or None
    if not has_specific_faculty:
        restriction_study_type = None

    _spec_items = request.data.getlist('restriction_specializations') if hasattr(request.data, 'getlist') else []
    raw_specializations = _spec_items if len(_spec_items) > 1 else _as_list(request.data.get('restriction_specializations'))
    restriction_specializations = []
    if has_specific_faculty and isinstance(raw_specializations, list):
        restriction_specializations = [str(value).strip() for value in raw_specializations if str(value).strip()]

    _years_items = request.data.getlist('restriction_study_years') if hasattr(request.data, 'getlist') else []
    raw_study_years = _years_items if len(_years_items) > 1 else _as_list(request.data.get('restriction_study_years'))
    restriction_study_years = []
    if has_specific_faculty and isinstance(raw_study_years, list):
        restriction_study_years = [str(value).strip() for value in raw_study_years if str(value).strip()]

    submission_policy = request.data.get('submission_policy') or 'multiple_single_acceptance'
    if submission_policy not in dict(Call.SUBMISSION_POLICY_CHOICES):
        return Response({"error": "Invalid submission policy."}, status=status.HTTP_400_BAD_REQUEST)

    restrict_end_date = _as_bool(request.data.get('restrict_end_date'))
    fixed_end_date = request.data.get('fixed_end_date')
    if not restrict_end_date:
        fixed_end_date = None
    elif isinstance(fixed_end_date, str) and fixed_end_date:
        from datetime import datetime
        fixed_end_date = datetime.strptime(fixed_end_date, '%Y-%m-%d').date()

    application_mode = request.data.get('application_mode') or 'both'
    if application_mode not in ('both', 'individual_only', 'team_only'):
        return Response({"error": "Invalid application mode."}, status=status.HTTP_400_BAD_REQUEST)

    acceptance_deadline_hours = request.data.get('acceptance_deadline_hours')
    acceptance_deadline_hours = int(acceptance_deadline_hours) if acceptance_deadline_hours not in (None, '') else None

    max_confirm_acceptance_projects = request.data.get('max_confirm_acceptance_projects')
    if submission_policy == 'unique_submissions':
        max_confirm_acceptance_projects = None
    else:
        max_confirm_acceptance_projects = int(max_confirm_acceptance_projects) if max_confirm_acceptance_projects not in (None, '') else None

    max_applications_per_applicant = request.data.get('max_applications_per_applicant')
    max_applications_per_applicant = int(max_applications_per_applicant) if max_applications_per_applicant not in (None, '') else None

    team_size_restrictions = _as_bool(request.data.get('team_size_restrictions')) and application_mode == 'team_only'
    min_team_size = request.data.get('min_team_size')
    max_team_size = request.data.get('max_team_size')
    min_team_size = int(min_team_size) if team_size_restrictions and min_team_size not in (None, '') else None
    max_team_size = int(max_team_size) if team_size_restrictions and max_team_size not in (None, '') else None
    if team_size_restrictions:
        if min_team_size is None or max_team_size is None:
            return Response({"error": "When team size restrictions are enabled, both minimum and maximum team size must be set."}, status=status.HTTP_400_BAD_REQUEST)
        if min_team_size >= max_team_size:
            return Response({"error": "Minimum team size must be strictly less than maximum team size."}, status=status.HTTP_400_BAD_REQUEST)

    call_form_template = _resolve_form_template(request.data.get('call_form_template'))
    if call_form_template == 'invalid':
        return Response({"error": "Invalid form template."}, status=status.HTTP_400_BAD_REQUEST)
    call_form_release_at = _parse_release_datetime(request.data.get('call_form_release_at'))
    if call_form_release_at == 'invalid':
        return Response({"error": "Invalid form release date."}, status=status.HTTP_400_BAD_REQUEST)
    if call_form_template and not call_form_release_at:
        return Response({"error": "Form release date is required when a form template is selected."}, status=status.HTTP_400_BAD_REQUEST)
    if call_form_release_at and not call_form_template:
        return Response({"error": "Form template is required when release date is provided."}, status=status.HTTP_400_BAD_REQUEST)

    max_order = Call.objects.aggregate(Max('order'))['order__max'] or 0
    cat = Call.objects.create(
        name=name,
        slug=slug,
        order=max_order + 1,
        description=description,
        learning_outcomes=learning_outcomes,
        learning_outcomes_pool=learning_outcomes_pool,
        owner=owner,
        logo=request.data.get('logo') or None,
        restrict_end_date=restrict_end_date,
        fixed_end_date=fixed_end_date,
        restriction_faculty=restriction_faculty,
        restriction_study_type=restriction_study_type,
        restriction_specializations=restriction_specializations,
        restriction_study_years=restriction_study_years,
        application_mode=application_mode,
        submission_policy=submission_policy,
        acceptance_deadline_hours=acceptance_deadline_hours,
        max_confirm_acceptance_projects=max_confirm_acceptance_projects,
        max_applications_per_applicant=max_applications_per_applicant,
        team_size_restrictions=team_size_restrictions,
        min_team_size=min_team_size,
        max_team_size=max_team_size,
        call_form_template=call_form_template,
        call_form_release_at=call_form_release_at,
        call_form_dispatched_at=None,
    )
    _log_post_action(
        request,
        'call_created',
        f"{request.user.username} created call '{cat.name}' (id={cat.id})",
        request_data={
            'call_id': cat.id,
            'name': cat.name,
            'slug': cat.slug,
            'application_mode': cat.application_mode,
            'submission_policy': cat.submission_policy,
        },
        status_code=201,
    )
    return Response(CallSerializer(cat, context={'request': request}).data, status=status.HTTP_201_CREATED)


@api_view(['PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def admin_call_detail(request, category_id):
    """Update (PUT) or delete (DELETE) a UVT project category — admin only."""
    cat = get_object_or_404(Call, id=category_id)
    can_manage_any = user_has_permission(request.user, 'manage_calls')
    can_manage_own = user_has_permission(request.user, 'create_calls') and cat.owner_id == request.user.id
    if not can_manage_any and not can_manage_own:
        return Response({"error": "You do not have permission to manage this call."}, status=status.HTTP_403_FORBIDDEN)
    if cat.slug == 'uncategorized':
        return Response({"error": "The Uncategorized category cannot be modified or deleted."}, status=status.HTTP_400_BAD_REQUEST)
    if request.method == 'DELETE':
        # Move posts in this category to null (Uncategorized)
        call_name = cat.name
        call_slug = cat.slug
        IdeaPost.objects.filter(uvt_category=cat).update(uvt_category=None)
        cat.delete()
        _log_post_action(
            request,
            'call_deleted',
            f"{request.user.username} deleted call '{call_name}' (id={category_id})",
            request_data={'call_id': category_id, 'name': call_name, 'slug': call_slug},
            status_code=204,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)
    # PUT
    name = request.data.get('name')
    slug = request.data.get('slug')
    order = request.data.get('order')
    if name is not None:
        cat.name = name.strip()
    if 'description' in request.data:
        cat.description = (request.data.get('description') or '').strip()
    if 'learning_outcomes' in request.data:
        cat.learning_outcomes = (request.data.get('learning_outcomes') or '').strip()
    if 'learning_outcomes_pool' in request.data:
        cat.learning_outcomes_pool = _normalize_learning_outcome_items(request.data.get('learning_outcomes_pool'))
    if slug is not None:
        cat.slug = slug.strip().lower()
        if Call.objects.filter(slug=cat.slug).exclude(id=cat.id).exists():
            return Response({"error": "A call with this name already exists."}, status=status.HTTP_400_BAD_REQUEST)
    if order is not None:
        cat.order = int(order)
    if 'owner' in request.data:
        owner = _resolve_call_owner(request.data.get('owner'), request.user)
        if owner is None:
            return Response({"error": "Invalid call coordinator."}, status=status.HTTP_400_BAD_REQUEST)
        cat.owner = owner
    if 'clear_logo' in request.data and bool(request.data.get('clear_logo')):
        if cat.logo:
            cat.logo.delete(save=False)
        cat.logo = None
    if 'logo' in request.data:
        cat.logo = request.data.get('logo') or None
    # Category settings
    if 'restrict_end_date' in request.data:
        cat.restrict_end_date = _as_bool(request.data['restrict_end_date'])
    if 'fixed_end_date' in request.data:
        from datetime import datetime
        val = request.data['fixed_end_date']
        if val is None or val == '':
            cat.fixed_end_date = None
        elif isinstance(val, str):
            cat.fixed_end_date = datetime.strptime(val, '%Y-%m-%d').date()
        else:
            cat.fixed_end_date = val
    if 'restriction_faculty' in request.data:
        cat.restriction_faculty = (request.data['restriction_faculty'] or '').strip() or None
    if 'restriction_study_type' in request.data:
        cat.restriction_study_type = (request.data['restriction_study_type'] or '').strip() or None
    if 'restriction_specializations' in request.data:
        _spec_items = request.data.getlist('restriction_specializations') if hasattr(request.data, 'getlist') else []
        v = _spec_items if len(_spec_items) > 1 else _as_list(request.data['restriction_specializations'])
        cat.restriction_specializations = list(v) if isinstance(v, list) else []
    if 'restriction_study_years' in request.data:
        _years_items = request.data.getlist('restriction_study_years') if hasattr(request.data, 'getlist') else []
        v = _years_items if len(_years_items) > 1 else _as_list(request.data['restriction_study_years'])
        cat.restriction_study_years = [str(x) for x in v] if isinstance(v, list) else []
    if 'application_mode' in request.data:
        mode = request.data.get('application_mode')
        if mode in ('both', 'individual_only', 'team_only'):
            cat.application_mode = mode
    if 'submission_policy' in request.data:
        policy = request.data.get('submission_policy')
        if policy in dict(Call.SUBMISSION_POLICY_CHOICES):
            cat.submission_policy = policy
    if 'allow_initiator_modify_restrictions' in request.data:
        cat.allow_initiator_modify_restrictions = _as_bool(request.data['allow_initiator_modify_restrictions'])
    if 'allowed_apply_emails' in request.data:
        v = _as_list(request.data['allowed_apply_emails'])
        cat.allowed_apply_emails = [str(x).strip() for x in v] if isinstance(v, list) else []
    if 'acceptance_deadline_hours' in request.data:
        v = request.data['acceptance_deadline_hours']
        cat.acceptance_deadline_hours = int(v) if v not in (None, '') else None
    if 'max_confirm_acceptance_projects' in request.data:
        v = request.data['max_confirm_acceptance_projects']
        cat.max_confirm_acceptance_projects = int(v) if v not in (None, '') else None
    if 'max_applications_per_applicant' in request.data:
        v = request.data['max_applications_per_applicant']
        cat.max_applications_per_applicant = int(v) if v not in (None, '') else None
    # Team size restrictions for team applications
    if 'team_size_restrictions' in request.data:
        cat.team_size_restrictions = _as_bool(request.data['team_size_restrictions'])
    if 'min_team_size' in request.data:
        v = request.data['min_team_size']
        cat.min_team_size = int(v) if v not in (None, '') else None
    if 'max_team_size' in request.data:
        v = request.data['max_team_size']
        cat.max_team_size = int(v) if v not in (None, '') else None
    if 'call_form_template' in request.data:
        tpl = _resolve_form_template(request.data.get('call_form_template'))
        if tpl == 'invalid':
            return Response({"error": "Invalid form template."}, status=status.HTTP_400_BAD_REQUEST)
        cat.call_form_template = tpl
        if tpl is None:
            cat.call_form_release_at = None
            cat.call_form_dispatched_at = None
    if 'call_form_release_at' in request.data:
        release_at = _parse_release_datetime(request.data.get('call_form_release_at'))
        if release_at == 'invalid':
            return Response({"error": "Invalid form release date."}, status=status.HTTP_400_BAD_REQUEST)
        cat.call_form_release_at = release_at
        if release_at is None:
            cat.call_form_dispatched_at = None
    if cat.call_form_template and not cat.call_form_release_at:
        return Response({"error": "Form release date is required when a form template is selected."}, status=status.HTTP_400_BAD_REQUEST)
    if cat.call_form_release_at and not cat.call_form_template:
        return Response({"error": "Form template is required when release date is provided."}, status=status.HTTP_400_BAD_REQUEST)
    if cat.submission_policy == 'unique_submissions':
        cat.max_confirm_acceptance_projects = None
    if cat.application_mode != 'team_only':
        cat.team_size_restrictions = False
        cat.min_team_size = None
        cat.max_team_size = None
    # Validate: if team_size_restrictions enabled, min and max must be set and min < max
    if cat.team_size_restrictions:
        min_val = cat.min_team_size
        max_val = cat.max_team_size
        if min_val is None or max_val is None:
            return Response({
                "error": "When team size restrictions are enabled, both minimum and maximum team size must be set."
            }, status=status.HTTP_400_BAD_REQUEST)
        if min_val >= max_val:
            return Response({
                "error": "Minimum team size must be strictly less than maximum team size."
            }, status=status.HTTP_400_BAD_REQUEST)
    else:
        cat.min_team_size = None
        cat.max_team_size = None
    cat.save()

    # Propagate category settings to all posts in this category so they stay in sync.
    # application_mode, acceptance_deadline_hours, restrictions etc. are read from category at runtime (uvt_category_details).
    # Only stored post fields that must be updated here: end date when category has a fixed end date.
    if cat.restrict_end_date and cat.fixed_end_date:
        IdeaPost.objects.filter(
            uvt_category=cat,
            data_inceput__lte=cat.fixed_end_date
        ).update(data_final=cat.fixed_end_date)

    _log_post_action(
        request,
        'call_updated',
        f"{request.user.username} updated call '{cat.name}' (id={cat.id})",
        request_data={
            'call_id': cat.id,
            'name': cat.name,
            'slug': cat.slug,
            'application_mode': cat.application_mode,
            'submission_policy': cat.submission_policy,
            'team_size_restrictions': cat.team_size_restrictions,
            'min_team_size': cat.min_team_size,
            'max_team_size': cat.max_team_size,
        },
    )

    return Response(CallSerializer(cat, context={'include_allowed_apply_emails': True, 'request': request}).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_calls_reorder(request):
    """Admin only: reorder categories. Body: { "order": [id1, id2, ...] }."""
    if not user_has_permission(request.user, 'reorder_calls'):
        return Response({"error": "Only administrators can reorder categories."}, status=status.HTTP_403_FORBIDDEN)
    order_ids = request.data.get('order')
    if not isinstance(order_ids, list):
        return Response({"error": "Body must contain 'order' as a list of category ids."}, status=status.HTTP_400_BAD_REQUEST)
    for idx, cat_id in enumerate(order_ids):
        Call.objects.filter(id=cat_id).update(order=idx)
    categories = Call.objects.all().order_by('order', 'name')
    _log_post_action(
        request,
        'call_reordered',
        f"{request.user.username} reordered calls",
        request_data={'order': order_ids},
    )
    return Response(CallSerializer(categories, many=True, context={'request': request}).data)
