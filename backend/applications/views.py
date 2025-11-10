from django.core.mail import send_mail
from django.shortcuts import render
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import IdeaPost, IdeaApplication, Notification
from .serializers import IdeaApplicationSerializer, NotificationSerializer
from django.shortcuts import get_object_or_404

from backend import settings

def actualizeaza_nr_de_utilizatori(idea):
    numar_acceptati = IdeaApplication.objects.filter(idea_post=idea, status='accepted').count()
    IdeaPost.objects.filter(id=idea.id).update(nr_de_utilizatori=numar_acceptati)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def apply_to_idea(request, idea_id):
    idea = get_object_or_404(IdeaPost, id=idea_id)

    if IdeaApplication.objects.filter(user=request.user, idea_post=idea).exists():
        return Response(
            {"error": "Ai aplicat deja la această idee."},
            status=400
        )

    application = IdeaApplication.objects.create(user=request.user, idea_post=idea)
    serializer = IdeaApplicationSerializer(application)
    return Response(serializer.data, status=201)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_applicants_for_idea(request, idea_id):
    idea = get_object_or_404(IdeaPost, id=idea_id)

    if idea.user != request.user:
        return Response({'error': 'You are not authorized to view applicants for this idea.'}, status=403)

    applications = IdeaApplication.objects.filter(idea_post=idea)
    serializer = IdeaApplicationSerializer(applications, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_applied_ideas(request):
    applications = IdeaApplication.objects.filter(user=request.user)
    data = [
        {
            "idea_id": app.idea_post.id,
            "status": app.status,
            "applied_at": app.applied_at,
        }
        for app in applications
    ]
    return Response({"applications": data})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def accept_applicant(request, idea_id, applicant_id):
    idea = get_object_or_404(IdeaPost, id=idea_id)

    # Verifică dacă user-ul curent este autorul ideii
    if idea.user != request.user:
        return Response({"error": "Nu ai permisiunea de a modifica această idee."}, status=403)

    application = get_object_or_404(IdeaApplication, idea_post=idea, user__id=applicant_id)

    application.status = 'accepted'
    application.save()

    actualizeaza_nr_de_utilizatori(idea)

    trimite_email_utilizatorului(application.user, f"Ai fost acceptat la proiectul: '{idea.nume}'")
    Notification.objects.create(
        user=application.user,
        message=f"Ai fost acceptat la proiectul: '{idea.nume}'"
    )
    return Response({"message": f"Aplicantul {application.user.username} a fost acceptat."})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def reject_applicant(request, idea_id, applicant_id):
    idea = get_object_or_404(IdeaPost, id=idea_id)

    if idea.user != request.user:
        return Response({"error": "Nu ai permisiunea de a modifica această idee."}, status=403)

    application = get_object_or_404(IdeaApplication, idea_post=idea, user__id=applicant_id)

    application.status = 'rejected'
    application.save()

    actualizeaza_nr_de_utilizatori(idea)

    Notification.objects.create(
        user=application.user,
        message=f"Ai fost respins la proiectul: '{idea.nume}'"
    )
    trimite_email_utilizatorului(application.user, f"Ai fost respins la proiectul: '{idea.nume}'")
    return Response({"message": f"Aplicantul {application.user.username} a fost respins."})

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
        notif.save()
        return Response({'message': 'Notification marked as read'})
    except Notification.DoesNotExist:
        return Response({'error': 'Notification not found'}, status=404)

def trimite_email_utilizatorului(user, mesaj):
    send_mail(
        subject='New notification - MakeItHappen',
        message=mesaj,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
