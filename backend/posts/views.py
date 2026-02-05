import json
import os
import random
import string
from datetime import timedelta
from django.conf import settings
from django.contrib.auth.models import User
from django.db.models import Max
from django.shortcuts import render, get_object_or_404
from django.utils import timezone
from django.core.mail import EmailMessage
from authmain.email_template import make_email_html
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from applications.models import Notification, IdeaApplication, TeamApplication
from .models import IdeaPost, Industry, TeamMember, Team, UVTProjectCategory
from .post_serializers import PostSerializer, IndustrySerializer, TeamSerializer, PublicPostSerializer, UVTProjectCategorySerializer

def send_notification(user, message, subject="New notification - MakeItHappen"):
    Notification.objects.create(user=user, message=message)
    try:
        reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
        extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
        body = make_email_html(message, footer_text='MakeItHappen notification')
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

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_post(request):
    profile = request.user.profile
    role = profile.role
    now = timezone.now()
    
    # Allow initiator, admin, and delegate roles to create posts
    if role not in ['initiator', 'admin', 'delegate']:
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

    # Coerce string booleans and numbers from FormData for serializer
    if isinstance(data.get('is_uvt_collective'), str):
        data['is_uvt_collective'] = data['is_uvt_collective'].lower() in ('true', '1', 'yes')
    if isinstance(data.get('industrie'), str) and data.get('industrie').isdigit():
        data['industrie'] = int(data['industrie'])
    if isinstance(data.get('nr_max_de_utilizatori'), str) and data.get('nr_max_de_utilizatori').isdigit():
        data['nr_max_de_utilizatori'] = int(data['nr_max_de_utilizatori'])
    if isinstance(data.get('posted_on_behalf_of'), str) and data.get('posted_on_behalf_of').isdigit():
        data['posted_on_behalf_of'] = int(data['posted_on_behalf_of'])

    # For delegate role: validate that they specified who they're posting on behalf of
    if role == 'delegate':
        posted_on_behalf_of_id = data.get('posted_on_behalf_of')
        if not posted_on_behalf_of_id:
            return Response({"error": "As a delegate, you must specify the initiator you are posting on behalf of."}, status=status.HTTP_400_BAD_REQUEST)
        
        # Verify the target user exists and is an initiator or admin
        try:
            target_user = User.objects.get(id=posted_on_behalf_of_id)
            target_role = target_user.profile.role if hasattr(target_user, 'profile') else None
            if target_role not in ['initiator', 'admin']:
                return Response({"error": "You can only post on behalf of initiators or admins."}, status=status.HTTP_400_BAD_REQUEST)
        except User.DoesNotExist:
            return Response({"error": "The specified user does not exist."}, status=status.HTTP_404_NOT_FOUND)
            
    # Parse JSON fields when sent as strings (FormData sends everything as string)
    for key in ('uvt_restrictions', 'application_questions', 'team_application_questions', 'milestones', 'contact_persons'):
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
                cat = UVTProjectCategory.objects.get(slug=ucat.strip())
                data['uvt_category'] = cat.id
            except UVTProjectCategory.DoesNotExist:
                data['uvt_category'] = None
        # int already valid for serializer
    elif data.get('is_uvt_collective'):
        data['uvt_category'] = None  # default to Uncategorized (null)

    serializer = PostSerializer(data=data, context={'request': request})
    if serializer.is_valid():
        # Determine pending status: delegate behaves like initiator (posts need approval)
        is_pending = role in ['initiator', 'delegate']
        post = serializer.save(enable_disable=(role == "admin"), isPending=is_pending)
        profile.last_post_time = now
        profile.save()
        
        # Determine who should receive the notification
        # If delegate posted on behalf of someone, notify that person instead
        notification_recipient = post.posted_on_behalf_of if post.posted_on_behalf_of else request.user
        
        # Custom message for UVT collective projects
        if post.is_uvt_collective:
            if role == 'admin':
                mesaj = f"Your UVT collective project '{post.nume}' has been created successfully! It will be visible in the UVT Projects tab for West University of Timisoara students."
            else:
                mesaj = f"Your UVT collective project '{post.nume}' has been submitted for processing. An administrator will review it; once approved, it will be visible in the UVT Projects tab."
        else:
            mesaj = f"Your idea '{post.nume}' has been created successfully and has been submitted for processing! You will be able to see it in your projects list shortly!"
        
        # If delegate, add info about who posted it
        if role == 'delegate' and post.posted_on_behalf_of:
            delegate_name = f"{request.user.first_name} {request.user.last_name}".strip() or request.user.username
            mesaj += f"\n\n(Posted on your behalf by: {delegate_name})"
        
        # Send notification to the represented person (not the delegate)
        send_notification(notification_recipient, mesaj)
        
        return Response({'message': 'Post created successfully!', 'post': PostSerializer(post, context={'request': request}).data}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_posts(request):
    if request.user.profile.role not in ("admin", "sub_admin"):
        return Response({"error": "Only admins can access all posts."}, status=status.HTTP_403_FORBIDDEN)
    posts = IdeaPost.objects.all().order_by("id")
    serializer = PostSerializer(posts, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
def get_public_posts(request):
    posts = IdeaPost.objects.filter(enable_disable=True, is_uvt_collective=False).order_by("id")
    serializer = PublicPostSerializer(posts, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_uvt_collective_posts(request):
    """
    Get UVT-exclusive collective projects.
    Accessible to students from West University of Timisoara and admins.
    """
    user = request.user
    profile = getattr(user, 'profile', None)
    
    # Admins and sub-admins can always access; initiators can see UVT projects (but cannot apply)
    is_admin = profile and profile.role in ('admin', 'sub_admin')
    is_initiator = profile and profile.role == 'initiator'
    
    # Check if user is from UVT (for applying; initiators only view)
    is_uvt_student = (
        profile and 
        profile.university and 
        'west university' in profile.university.lower() or
        (user.email and user.email.endswith('@e-uvt.ro'))
    )
    
    if not is_uvt_student and not is_admin and not is_initiator:
        return Response(
            {"error": "This section is exclusively for students from West University of Timisoara."},
            status=status.HTTP_403_FORBIDDEN
        )

    posts = IdeaPost.objects.filter(enable_disable=True, is_uvt_collective=True).select_related('uvt_category').order_by("-created_at")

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

    # If admin or initiator, return all (initiators can see but not apply)
    if is_admin or is_initiator:
        serializer = PublicPostSerializer(posts, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    # Filter for students: by faculty or by allowed_apply_emails on the post's category (e.g. recontractare/restanta)
    filtered_posts = []
    user_faculty = (profile.faculty or '').strip().lower()
    user_email = (user.email or '').strip().lower()

    for post in posts:
        # Allowed by email (category override) regardless of academic context
        if post.uvt_category:
            cat_emails = getattr(post.uvt_category, 'allowed_apply_emails', None) or []
            if user_email and any((e or '').strip().lower() == user_email for e in cat_emails if e):
                filtered_posts.append(post)
                continue
        if not post.uvt_restrictions:
            filtered_posts.append(post)
            continue
        is_eligible = False
        for restriction in post.uvt_restrictions:
            if not isinstance(restriction, dict):
                continue
            res_faculty = (restriction.get('faculty') or '').strip().lower()
            if res_faculty and user_faculty and res_faculty == user_faculty:
                is_eligible = True
                break
        if is_eligible:
            filtered_posts.append(post)

    serializer = PublicPostSerializer(filtered_posts, many=True, context={'request': request})
    return Response(serializer.data, status=status.HTTP_200_OK)

def _can_delete_post(user, post):
    """User can delete if they are the actual creator (post.user), the initiator (posted_on_behalf_of), or admin (not sub_admin)."""
    profile = getattr(user, 'profile', None)
    if profile and profile.role == "admin":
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
        body = make_email_html(
            f"Hello {request.user.username},\n\nYou have requested to delete project: {post.nume}\n\nYour confirmation code is: {code}\n\nThis code is valid for 2 minutes.\n\nIf you did not request this action, please ignore this email.\n\nBest regards,\nMakeItHappen Team",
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


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_post(request, post_id):
    post = get_object_or_404(IdeaPost, id=post_id)
    profile = request.user.profile
    is_admin = profile.role == "admin"  # sub_admin cannot edit posts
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
            return Response({"error": "Only .pdf files are accepted."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            current_docs.append(_save_uploaded_document(f))
        except Exception as e:
            return Response({"error": f"Failed to save document: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    # Build request data for serializer (exclude document-related keys; serializer does not write documents)
    data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
    data.pop('documents_to_remove', None)
    data.pop('documents', None)
    # Unpack single-element lists from FormData
    for k in list(data.keys()):
        if isinstance(data.get(k), list) and len(data[k]) == 1 and k != 'uvt_restrictions':
            data[k] = data[k][0]
    if isinstance(data.get('is_uvt_collective'), str):
        data['is_uvt_collective'] = data['is_uvt_collective'].lower() in ('true', '1', 'yes')
    if isinstance(data.get('industrie'), str) and str(data.get('industrie')).isdigit():
        data['industrie'] = int(data['industrie'])
    if isinstance(data.get('nr_max_de_utilizatori'), str) and str(data.get('nr_max_de_utilizatori')).isdigit():
        data['nr_max_de_utilizatori'] = int(data['nr_max_de_utilizatori'])
    for key in ('application_questions', 'team_application_questions', 'milestones', 'contact_persons'):
        if key in data and isinstance(data[key], str):
            try:
                data[key] = json.loads(data[key])
            except (ValueError, TypeError):
                pass
    if not is_admin and not post.is_uvt_collective:
        # Non-admin cannot turn a non-UVT post into UVT collective
        if data.get('is_uvt_collective'):
            data['is_uvt_collective'] = False
            if 'uvt_restrictions' in data:
                data['uvt_restrictions'] = []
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
                cat = UVTProjectCategory.objects.get(slug=ucat.strip())
                data['uvt_category'] = cat.id
            except UVTProjectCategory.DoesNotExist:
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
    if serializer.is_valid():
        serializer.save()
        # Apply document list (removed + new files already handled above)
        post.documents = current_docs
        post.save(update_fields=['documents'])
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
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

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
    target_membership.delete()
    mesaj = f"You have been removed from team '{team.name}' by: {request.user.username}!"
    send_notification(target_membership.user, mesaj)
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
    post = get_object_or_404(IdeaPost, id=post_id)
    if user.profile.role != "admin":
        return Response({"error": "Only admins can accept posts."}, status=status.HTTP_403_FORBIDDEN)
    updated = IdeaPost.objects.filter(id=post_id).update(enable_disable=True, isPending=False)
    if updated == 0:
        return Response({"error": "Project not found."}, status=status.HTTP_404_NOT_FOUND)
    mesaj = f"Congratulations! Your project '{post.nume}' has been approved by our team. It is now visible on the dashboard and open for applications."
    send_notification(post.user, mesaj)
    return Response({"message": "Project accepted successfully."}, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def reject_post(request, post_id):
    user = request.user
    post = get_object_or_404(IdeaPost, id=post_id)
    if user.profile.role != "admin":
        return Response({"error": "Only admins can reject posts."}, status=status.HTTP_403_FORBIDDEN)
    updated = IdeaPost.objects.filter(id=post_id).update(enable_disable=False, isPending=False)
    if updated == 0:
        return Response({"error": "Project not found."}, status=status.HTTP_404_NOT_FOUND)
    mesaj = f"We regret to inform you that your project '{post.nume}' was not approved at this time. Please review your submission and consider resubmitting with the necessary revisions."
    send_notification(post.user, mesaj)
    return Response({"message": "Project rejected successfully."}, status=status.HTTP_200_OK)


# ---------- UVT Project Categories ----------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_uvt_categories(request):
    """List UVT project categories (ordered). Accessible to UVT students, admins, sub-admins, initiators, and delegates."""
    user = request.user
    profile = getattr(user, 'profile', None)
    is_admin = profile and profile.role in ('admin', 'sub_admin')
    is_initiator = profile and profile.role == 'initiator'
    is_delegate = profile and profile.role == 'delegate'
    is_uvt_student = (
        profile and profile.university and 'west university' in profile.university.lower()
    ) or (user.email and user.email.endswith('@e-uvt.ro'))
    if not is_uvt_student and not is_admin and not is_initiator and not is_delegate:
        return Response(
            {"error": "This section is for West University of Timisoara students and admins."},
            status=status.HTTP_403_FORBIDDEN
        )
    categories = UVTProjectCategory.objects.all().order_by('order', 'name')
    # For non-admins: return only categories the user is allowed to see (faculty, open/ALL_UVT, or email in allowed_apply_emails)
    if not is_admin:
        user_faculty = (profile.faculty or '').strip().lower()
        user_email = (request.user.email or '').strip().lower()
        filtered = []
        for cat in categories:
            cat_faculty = (cat.restriction_faculty or '').strip()
            cat_allowed = getattr(cat, 'allowed_apply_emails', None) or []
            email_ok = user_email and user_email in set((e or '').strip().lower() for e in cat_allowed if e)
            if not cat_faculty or cat_faculty.upper() == 'ALL_UVT':
                filtered.append(cat)
            elif user_faculty and cat_faculty.lower() == user_faculty:
                filtered.append(cat)
            elif email_ok:
                filtered.append(cat)
        categories = filtered
    serializer = UVTProjectCategorySerializer(categories, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def admin_uvt_categories(request):
    """List (GET) or create (POST) UVT project categories. GET: admin and sub-admin; POST: admin only."""
    profile = getattr(request.user, 'profile', None)
    if not profile or profile.role not in ('admin', 'sub_admin'):
        return Response({"error": "Only administrators can manage categories."}, status=status.HTTP_403_FORBIDDEN)
    if request.method == 'POST' and profile.role != 'admin':
        return Response({"error": "Only administrators can create categories."}, status=status.HTTP_403_FORBIDDEN)
    if request.method == 'GET':
        categories = UVTProjectCategory.objects.all().order_by('order', 'name')
        return Response(UVTProjectCategorySerializer(categories, many=True, context={'include_allowed_apply_emails': True}).data)
    # POST
    name = request.data.get('name')
    slug = request.data.get('slug') or (name and name.lower().replace(' ', '-').replace('/', '-')[:100])
    if not name or not slug:
        return Response({"error": "Name is required."}, status=status.HTTP_400_BAD_REQUEST)
    slug = slug.strip().lower()
    if UVTProjectCategory.objects.filter(slug=slug).exists():
        return Response({"error": "A category with this slug already exists."}, status=status.HTTP_400_BAD_REQUEST)
    max_order = UVTProjectCategory.objects.aggregate(Max('order'))['order__max'] or 0
    cat = UVTProjectCategory.objects.create(name=name.strip(), slug=slug, order=max_order + 1)
    return Response(UVTProjectCategorySerializer(cat, context={'request': request}).data, status=status.HTTP_201_CREATED)


@api_view(['PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def admin_uvt_category_detail(request, category_id):
    """Update (PUT) or delete (DELETE) a UVT project category — admin only."""
    if not getattr(request.user, 'profile', None) or request.user.profile.role != 'admin':
        return Response({"error": "Only administrators can manage categories."}, status=status.HTTP_403_FORBIDDEN)
    cat = get_object_or_404(UVTProjectCategory, id=category_id)
    if cat.slug == 'uncategorized':
        return Response({"error": "The Uncategorized category cannot be modified or deleted."}, status=status.HTTP_400_BAD_REQUEST)
    if request.method == 'DELETE':
        # Move posts in this category to null (Uncategorized)
        IdeaPost.objects.filter(uvt_category=cat).update(uvt_category=None)
        cat.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    # PUT
    name = request.data.get('name')
    slug = request.data.get('slug')
    order = request.data.get('order')
    if name is not None:
        cat.name = name.strip()
    if slug is not None:
        cat.slug = slug.strip().lower()
        if UVTProjectCategory.objects.filter(slug=cat.slug).exclude(id=cat.id).exists():
            return Response({"error": "A category with this slug already exists."}, status=status.HTTP_400_BAD_REQUEST)
    if order is not None:
        cat.order = int(order)
    # Category settings
    if 'restrict_end_date' in request.data:
        cat.restrict_end_date = bool(request.data['restrict_end_date'])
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
        v = request.data['restriction_specializations']
        cat.restriction_specializations = list(v) if isinstance(v, list) else []
    if 'restriction_study_years' in request.data:
        v = request.data['restriction_study_years']
        cat.restriction_study_years = [str(x) for x in v] if isinstance(v, list) else []
    if 'application_mode' in request.data:
        mode = request.data.get('application_mode')
        if mode in ('both', 'individual_only', 'team_only'):
            cat.application_mode = mode
    if 'allow_initiator_modify_restrictions' in request.data:
        cat.allow_initiator_modify_restrictions = bool(request.data['allow_initiator_modify_restrictions'])
    if 'allowed_apply_emails' in request.data:
        v = request.data['allowed_apply_emails']
        cat.allowed_apply_emails = [str(x).strip() for x in v] if isinstance(v, list) else []
    cat.save()
    return Response(UVTProjectCategorySerializer(cat, context={'include_allowed_apply_emails': True}).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_uvt_categories_reorder(request):
    """Admin only: reorder categories. Body: { "order": [id1, id2, ...] }."""
    if not getattr(request.user, 'profile', None) or request.user.profile.role != 'admin':
        return Response({"error": "Only administrators can reorder categories."}, status=status.HTTP_403_FORBIDDEN)
    order_ids = request.data.get('order')
    if not isinstance(order_ids, list):
        return Response({"error": "Body must contain 'order' as a list of category ids."}, status=status.HTTP_400_BAD_REQUEST)
    for idx, cat_id in enumerate(order_ids):
        UVTProjectCategory.objects.filter(id=cat_id).update(order=idx)
    categories = UVTProjectCategory.objects.all().order_by('order', 'name')
    return Response(UVTProjectCategorySerializer(categories, many=True, context={'request': request}).data)
