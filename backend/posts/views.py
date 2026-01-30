import os
import random
import string
from datetime import timedelta
from django.conf import settings
from django.contrib.auth.models import User
from django.shortcuts import render, get_object_or_404
from django.utils import timezone
from django.core.mail import send_mail
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from applications.models import Notification, IdeaApplication, TeamApplication
from .models import IdeaPost, Industry, TeamMember, Team
from .post_serializers import PostSerializer, IndustrySerializer, TeamSerializer, PublicPostSerializer

def send_notification(user, message, subject="New notification - MakeItHappen"):
    Notification.objects.create(user=user, message=message)
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )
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
    
    
    # Security: Only admins can create UVT collective projects
    data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
    if role != 'admin':
        # Force is_uvt_collective to False for non-admins
        if 'is_uvt_collective' in data:
            data['is_uvt_collective'] = False
    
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
            
    # Parse uvt_restrictions if it's a string (e.g. from FormData)
    if 'uvt_restrictions' in data and isinstance(data['uvt_restrictions'], str):
        try:
            import json
            data['uvt_restrictions'] = json.loads(data['uvt_restrictions'])
        except ValueError:
            pass # Let serializer handle the error or use default

    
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
            mesaj = f"Your UVT collective project '{post.nume}' has been created successfully! It will be visible only in the UVT Projects tab for West University of Timisoara students."
        else:
            mesaj = f"Your idea '{post.nume}' has been created successfully and has been submitted for processing! You will be able to see it in your projects list shortly!"
        
        # If delegate, add info about who posted it
        if role == 'delegate' and post.posted_on_behalf_of:
            delegate_name = f"{request.user.first_name} {request.user.last_name}".strip() or request.user.username
            mesaj += f"\n\n(Posted on your behalf by: {delegate_name})"
        
        # Send notification to the represented person (not the delegate)
        send_notification(notification_recipient, mesaj)
        
        return Response({'message': 'Post created successfully!', 'post': PostSerializer(post).data}, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_posts(request):
    if request.user.profile.role != "admin":
        return Response({"error": "Only admins can access all posts."}, status=status.HTTP_403_FORBIDDEN)
    posts = IdeaPost.objects.all().order_by("id")
    serializer = PostSerializer(posts, many=True)
    return Response(serializer.data)

@api_view(['GET'])
def get_public_posts(request):
    posts = IdeaPost.objects.filter(enable_disable=True, is_uvt_collective=False).order_by("id")
    serializer = PublicPostSerializer(posts, many=True)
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
    
    # Admins can always access
    is_admin = profile and profile.role == 'admin'
    
    # Check if user is from UVT
    is_uvt_student = (
        profile and 
        profile.university and 
        'west university' in profile.university.lower() or
        (user.email and user.email.endswith('@e-uvt.ro'))
    )
    
    if not is_uvt_student and not is_admin:
        return Response(
            {"error": "This section is exclusively for students from West University of Timisoara."},
            status=status.HTTP_403_FORBIDDEN
        )
    
    posts = IdeaPost.objects.filter(enable_disable=True, is_uvt_collective=True).order_by("-created_at")

    # If admin, return all
    if is_admin:
        serializer = PublicPostSerializer(posts, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # Filter for students
    filtered_posts = []
    user_faculty = profile.faculty.strip().lower() if profile.faculty else ""
    user_specialization = profile.specialization.strip().lower() if profile.specialization else ""
    user_study_type = (profile.study_type or '').strip().lower()
    user_year = (profile.study_year or '').strip() if getattr(profile, 'study_year', None) else ''

    for post in posts:
        # If no restrictions are defined, assume it's open to all UVT students
        if not post.uvt_restrictions:
            filtered_posts.append(post)
            continue

        is_eligible = False
        for restriction in post.uvt_restrictions:
            res_faculty = restriction.get('faculty', '').strip().lower()
            if not res_faculty or user_faculty != res_faculty:
                continue
            res_study_type = (restriction.get('study_type') or '').strip().lower()
            if res_study_type and user_study_type != res_study_type:
                continue
            res_years = restriction.get('years') or []
            if res_years and (not user_year or str(user_year).strip() not in [str(y).strip() for y in res_years]):
                continue
            res_specs = [s.strip().lower() for s in restriction.get('specializations', [])]
            if not res_specs:
                is_eligible = True
                break
            if user_specialization in res_specs:
                is_eligible = True
                break

        if is_eligible:
            filtered_posts.append(post)

    serializer = PublicPostSerializer(filtered_posts, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)

def _can_delete_post(user, post):
    """User can delete if they are the actual creator (post.user), the initiator (posted_on_behalf_of), or admin."""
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
        send_mail(
            subject='Project Deletion Confirmation Code',
            message=f"Hello {request.user.username},\n\nYou have requested to delete project: {post.nume}\n\nYour confirmation code is: {code}\n\nThis code is valid for 2 minutes.\n\nIf you did not request this action, please ignore this email.\n\nBest regards,\nMakeItHappen Team",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[request.user.email],
            fail_silently=False,
        )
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

@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_post(request, post_id):
    post = get_object_or_404(IdeaPost, id=post_id)
    profile = request.user.profile
    is_admin = profile.role == "admin"
    is_actual_poster = post.user == request.user
    is_initiator_on_behalf = post.posted_on_behalf_of_id and post.posted_on_behalf_of == request.user
    if not is_admin and not is_actual_poster and not is_initiator_on_behalf:
        return Response({"error": "You do not have permission to update this post."}, status=status.HTTP_403_FORBIDDEN)
    
    # Check edit rate limit for non-admins (1 edit per day)
    if not is_admin and post.last_edited_at:
        time_since_edit = timezone.now() - post.last_edited_at
        if time_since_edit < timedelta(days=1):
            hours_remaining = 24 - (time_since_edit.total_seconds() / 3600)
            return Response({
                "error": f"You can only edit your project once per day. Please wait {int(hours_remaining)} hours before editing again.",
                "hours_remaining": hours_remaining
            }, status=status.HTTP_429_TOO_MANY_REQUESTS)
    
    # Allow editing is_uvt_collective and uvt_restrictions when post is already UVT collective or user is admin
    data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
    if not is_admin and not post.is_uvt_collective:
        # Non-admin cannot turn a non-UVT post into UVT collective
        if data.get('is_uvt_collective'):
            data['is_uvt_collective'] = False
            if 'uvt_restrictions' in data:
                data['uvt_restrictions'] = []
    # Parse uvt_restrictions if sent as string (e.g. FormData)
    if 'uvt_restrictions' in data and isinstance(data.get('uvt_restrictions'), str):
        try:
            import json
            data['uvt_restrictions'] = json.loads(data['uvt_restrictions'])
        except (ValueError, TypeError):
            pass
    serializer = PostSerializer(post, data=data, partial=True)
    if serializer.is_valid():
        serializer.save()
        # Update last_edited_at for non-admins
        if not is_admin:
            post.last_edited_at = timezone.now()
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
    serializer = PostSerializer(posts, many=True)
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
