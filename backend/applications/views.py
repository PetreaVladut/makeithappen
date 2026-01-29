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
from backend import settings
from posts.views import send_notification
from posts.models import TeamMember, Team
from authmain.models import UserProfile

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
    """Endpoint to check if user profile is complete"""
    is_complete, missing_fields = check_profile_complete(request.user)
    return Response({
        "is_complete": is_complete,
        "missing_fields": missing_fields
    })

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
    idea = get_object_or_404(IdeaPost, id=idea_id)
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
    
    # Check if this is a UVT collective project - only UVT students can apply
    if idea.is_uvt_collective:
        profile = getattr(request.user, 'profile', None)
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
            
        # Check faculty restrictions
        if idea.uvt_restrictions:
            user_faculty = profile.faculty
            user_spec = profile.specialization
            
            allowed = False
            for restriction in idea.uvt_restrictions:
                # Check faculty match (case-insensitive)
                r_faculty = restriction.get('faculty', '')
                if user_faculty and r_faculty and user_faculty.lower() == r_faculty.lower():
                    # If faculty matches, check specializations
                    allowed_specs = [s.lower() for s in restriction.get('specializations', [])]
                    if not allowed_specs or (user_spec and user_spec.lower() in allowed_specs):
                        allowed = True
                        break
            
            if not allowed:
                 return Response({
                    "error": "This project is restricted to specific faculties or specializations.",
                    "details": f"Your faculty '{user_faculty}' or specialization '{user_spec}' is not eligible for this project."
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
    # Only admin or project owner can view applicants
    if request.user.profile.role != 'admin' and idea.user != request.user:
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
    idea = get_object_or_404(IdeaPost, id=idea_id)
    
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
    
    # Check if this is a UVT collective project - only UVT students can apply
    if idea.is_uvt_collective:
        profile = getattr(request.user, 'profile', None)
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
            
        # Check faculty restrictions
        if idea.uvt_restrictions:
            user_faculty = profile.faculty
            user_spec = profile.specialization
            
            allowed = False
            for restriction in idea.uvt_restrictions:
                # Check faculty match (case-insensitive)
                r_faculty = restriction.get('faculty', '')
                if user_faculty and r_faculty and user_faculty.lower() == r_faculty.lower():
                    # If faculty matches, check specializations
                    allowed_specs = [s.lower() for s in restriction.get('specializations', [])]
                    if not allowed_specs or (user_spec and user_spec.lower() in allowed_specs):
                        allowed = True
                        break
            
            if not allowed:
                 return Response({
                    "error": "This project is restricted to specific faculties or specializations.",
                    "details": f"Your faculty '{user_faculty}' or specialization '{user_spec}' is not eligible for this project."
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
    """Get all team applications for a specific idea"""
    idea = get_object_or_404(IdeaPost, id=idea_id)
    # Only admin or project owner can view team applicants
    if request.user.profile.role != 'admin' and idea.user != request.user:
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