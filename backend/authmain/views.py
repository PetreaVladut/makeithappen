import logging
import os
import uuid

from django.conf import settings
from django.core.cache import cache
from django.core.files.base import ContentFile
from google.oauth2 import id_token
from rest_framework.permissions import IsAuthenticated
from google.auth.transport.requests import Request
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.parsers import MultiPartParser
from django.contrib.auth import get_user_model
import requests

from .models import UserProfile
from .permissions import IsAdmin
from .serializers import CreateUserSerializer, UserSerializer, LoginSerializer, PublicUserProfileSerializer

from jose.exceptions import JWTError, ExpiredSignatureError
from jose import jwt
from urllib.request import urlopen
import json, ssl

User = get_user_model()

class UploadCVView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]

    def post(self, request):
        file = request.FILES.get("cv")
        if not file:
            return Response({"detail": "No file provided."}, status=400)

        if not file.name.lower().endswith(".pdf"):
            return Response({"detail": "Only PDF files are allowed."}, status=400)

        profile = request.user.profile

        if profile.cv:
            old_cv_path = profile.cv.path
            if os.path.isfile(old_cv_path):
                os.remove(old_cv_path)

        new_filename = f"{uuid.uuid4()}.pdf"
        new_file = ContentFile(file.read())
        profile.cv.save(new_filename, new_file, save=True)

        return Response({
            "detail": "CV uploaded successfully.",
            "cv_url": profile.cv.url
        })

class MicrosoftLoginView(APIView):
    def post(self, request):
        token = request.data.get("token")
        if not token:
            return Response({"detail": "No ID token provided"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            keys_url = "https://login.microsoftonline.com/common/discovery/v2.0/keys"
            with urlopen(keys_url) as response:
                jwks = json.load(response)

            unverified_header = jwt.get_unverified_header(token)
            key = next((k for k in jwks["keys"] if k["kid"] == unverified_header["kid"]), None)

            if key is None:
                return Response({"detail": "Public key not found"}, status=400)

            decoded = jwt.decode(
                token,
                key,
                algorithms=["RS256"],
                options={"verify_aud": False}
            )

            email = decoded.get("email") or decoded.get("preferred_username")
            first_name = decoded.get("given_name", "")
            last_name = decoded.get("family_name", "")

            if not email:
                return Response({"detail": "Email not found in token."}, status=400)

            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "username": email.split("@")[0],
                    "first_name": first_name,
                    "last_name": last_name,
                },
            )

            refresh = RefreshToken.for_user(user)

            # Log activity
            from authmain.models import ActivityLog
            action_type = 'microsoft_login'
            description = f"{user.username} logged in via Microsoft" + (" (new user)" if created else "")
            ActivityLog.objects.create(
                user=user,
                action=action_type,
                description=description,
                ip_address=request.META.get('REMOTE_ADDR'),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                method='POST',
                path=request.path,
                status_code=200,
                request_data={'note': 'Microsoft OAuth login'},
            )

            return Response({
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "new_user": created,
            })

        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class GoogleLoginView(APIView):
    def post(self, request):
        access_token = request.data.get("token")
        if not access_token:
            return Response({"detail": "No access token provided"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user_info_res = requests.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {access_token}"}
            )

            if not user_info_res.ok:
                return Response({"detail": "Failed to fetch user info from Google."},
                                status=user_info_res.status_code)

            user_info = user_info_res.json()
            email = user_info.get("email")
            first_name = user_info.get("given_name", "")
            last_name = user_info.get("family_name", "")

            if not email:
                return Response({"detail": "Email not found in user info."}, status=status.HTTP_400_BAD_REQUEST)

            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "username": email.split("@")[0] + "_g",
                    "first_name": first_name,
                    "last_name": last_name
                }
            )

            refresh = RefreshToken.for_user(user)

            # Log activity
            from authmain.models import ActivityLog
            action_type = 'google_login'
            description = f"{user.username} logged in via Google" + (" (new user)" if created else "")
            ActivityLog.objects.create(
                user=user,
                action=action_type,
                description=description,
                ip_address=request.META.get('REMOTE_ADDR'),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                method='POST',
                path=request.path,
                status_code=200,
                request_data={'note': 'Google OAuth login'},
            )

            return Response({
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "new_user": created
            })

        except Exception as e:
            return Response({
                "detail": "Authentication failed.",
                "error": str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class UvtLoginView(APIView):
    def post(self, request):
        token = request.data.get("token")
        if not token:
            return Response({"detail": "No ID token provided"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            ssl_context = ssl.create_default_context()
            ssl_context.check_hostname = False
            ssl_context.verify_mode = ssl.CERT_NONE
            jwks_url = "https://aai.e-uvt.ro/realms/euvt/protocol/openid-connect/certs"
            jwks = json.loads(urlopen(jwks_url, context=ssl_context).read())

            unverified_header = jwt.get_unverified_header(token)
            rsa_key = {}
            for key in jwks["keys"]:
                if key["kid"] == unverified_header["kid"]:
                    rsa_key = {
                        "kty": key["kty"],
                        "kid": key["kid"],
                        "use": key["use"],
                        "n": key["n"],
                        "e": key["e"]
                    }

            if not rsa_key:
                return Response({"detail": "Public key not found."}, status=status.HTTP_400_BAD_REQUEST)

            payload = jwt.decode(
                token,
                rsa_key,
                algorithms=["RS256"],
                audience="makeithappen",
                issuer="https://aai.e-uvt.ro/realms/euvt",
                options={
                    "verify_at_hash": False
                }
            )

            email = payload.get("email") or payload.get("eduPersonPrincipalName")
            first_name = payload.get("givenName", "")
            last_name = payload.get("sn", "")
            faculty = ""
            university = "West University of Timisoara"
            
            # Determine position based on email pattern
            # Students: prenume.numeXX@e-uvt.ro (XX = birth year, e.g., 04 for 2004)
            # Staff: prenume.nume@e-uvt.ro (no digits before @)
            import re
            if email and email.endswith("@e-uvt.ro"):
                email_local = email.split("@")[0]
                # Check if email ends with 2 digits before @ (student pattern)
                if re.match(r'.*\.\w+\d{2}$', email_local):
                    position = "Student"
                else:
                    position = "UVT Staff"
            else:
                position = "Student"  # Default for non-UVT emails

            if not email:
                return Response({"detail": "Email missing from token"}, status=status.HTTP_400_BAD_REQUEST)

            username = email.split("@")[0]

            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "username": username + "_euvt",
                    "first_name": first_name,
                    "last_name": last_name,
                }
            )

            profile, _ = UserProfile.objects.get_or_create(user=user)
            profile.faculty = faculty
            profile.university = university
            profile.position = position
            profile.save()

            refresh = RefreshToken.for_user(user)

            # Log activity
            from authmain.models import ActivityLog
            action_type = 'uvt_login'
            description = f"{user.username} logged in via e-UVT" + (" (new user)" if created else "")
            ActivityLog.objects.create(
                user=user,
                action=action_type,
                description=description,
                ip_address=request.META.get('REMOTE_ADDR'),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                method='POST',
                path=request.path,
                status_code=200,
                request_data={'note': 'e-UVT OAuth login'},
            )

            return Response({
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "new_user": created
            })

        except ExpiredSignatureError:
            return Response({"detail": "Token has expired."}, status=status.HTTP_401_UNAUTHORIZED)

        except JWTError as e:
            return Response({
                "detail": "Invalid token.",
                "error": str(e)
            }, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            return Response({
                "detail": "Authentication failed.",
                "error": str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

logger = logging.getLogger(__name__)

def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
        'role': user.profile.role
    }

class RegisterView(APIView):
    def post(self, request):
        print(request.data)  # Debug log
        recaptcha_token = request.data.get('recaptcha')
        if not recaptcha_token:
            return Response({'detail': 'reCAPTCHA is required.'}, status=status.HTTP_400_BAD_REQUEST)

        recaptcha_response = requests.post(
            'https://www.google.com/recaptcha/api/siteverify',
            data={
                'secret': settings.RECAPTCHA_SECRET_KEY,
                'response': recaptcha_token
            }
        )

        result = recaptcha_response.json()
        if not result.get('success'):
            return Response({'detail': 'Invalid reCAPTCHA. Please try again.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = CreateUserSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            
            # Log registration activity
            from authmain.models import ActivityLog
            ActivityLog.objects.create(
                user=user,
                action='register',
                description=f"New user registered: {user.username}",
                ip_address=request.META.get('REMOTE_ADDR'),
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                method='POST',
                path=request.path,
                status_code=201,
                request_data={'note': 'User registration (sensitive data redacted)'},
            )
            
            return Response(get_tokens_for_user(user), status=status.HTTP_201_CREATED)

        print("Serializer errors:", serializer.errors)

        return Response({
            **serializer.errors,
            "detail": "Registration failed. Please correct the errors and try again."
        }, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    def post(self, request):
        username = request.data.get("username") or ''
        ip = request.META.get("REMOTE_ADDR")  # pentru localhost

        # pentru reverse proxy - nginx - varianta prod
        # ip = request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR", "unknown")).split(",")[0].strip()
        cache_key = f"failed_login_{username}_{ip}"
        failed_attempts = cache.get(cache_key, 0)
        captcha_required = failed_attempts >= 3

        if captcha_required:
            recaptcha_token = request.data.get('recaptcha')
            if not recaptcha_token:
                return Response({
                    'detail': 'reCAPTCHA is required.',
                    'captcha_required': True
                }, status=status.HTTP_400_BAD_REQUEST)

            recaptcha_response = requests.post(
                'https://www.google.com/recaptcha/api/siteverify',
                data={
                    'secret': settings.RECAPTCHA_SECRET_KEY,
                    'response': recaptcha_token
                }
            )

            result = recaptcha_response.json()
            if not result.get('success'):
                return Response({
                    'detail': 'Invalid reCAPTCHA. Please try again.',
                    'captcha_required': True
                }, status=status.HTTP_400_BAD_REQUEST)

        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data
            cache.delete(cache_key)
            
            # Log login activity
            from authmain.models import ActivityLog
            ActivityLog.objects.create(
                user=user,
                action='login',
                description=f"{user.username} logged in",
                ip_address=ip,
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                method='POST',
                path=request.path,
                status_code=200,
                request_data={'note': 'User login (credentials redacted)'},
            )
            
            return Response(get_tokens_for_user(user), status=status.HTTP_200_OK)

        failed_attempts += 1
        cache.set(cache_key, failed_attempts, timeout=60)  # 1 min cooldown

        logger.warning(f"Failed login attempt for user '{username}' from IP {ip}, total attempts: {failed_attempts}")

        return Response({
            "detail": "Invalid username or password.",
            "captcha_required": failed_attempts >= 3
        }, status=status.HTTP_401_UNAUTHORIZED)


class OnlyAdminView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        return Response({"message": "Hello Admin!"})

class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        profile = request.user.profile
        faculty = request.data.get('faculty')
        university = request.data.get('university')
        phone = request.data.get('phone')
        position = request.data.get('position')

        if faculty is not None:
            profile.faculty = faculty
        if university is not None:
            profile.university = university
        if phone is not None:
            profile.phone = phone
        if position is not None:
            profile.position = position
        
        profile.save()
        
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

class UserPublicProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):
        try:
            user = User.objects.get(id=user_id)
            serializer = PublicUserProfileSerializer(user)
            return Response(serializer.data)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Log logout activity
        from authmain.models import ActivityLog
        ActivityLog.objects.create(
            user=request.user,
            action='logout',
            description=f"{request.user.username} logged out",
            ip_address=request.META.get('REMOTE_ADDR'),
            user_agent=request.META.get('HTTP_USER_AGENT', ''),
            method='POST',
            path=request.path,
            status_code=200,
            request_data={'note': 'User logout'},
        )
        
        return Response({"message": "Logout successful"}, status=status.HTTP_200_OK)


class AllUsersView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        users = User.objects.all().select_related('profile').order_by('-date_joined')
        data = []
        for user in users:
            profile = getattr(user, 'profile', None)
            data.append({
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'date_joined': user.date_joined.isoformat(),
                'last_login': user.last_login.isoformat() if user.last_login else None,
                'is_active': user.is_active,
                'role': profile.role if profile else None,
                'faculty': profile.faculty if profile else None,
                'university': profile.university if profile else None,
                'phone': profile.phone if profile else None,
                'has_cv': bool(profile.cv) if profile else False,
                'cv_url': profile.cv.url if profile and profile.cv else None,
            })
        return Response(data)
    
    def patch(self, request, user_id):
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        
        profile = user.profile
        
        # Update role if provided
        new_role = request.data.get('role')
        if new_role and new_role in ['student', 'admin', 'initiator']:
            profile.role = new_role
            profile.save()
        
        # Update is_active if provided
        is_active = request.data.get('is_active')
        if is_active is not None:
            user.is_active = is_active
            user.save()
        
        return Response({"detail": "User updated successfully."})

class ActivityLogsView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        """
        Get activity logs for admin dashboard
        Supports pagination and filtering
        """
        from authmain.models import ActivityLog
        from django.utils import timezone
        from datetime import timedelta

        # Get query parameters
        limit = int(request.query_params.get('limit', 100))
        offset = int(request.query_params.get('offset', 0))
        action = request.query_params.get('action', None)
        user_id = request.query_params.get('user_id', None)
        days = int(request.query_params.get('days', 30))  # Default last 30 days

        # Build queryset
        queryset = ActivityLog.objects.all()

        # Filter by date range
        if days:
            date_threshold = timezone.now() - timedelta(days=days)
            queryset = queryset.filter(created_at__gte=date_threshold)

        # Filter by action
        if action:
            queryset = queryset.filter(action=action)

        # Filter by user
        if user_id:
            queryset = queryset.filter(user_id=user_id)

        # Order by oldest first (so newest appear at bottom when displayed)
        queryset = queryset.order_by('created_at')

        # Get total count
        total_count = queryset.count()

        # Apply pagination
        logs = queryset[offset:offset + limit]

        # Serialize data
        data = []
        for log in logs:
            data.append({
                'id': log.id,
                'user': {
                    'id': log.user.id if log.user else None,
                    'username': log.user.username if log.user else 'Anonymous',
                    'email': log.user.email if log.user else None,
                } if log.user else None,
                'action': log.action,
                'action_display': log.get_action_display(),
                'description': log.description,
                'ip_address': str(log.ip_address) if log.ip_address else None,
                'method': log.method,
                'path': log.path,
                'status_code': log.status_code,
                'request_data': log.request_data,
                'created_at': log.created_at.isoformat(),
            })

        return Response({
            'count': total_count,
            'results': data,
        })