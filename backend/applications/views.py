from django.core.mail import send_mail
from datetime import datetime
from django.shortcuts import render
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import IdeaPost, IdeaApplication, TeamApplication, Notification
from .serializers import IdeaApplicationSerializer, TeamApplicationSerializer, NotificationSerializer
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from io import BytesIO
from backend import settings
from posts.views import send_notification
from posts.models import TeamMember, Team
from authmain.models import UserProfile


def _check_uvt_eligibility(profile, idea):
    """
    Check if a user profile meets the idea's uvt_restrictions.
    Returns (allowed: bool, reason: str). reason is only set when allowed is False.
    """
    if not idea.uvt_restrictions:
        return True, ""
    if not profile:
        return False, "Profile is missing or incomplete."
    user_faculty = (profile.faculty or '').strip()
    user_spec = (profile.specialization or '').strip()
    user_study_type = (profile.study_type or '').strip()
    user_year = (profile.study_year or '').strip() if getattr(profile, 'study_year', None) else ''
    for restriction in idea.uvt_restrictions:
        if not isinstance(restriction, dict):
            continue
        r_faculty = (restriction.get('faculty') or '').strip()
        if not user_faculty or not r_faculty or user_faculty.lower() != r_faculty.lower():
            continue
        r_study_type = (restriction.get('study_type') or '').strip()
        if r_study_type and user_study_type.lower() != r_study_type.lower():
            continue
        allowed_specs = [s.strip().lower() for s in (restriction.get('specializations') or []) if isinstance(s, str)]
        if allowed_specs and (not user_spec or user_spec.lower() not in allowed_specs):
            continue
        allowed_years = restriction.get('years') or []
        if allowed_years and (not user_year or str(user_year).strip() not in [str(y).strip() for y in allowed_years]):
            continue
        return True, ""
    return False, (
        f"Faculty '{user_faculty}', study type '{user_study_type}', "
        f"specialization '{user_spec}' or year '{user_year}' does not match the project's eligibility criteria."
    )


def check_can_apply_to_uvt_idea(user, idea):
    """
    Check if user can apply to a UVT collective idea (eligibility: UVT student + faculty/email).
    Idea must be loaded with select_related('uvt_category').
    Returns (can_apply: bool, error_message: str | None). error_message is set only when can_apply is False.
    """
    if not getattr(idea, 'is_uvt_collective', False):
        return True, None
    profile = getattr(user, 'profile', None)
    if profile and profile.role == 'initiator':
        return False, "Initiators cannot apply to UVT Collective projects. You can apply to normal projects."
    is_uvt_student = (
        profile and profile.university and 'west university' in (profile.university or '').lower()
    ) or (user.email and (user.email or '').strip().lower().endswith('@e-uvt.ro'))
    if not is_uvt_student:
        return False, "This project is exclusively for students from West University of Timisoara."
    # Email in category's allowed_apply_emails → allowed regardless of faculty/spec/year
    user_email = (user.email or '').strip().lower()
    if not user_email and getattr(user, 'username', None) and '@' in (user.username or ''):
        user_email = (user.username or '').strip().lower()
    category = getattr(idea, 'uvt_category', None)
    raw_allowed = getattr(category, 'allowed_apply_emails', None) if category else None
    if isinstance(raw_allowed, list):
        cat_allowed_set = set((e or '').strip().lower() for e in raw_allowed if e)
        if user_email and user_email in cat_allowed_set:
            return True, None
    # Else check faculty/spec/year restrictions
    if not idea.uvt_restrictions:
        return True, None
    allowed, reason = _check_uvt_eligibility(profile, idea)
    if allowed:
        return True, None
    return False, (
        reason or "Your faculty, specialization or year is not eligible for this project."
    )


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
    """Endpoint to check if user profile is complete. Optional ?idea_id= to also check if user can apply to that UVT idea."""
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
        if idea and getattr(idea, 'is_uvt_collective', False):
            can_apply, reason = check_can_apply_to_uvt_idea(request.user, idea)
            payload["can_apply_to_idea"] = can_apply
            if not can_apply and reason:
                payload["can_apply_reason"] = reason
    return Response(payload)

def actualizeaza_nr_de_utilizatori(idea):
    # Count individual accepted applications
    numar_acceptati_individual = IdeaApplication.objects.filter(idea_post=idea, status='accepted').count()
    
    # Count members from accepted team applications
    numar_acceptati_echipe = 0
    team_applications_accepted = TeamApplication.objects.filter(idea_post=idea, status='accepted')
    for team_app in team_applications_accepted:
        numar_acceptati_echipe += TeamMember.objects.filter(team=team_app.team).count()
    
    # Total accepted members
    total_acceptati = numar_acceptati_individual + numar_acceptati_echipe
    IdeaPost.objects.filter(id=idea.id).update(nr_de_utilizatori=total_acceptati)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def apply_to_idea(request, idea_id):
    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
    # Initiators cannot apply to their own project; admins can apply to projects they created
    profile = getattr(request.user, 'profile', None)
    if profile and profile.role == 'initiator':
        if idea.user_id == request.user.id or (idea.posted_on_behalf_of_id and idea.posted_on_behalf_of_id == request.user.id):
            return Response({
                "error": "You cannot apply to your own project as an initiator."
            }, status=status.HTTP_403_FORBIDDEN)
    if IdeaApplication.objects.filter(user=request.user, idea_post=idea).exists():
        return Response({"error": "You have already applied to this idea."}, status=400)

    # Check if profile is complete
    is_complete, missing_fields = check_profile_complete(request.user)
    if not is_complete:
        return Response({
            "error": "Profile incomplete",
            "missing_fields": missing_fields,
            "message": "Please complete your profile before applying. Missing fields: " + ", ".join(missing_fields)
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Check UVT collective eligibility (incl. allowed_apply_emails) via shared helper
    can_apply, uvt_error = check_can_apply_to_uvt_idea(request.user, idea)
    if not can_apply and uvt_error:
        return Response({
            "error": uvt_error,
            "details": uvt_error,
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
    application = IdeaApplication.objects.create(user=request.user, idea_post=idea, answers=answers)
    serializer = IdeaApplicationSerializer(application)
    send_notification(application.user, f"You have successfully applied to the project: '{idea.nume}'")
    # Notify the project initiator about the new application
    applicant_name = f"{request.user.first_name} {request.user.last_name}".strip() or request.user.username
    send_notification(
        idea.user, 
        f"New application received! {applicant_name} ({request.user.username}) has applied to your project: '{idea.nume}'. Review their application in your dashboard.",
        subject=f"New Application - {idea.nume}"
    )
    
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

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_applied_ideas(request):
    # Get individual applications
    applications = IdeaApplication.objects.filter(user=request.user)
    data = [
        {
            "idea_id": app.idea_post.id,
            "status": app.status,
            "applied_at": app.applied_at,
            "application_type": "individual",
        }
        for app in applications
    ]
    
    # Get team applications if user is part of a team
    try:
        team_member = TeamMember.objects.select_related('team').get(user=request.user)
        team_applications = TeamApplication.objects.filter(team=team_member.team)
        for app in team_applications:
            data.append({
                "idea_id": app.idea_post.id,
                "status": app.status,
                "applied_at": app.applied_at,
                "application_type": "team",
                "team_name": team_member.team.name,
            })
    except TeamMember.DoesNotExist:
        pass  # User is not part of a team
    
    return Response({"applications": data})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def accept_applicant(request, idea_id, applicant_id):
    idea = get_object_or_404(IdeaPost, id=idea_id)
    # Only admin or project owner can accept applicants
    if request.user.profile.role != 'admin' and idea.user != request.user:
        return Response({"error": "You do not have permission to modify this idea."}, status=403)
    application = get_object_or_404(IdeaApplication, idea_post=idea, user__id=applicant_id)
    application.status = 'accepted'
    application.save()
    actualizeaza_nr_de_utilizatori(idea)
    send_notification(application.user, f"You have been accepted to the project: '{idea.nume}'")
    return Response({"message": f"Applicant {application.user.username} has been accepted."})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def reject_applicant(request, idea_id, applicant_id):
    idea = get_object_or_404(IdeaPost, id=idea_id)
    # Only admin or project owner can reject applicants
    if request.user.profile.role != 'admin' and idea.user != request.user:
        return Response({"error": "You do not have permission to modify this idea."}, status=403)
    application = get_object_or_404(IdeaApplication, idea_post=idea, user__id=applicant_id)
    application.status = 'rejected'
    application.save()
    actualizeaza_nr_de_utilizatori(idea)
    send_notification(application.user, f"You have been rejected from the project: '{idea.nume}'")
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
    idea = get_object_or_404(IdeaPost.objects.select_related('uvt_category'), id=idea_id)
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
    
    # Check if profile is complete
    is_complete, missing_fields = check_profile_complete(request.user)
    if not is_complete:
        return Response({
            "error": "Profile incomplete",
            "missing_fields": missing_fields,
            "message": "Please complete your profile before applying. Missing fields: " + ", ".join(missing_fields)
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Check if this is a UVT collective project - initiators cannot apply; only UVT students can
    if idea.is_uvt_collective:
        profile = getattr(request.user, 'profile', None)
        if profile and profile.role == 'initiator':
            return Response({
                "error": "Initiators cannot apply to UVT Collective projects. You can apply to normal projects."
            }, status=status.HTTP_403_FORBIDDEN)
        is_uvt_student = (
            profile and 
            profile.university and 
            'west university' in profile.university.lower() or
            (request.user.email and request.user.email.endswith('@e-uvt.ro'))
        )
        if not is_uvt_student:
            return Response({
                "error": "This project is exclusively for students from West University of Timisoara."
            }, status=status.HTTP_403_FORBIDDEN)
            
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
    
    # Check if team already applied
    if TeamApplication.objects.filter(team=team, idea_post=idea).exists():
        return Response({"error": "Your team has already applied to this idea."}, status=400)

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
    
    # Create team application
    answers = request.data.get('answers', [])
    application = TeamApplication.objects.create(
        team=team,
        idea_post=idea,
        applied_by=request.user,
        answers=answers
    )
    
    # Notify all team members
    team_members = TeamMember.objects.filter(team=team).select_related('user')
    for member in team_members:
        send_notification(
            member.user, 
            f"Your team '{team.name}' has applied to the project: '{idea.nume}'"
        )
    
    # Notify idea owner
    team_leader = TeamMember.objects.filter(team=team, is_leader=True).first()
    leader_name = f"{team_leader.user.first_name} {team_leader.user.last_name}".strip() if team_leader else team.name
    send_notification(
        idea.user,
        f"New team application received! Team '{team.name}' (led by {leader_name}) has applied to your project: '{idea.nume}'. Review their application in your dashboard.",
        subject=f"New Team Application - {idea.nume}"
    )
    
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
    idea = get_object_or_404(IdeaPost, id=idea_id)
    # Only admin or project owner can accept teams
    if request.user.profile.role != 'admin' and idea.user != request.user:
        return Response({"error": "You do not have permission to modify this idea."}, status=403)
    
    application = get_object_or_404(TeamApplication, idea_post=idea, team__id=team_id)
    application.status = 'accepted'
    application.save()
    
    # Update the number of users (count team members as accepted users)
    team_members_count = TeamMember.objects.filter(team=application.team).count()
    actualizeaza_nr_de_utilizatori(idea)
    
    # Notify all team members
    team_members = TeamMember.objects.filter(team=application.team).select_related('user')
    for member in team_members:
        send_notification(
            member.user,
            f"Your team '{application.team.name}' has been accepted to the project: '{idea.nume}'"
        )
    
    return Response({"message": f"Team {application.team.name} has been accepted."})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def reject_team_applicant(request, idea_id, team_id):
    """Reject a team application"""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    # Only admin or project owner can reject teams
    if request.user.profile.role != 'admin' and idea.user != request.user:
        return Response({"error": "You do not have permission to modify this idea."}, status=403)
    
    application = get_object_or_404(TeamApplication, idea_post=idea, team__id=team_id)
    application.status = 'rejected'
    application.save()
    
    actualizeaza_nr_de_utilizatori(idea)
    
    # Notify all team members
    team_members = TeamMember.objects.filter(team=application.team).select_related('user')
    for member in team_members:
        send_notification(
            member.user,
            f"Your team '{application.team.name}' has been rejected from the project: '{idea.nume}'"
        )
    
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
    """Check if user has already applied to this idea (individually or as a team)"""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    
    # Check individual application
    has_individual_application = IdeaApplication.objects.filter(
        user=request.user, 
        idea_post=idea
    ).exists()
    
    # Check team application
    has_team_application = False
    team_application_status = None
    try:
        team_member = TeamMember.objects.select_related('team').get(user=request.user)
        team_app = TeamApplication.objects.filter(
            team=team_member.team, 
            idea_post=idea
        ).first()
        if team_app:
            has_team_application = True
            team_application_status = team_app.status
    except TeamMember.DoesNotExist:
        pass
    
    return Response({
        "has_individual_application": has_individual_application,
        "has_team_application": has_team_application,
        "team_application_status": team_application_status,
        "has_any_application": has_individual_application or has_team_application
    })

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_individual_application(request, idea_id, applicant_id):
    """Delete an individual application (admin only)"""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    
    # Check if user is admin or the idea owner
    if request.user.profile.role != 'admin' and idea.user != request.user:
        return Response({"error": "You do not have permission to delete this application."}, status=403)
    
    try:
        application = IdeaApplication.objects.get(idea_post=idea, user__id=applicant_id)
        applicant_username = application.user.username
        application.delete()
        
        # Update counts
        actualizeaza_nr_de_utilizatori(idea)
        
        return Response({
            "message": f"Application from {applicant_username} has been deleted successfully."
        }, status=200)
    except IdeaApplication.DoesNotExist:
        return Response({"error": "Application not found."}, status=404)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_team_application(request, idea_id, team_id):
    """Delete a team application (admin only)"""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    
    # Check if user is admin or the idea owner
    if request.user.profile.role != 'admin' and idea.user != request.user:
        return Response({"error": "You do not have permission to delete this application."}, status=403)
    
    try:
        application = TeamApplication.objects.get(idea_post=idea, team__id=team_id)
        team_name = application.team.name
        application.delete()
        
        # Update counts
        actualizeaza_nr_de_utilizatori(idea)
        
        return Response({
            "message": f"Team application from {team_name} has been deleted successfully."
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
        
        # Only allow withdrawal if status is pending
        if application.status != 'pending':
            return Response({"error": "You cannot withdraw an application that has already been processed."}, status=400)
        
        application.delete()
        actualizeaza_nr_de_utilizatori(idea)
        
        send_notification(request.user, f"You have withdrawn your application from the project: '{idea.nume}'")
        
        return Response({"message": "Your application has been withdrawn successfully."}, status=200)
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
        
        # Only allow withdrawal if status is pending
        if application.status != 'pending':
            return Response({"error": "You cannot withdraw an application that has already been processed."}, status=400)
        
        team_name = team.name
        application.delete()
        actualizeaza_nr_de_utilizatori(idea)
        
        # Notify all team members
        team_members = TeamMember.objects.filter(team=team).select_related('user')
        for member in team_members:
            send_notification(
                member.user,
                f"Team '{team_name}' application to project '{idea.nume}' has been withdrawn."
            )
        
        return Response({"message": f"Team {team_name} application has been withdrawn successfully."}, status=200)
    except TeamApplication.DoesNotExist:
        return Response({"error": "Your team does not have an application for this idea."}, status=404)


def _can_view_applicants(idea, user):
    """Admin, sub-admin, actual poster (idea.user), or initiator (posted_on_behalf_of) can view applicants."""
    if getattr(user, 'profile', None) and user.profile.role in ('admin', 'sub_admin'):
        return True
    if idea.user == user:
        return True
    if getattr(idea, 'posted_on_behalf_of_id', None) and idea.posted_on_behalf_of_id and idea.posted_on_behalf_of == user:
        return True
    return False


def _participant_row(user, include_academic, application_type='individual', team_name=None, participant_status='accepted'):
    """Build a dict of participant fields for Excel. include_academic=True for UVT collective (full data). participant_status: accepted, rejected, pending."""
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
        row['Faculty'] = profile.faculty or ''
        row['Study type'] = profile.study_type or ''
        row['Study program'] = profile.study_program or ''
        row['Specialization'] = profile.specialization or ''
        row['Study year'] = profile.study_year or ''
    return row


def _get_all_participants_for_idea(idea, include_academic):
    """Return list of participant row dicts for all individual + team applicants (accepted, rejected, pending) with Status."""
    rows = []
    for app in IdeaApplication.objects.filter(idea_post=idea).select_related('user', 'user__profile'):
        rows.append(_participant_row(app.user, include_academic, 'individual', None, app.status))
    for team_app in TeamApplication.objects.filter(idea_post=idea).select_related('team'):
        members = TeamMember.objects.filter(team=team_app.team).select_related('user', 'user__profile')
        for m in members:
            rows.append(_participant_row(m.user, include_academic, 'team', team_app.team.name, team_app.status))
    return rows


def _get_accepted_participants_for_idea(idea, include_academic):
    """Return list of participant row dicts for accepted individual + team members (includes Status)."""
    rows = []
    for app in IdeaApplication.objects.filter(idea_post=idea, status='accepted').select_related('user', 'user__profile'):
        rows.append(_participant_row(app.user, include_academic, 'individual', None, 'accepted'))
    for team_app in TeamApplication.objects.filter(idea_post=idea, status='accepted').select_related('team'):
        members = TeamMember.objects.filter(team=team_app.team).select_related('user', 'user__profile')
        for m in members:
            rows.append(_participant_row(m.user, include_academic, 'team', team_app.team.name, 'accepted'))
    return rows


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def accepted_participants_export(request, idea_id):
    """Download Excel of all participants (accepted, rejected, pending) with Status. Full data for UVT collective, restricted for basic."""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    if not _can_view_applicants(idea, request.user):
        return Response({'error': 'You are not authorized to export participants for this project.'}, status=403)
    include_academic = getattr(idea, 'is_uvt_collective', False)
    rows = _get_all_participants_for_idea(idea, include_academic)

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
    if getattr(request.user, 'profile', None) and request.user.profile.role not in ('admin', 'sub_admin'):
        return Response({'error': 'Only administrators can export all collective projects.'}, status=403)

    collective = IdeaPost.objects.filter(is_uvt_collective=True).order_by('id')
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