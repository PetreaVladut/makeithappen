import logging
import os
import random
import uuid
import csv

from django.conf import settings
from django.core.mail import EmailMessage
from django.core.cache import cache
from django.core.files.base import ContentFile
from google.oauth2 import id_token
from rest_framework.permissions import IsAuthenticated
from google.auth.transport.requests import Request
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.parsers import MultiPartParser, JSONParser, FormParser
from django.contrib.auth import get_user_model
import requests

from django.http import FileResponse, HttpResponse
from .models import UserProfile, Institution, ProblemReport, ProblemReportAttachment, ActivityLog
from .access import user_has_permission
from .permissions import IsAdmin, IsAdminOrSubAdmin
from .email_template import make_email_html, get_email_display_name, EMAIL_CLOSING
from applications.models import Notification
from posts.models import IdeaPost, Call
from .serializers import CreateUserSerializer, UserSerializer, LoginSerializer, PublicUserProfileSerializer, InstitutionSerializer
from .utils import user_has_password, get_client_ip

from jose.exceptions import JWTError, ExpiredSignatureError
from jose import jwt
from urllib.request import urlopen
import json, ssl

User = get_user_model()


def _build_csv_response(filename, headers, rows):
    response = HttpResponse(content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    response.write('\ufeff')
    writer = csv.writer(response)
    writer.writerow(headers)
    for row in rows:
        writer.writerow(row)
    return response


def _log_admin_export(request, action, description, request_data=None):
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
    )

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
            
            # If given_name and family_name are not available, try to extract from 'name' field
            if not first_name and not last_name:
                full_name = decoded.get("name", "")
                if full_name:
                    name_parts = full_name.strip().split(" ", 1)
                    if len(name_parts) >= 1:
                        first_name = name_parts[0]
                    if len(name_parts) >= 2:
                        last_name = name_parts[1]
            
            # If still no name, try alternative fields
            if not first_name:
                first_name = decoded.get("first_name", "") or decoded.get("firstName", "")
            if not last_name:
                last_name = decoded.get("last_name", "") or decoded.get("lastName", "") or decoded.get("surname", "")

            if not email:
                return Response({"detail": "Email not found in token."}, status=400)

            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "username": email.split("@")[0] + "_m",
                    "first_name": first_name,
                    "last_name": last_name,
                },
            )
            if created:
                user.password = ""
                user.save(update_fields=["password"])

            # Update name fields if user already exists but name fields are empty
            if not created and (not user.first_name or not user.last_name):
                if first_name and not user.first_name:
                    user.first_name = first_name
                if last_name and not user.last_name:
                    user.last_name = last_name
                user.save()

            refresh = RefreshToken.for_user(user)

            # Log activity
            from authmain.models import ActivityLog
            action_type = 'microsoft_login'
            description = f"{user.username} logged in via Microsoft" + (" (new user)" if created else "")
            ActivityLog.objects.create(
                user=user,
                action=action_type,
                description=description,
                ip_address=get_client_ip(request),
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
            if created:
                user.password = ""
                user.save(update_fields=["password"])

            refresh = RefreshToken.for_user(user)

            # Log activity
            from authmain.models import ActivityLog
            action_type = 'google_login'
            description = f"{user.username} logged in via Google" + (" (new user)" if created else "")
            ActivityLog.objects.create(
                user=user,
                action=action_type,
                description=description,
                ip_address=get_client_ip(request),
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


class UvtDecodeView(APIView):
    permission_classes = []  # allow unauthenticated for dev
    authentication_classes = []

    def post(self, request):
        token = request.data.get("token")
        if not token:
            return Response({"detail": "No token provided"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            import ssl
            from urllib.request import urlopen
            ssl_context = ssl.create_default_context()
            ssl_context.check_hostname = False
            ssl_context.verify_mode = ssl.CERT_NONE
            jwks_url = "https://aai.e-uvt.ro/realms/euvt/protocol/openid-connect/certs"
            jwks = json.loads(urlopen(jwks_url, context=ssl_context).read())
            unverified_header = jwt.get_unverified_header(token)
            rsa_key = {}
            for key in jwks["keys"]:
                if key["kid"] == unverified_header.get("kid"):
                    rsa_key = {"kty": key["kty"], "kid": key["kid"], "use": key["use"], "n": key["n"], "e": key["e"]}
                    break
            if not rsa_key:
                return Response({"detail": "Public key not found."}, status=status.HTTP_400_BAD_REQUEST)
            payload = jwt.decode(
                token,
                rsa_key,
                algorithms=["RS256"],
                audience="makeithappen",
                issuer="https://aai.e-uvt.ro/realms/euvt",
                options={"verify_at_hash": False},
            )
            # Make JSON-serializable (e.g. bytes -> str)
            def to_serializable(obj):
                if isinstance(obj, dict):
                    return {k: to_serializable(v) for k, v in obj.items()}
                if isinstance(obj, list):
                    return [to_serializable(v) for v in obj]
                if isinstance(obj, bytes):
                    return obj.decode("utf-8", errors="replace")
                return obj
            return Response(to_serializable(payload))
        except ExpiredSignatureError:
            return Response({"detail": "Token has expired."}, status=status.HTTP_401_UNAUTHORIZED)
        except JWTError as e:
            return Response({"detail": "Invalid token.", "error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"detail": "Decode failed.", "error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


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
            
            # Parse faculty and student info from uvtCurrentEnrollmentInfo array
            # Format: 'Facultatea|Tip studii|Program|Specializare|ZI|An|?'
            # Example: 'Facultatea de Informatică|Studii universitare de licenţă|Informatică|Informatică engleză|ZI|3|1'
            enrollment_info = payload.get("uvtCurrentEnrollmentInfo", [])
            faculty = ""
            study_type = ""
            study_program = ""
            specialization = ""
            study_year = ""
            
            # Old faculty names to skip (these are outdated/merged faculties)
            OLD_FACULTIES = [
                "Facultatea de Matematică şi Informatică",
                "Facultatea de Sociologie şi Psihologie",
                "Departamentul pentru Pregătirea Personalului Didactic",
                "Facultatea de Psihologie şi Științe ale Educației-Departamentul pentru Pregătirea Personalului Didac",
            ]
            
            def is_old_faculty(name):
                for old in OLD_FACULTIES:
                    if old.lower() in name.lower():
                        return True
                return False

            def valid_entries(entries):
                """Yield (entry, faculty_name) for each valid enrollment string (not old faculty)."""
                if not entries:
                    return
                if isinstance(entries, str):
                    entries = [entries]
                for entry in entries:
                    if not isinstance(entry, str):
                        continue
                    faculty_name = entry.split("|")[0].strip()
                    if not faculty_name:
                        continue
                    if faculty_name.startswith("Facultatea") and not is_old_faculty(faculty_name):
                        yield entry, faculty_name
                    elif not faculty_name.startswith("Facultatea") and not is_old_faculty(faculty_name):
                        yield entry, faculty_name

            valid_list = list(valid_entries(enrollment_info))
            selected_entry = None
            other_contexts_raw = []
            if valid_list:
                selected_entry, faculty = valid_list[0]
                # Rest of valid entries go to other_contexts (second faculty, etc.)
                other_contexts_raw = [entry for entry, _ in valid_list[1:]]

            # Parse additional fields from the selected enrollment entry
            # Format: Faculty|StudyType|Program|Specialization|ZI|Year|?
            if selected_entry:
                parts = selected_entry.split("|")
                if len(parts) >= 2:
                    study_type = parts[1].strip()
                if len(parts) >= 3:
                    study_program = parts[2].strip()
                if len(parts) >= 4:
                    specialization = parts[3].strip()
                if len(parts) >= 6:
                    study_year = parts[5].strip()
            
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
            if created:
                user.password = ""
                user.save(update_fields=["password"])

            profile, profile_created = UserProfile.objects.get_or_create(user=user)
            
            # Set university and position on first login or if empty
            if created or profile_created or not profile.university:
                profile.university = university
            if created or profile_created or not profile.position:
                profile.position = position
            
            # Always update from e-UVT token on every login: main faculty + other enrollments (second faculty, etc.)
            if faculty:
                profile.faculty = faculty
            profile.other_contexts = other_contexts_raw if isinstance(other_contexts_raw, list) else []

            # Update student-specific fields (only for students with XX@e-uvt.ro pattern)
            if position == "Student":
                if study_type:
                    profile.study_type = study_type
                if study_program:
                    profile.study_program = study_program
                if specialization:
                    profile.specialization = specialization
                if study_year:
                    profile.study_year = study_year

            # eduPersonEntitlement: if token contains teacher entitlement, set initiator only when user is not already admin/sub_admin (preserve elevated roles on reconnect)
            entitlements_raw = payload.get("eduPersonEntitlement", [])
            if isinstance(entitlements_raw, str):
                entitlements_raw = [entitlements_raw] if entitlements_raw.strip() else []
            elif not isinstance(entitlements_raw, list):
                entitlements_raw = []
            if any((e or "").strip() == "urn:mace:uvt.ro:euvt:teacher" for e in entitlements_raw if isinstance(e, str)):
                if profile.role not in ("admin", "sub_admin"):
                    profile.role = "initiator"
                    profile.role_selected = True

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
                ip_address=get_client_ip(request),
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
                ip_address=get_client_ip(request),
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
        ip = get_client_ip(request)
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
        esco_skills = request.data.get('esco_skills', None)

        # Students with e-UVT imported data cannot change institution or position
        is_student_with_euvt = (
            profile.role == 'student'
            and (
                request.user.username.endswith('_euvt')
                or profile.specialization
                or profile.study_year
                or profile.study_program
            )
        )
        if is_student_with_euvt:
            university = None
            position = None

        if faculty is not None:
            profile.faculty = faculty
        if university is not None:
            profile.university = university
        if phone is not None:
            profile.phone = phone
        if position is not None:
            profile.position = position
        if esco_skills is not None:
            if not isinstance(esco_skills, list):
                return Response(
                    {"detail": "esco_skills must be a list."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            normalized_skills = []
            for item in esco_skills:
                if isinstance(item, str):
                    label = item.strip()
                    if label:
                        normalized_skills.append({"uri": None, "label": label})
                    continue

                if not isinstance(item, dict):
                    return Response(
                        {"detail": "Each esco_skills item must be an object or string."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                uri = item.get('uri')
                label = item.get('label')

                if uri is not None and not isinstance(uri, str):
                    return Response(
                        {"detail": "esco_skills.uri must be a string or null."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if label is not None and not isinstance(label, str):
                    return Response(
                        {"detail": "esco_skills.label must be a string or null."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                normalized_uri = uri.strip() if isinstance(uri, str) else None
                normalized_label = label.strip() if isinstance(label, str) else None
                if not normalized_uri and not normalized_label:
                    continue

                normalized_skills.append({
                    "uri": normalized_uri or None,
                    "label": normalized_label or (normalized_uri or ""),
                })

            profile.esco_skills = normalized_skills
        
        profile.save()
        
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

class SetRoleView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """
        Set user role for social login users
        """
        role = request.data.get('role')
        
        if role not in ['student', 'initiator']:
            return Response(
                {"detail": "Invalid role. Must be 'student' or 'initiator'."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        profile = request.user.profile
        
        # Only allow if user needs role selection (social login user who hasn't selected yet)
        is_social_user = (
            request.user.username.endswith('_g') or
            request.user.username.endswith('_m') or
            request.user.username.endswith('_euvt') or
            not user_has_password(request.user)
        )
        
        if not is_social_user or profile.role_selected:
            return Response(
                {"detail": "Role selection is not available for this account."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Set the role and mark as selected
        profile.role = role
        profile.role_selected = True
        profile.save()
        
        # Log activity
        from authmain.models import ActivityLog
        ActivityLog.objects.create(
            user=request.user,
            action='profile_update',
            description=f"{request.user.username} selected role: {role}",
            ip_address=get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', ''),
            method='POST',
            path=request.path,
            status_code=200,
            request_data={'role': role},
        )
        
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
            ip_address=get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', ''),
            method='POST',
            path=request.path,
            status_code=200,
            request_data={'note': 'User logout'},
        )
        
        return Response({"message": "Logout successful"}, status=status.HTTP_200_OK)


class ForgotPasswordRequestView(APIView):
    """Request a 6-digit code sent by email to reset password. Rejects SSO-only accounts."""

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        if not email:
            return Response({"detail": "Email is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return Response(
                {"detail": "If an account exists with this email, you will receive a verification code shortly."},
                status=status.HTTP_200_OK
            )

        if not user_has_password(user):
            return Response(
                {"detail": "This account uses SSO (Google, Microsoft or e-UVT). You cannot reset your password here. Please sign in with your provider."},
                status=status.HTTP_400_BAD_REQUEST
            )

        code = ''.join([str(random.randint(0, 9)) for _ in range(6)])
        cache_key = f'forgot_pw_{email}'
        cache.set(cache_key, code, timeout=600)

        reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
        extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
        name = get_email_display_name(user)
        body = make_email_html(
            f"Hello {name},\n\n"
            f"Your password reset code is: {code}\n\n"
            f"This code is valid for 10 minutes.\n\n"
            f"If you did not request this, please ignore this email.\n\n"
            f"{EMAIL_CLOSING}",
            footer_text='Password reset code',
        )
        msg = EmailMessage(
            subject='MakeItHappen – Password reset code',
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[user.email],
            headers=extra,
        )
        msg.content_subtype = 'html'
        try:
            msg.send(fail_silently=False)
        except Exception as e:
            logging.exception("Forgot password email failed: %s", e)
            return Response({"detail": "Failed to send email. Please try again later."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response(
            {"detail": "If an account exists with this email, you will receive a verification code shortly."},
            status=status.HTTP_200_OK
        )


class ForgotPasswordConfirmView(APIView):
    """Reset password using the code sent by email."""

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        code = (request.data.get('code') or '').strip()
        new_password = request.data.get('new_password')

        if not email or not code:
            return Response({"detail": "Email and code are required."}, status=status.HTTP_400_BAD_REQUEST)
        if not new_password or len(new_password) < 8:
            return Response({"detail": "New password must be at least 8 characters."}, status=status.HTTP_400_BAD_REQUEST)

        cache_key = f'forgot_pw_{email}'
        stored_code = cache.get(cache_key)
        if not stored_code or stored_code != code:
            return Response({"detail": "Invalid or expired code. Please request a new one."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return Response({"detail": "Invalid or expired code. Please request a new one."}, status=status.HTTP_400_BAD_REQUEST)

        if not user_has_password(user):
            return Response(
                {"detail": "This account uses SSO. You cannot reset password here."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(new_password)
        user.save()
        cache.delete(cache_key)
        return Response({"detail": "Password has been reset. You can now sign in with your new password."}, status=status.HTTP_200_OK)


class ChangePasswordRequestView(APIView):
    """Send a 6-digit code to the logged-in user's email before changing password. Only for non-SSO accounts."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not user_has_password(request.user):
            return Response(
                {"detail": "This account uses SSO (Google, Microsoft or e-UVT). Password change is not available."},
                status=status.HTTP_400_BAD_REQUEST
            )
        if not request.user.email:
            return Response({"detail": "No email address on your account. Cannot send verification code."}, status=status.HTTP_400_BAD_REQUEST)

        code = ''.join([str(random.randint(0, 9)) for _ in range(6)])
        cache_key = f'change_pw_{request.user.id}'
        cache.set(cache_key, code, timeout=600)

        reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
        extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
        name = get_email_display_name(request.user)
        body = make_email_html(
            f"Hello {name},\n\n"
            f"Your password change verification code is: {code}\n\n"
            f"This code is valid for 10 minutes.\n\n"
            f"If you did not request this, please ignore this email.\n\n"
            f"{EMAIL_CLOSING}",
            footer_text='Password change verification code',
        )
        msg = EmailMessage(
            subject='MakeItHappen – Password change verification code',
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[request.user.email],
            headers=extra,
        )
        msg.content_subtype = 'html'
        try:
            msg.send(fail_silently=False)
        except Exception as e:
            logging.exception("Change password email failed: %s", e)
            return Response({"detail": "Failed to send email. Please try again later."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response(
            {"detail": "A verification code has been sent to your email."},
            status=status.HTTP_200_OK
        )


class ChangePasswordView(APIView):
    """Confirm password change with the code sent by email. Only for non-SSO accounts."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not user_has_password(request.user):
            return Response(
                {"detail": "This account uses SSO (Google, Microsoft or e-UVT). Password change is not available."},
                status=status.HTTP_400_BAD_REQUEST
            )

        code = (request.data.get('code') or '').strip()
        new_password = request.data.get('new_password')
        new_password_confirm = request.data.get('new_password_confirm')

        if not code:
            return Response({"detail": "Verification code is required."}, status=status.HTTP_400_BAD_REQUEST)
        if not new_password or len(new_password) < 8:
            return Response({"detail": "New password must be at least 8 characters."}, status=status.HTTP_400_BAD_REQUEST)
        if new_password != new_password_confirm:
            return Response({"detail": "New password and confirmation do not match."}, status=status.HTTP_400_BAD_REQUEST)

        cache_key = f'change_pw_{request.user.id}'
        stored_code = cache.get(cache_key)
        if not stored_code or stored_code != code:
            return Response({"detail": "Invalid or expired code. Please request a new one."}, status=status.HTTP_400_BAD_REQUEST)

        request.user.set_password(new_password)
        request.user.save()
        cache.delete(cache_key)
        return Response({"detail": "Password has been changed successfully."}, status=status.HTTP_200_OK)


class AllUsersView(APIView):
    permission_classes = [IsAdminOrSubAdmin]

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
                'position': profile.position if profile else None,
                'has_cv': bool(profile.cv) if profile else False,
                'cv_url': profile.cv.url if profile and profile.cv else None,
                # Academic fields for e-UVT students
                'study_type': profile.study_type if profile else None,
                'study_program': profile.study_program if profile else None,
                'specialization': profile.specialization if profile else None,
                'study_year': profile.study_year if profile else None,
                'other_contexts': list(profile.other_contexts) if profile and getattr(profile, 'other_contexts', None) else [],
            })
        return Response(data)
    
    def patch(self, request, user_id):
        if not user_has_permission(request.user, 'manage_users'):
            return Response({"detail": "Only administrators can update users."}, status=status.HTTP_403_FORBIDDEN)
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        
        profile = user.profile
        
        # Update user fields
        if 'first_name' in request.data:
            user.first_name = request.data.get('first_name')
        if 'last_name' in request.data:
            user.last_name = request.data.get('last_name')
        if 'email' in request.data:
            new_email = request.data.get('email')
            # Check if email is already used by another user
            if User.objects.filter(email=new_email).exclude(id=user.id).exists():
                return Response({"detail": "Email is already in use."}, status=status.HTTP_400_BAD_REQUEST)
            user.email = new_email
        user.save()
        
        # Update profile fields
        if 'role' in request.data:
            new_role = request.data.get('role')
            if new_role in ['student', 'admin', 'initiator', 'delegate', 'sub_admin', 'call_owner']:
                profile.role = new_role
        
        if 'faculty' in request.data:
            profile.faculty = request.data.get('faculty')
        if 'university' in request.data:
            profile.university = request.data.get('university')
        if 'phone' in request.data:
            profile.phone = request.data.get('phone')
        if 'position' in request.data:
            profile.position = request.data.get('position')
        
        if 'is_active' in request.data:
            user.is_active = request.data.get('is_active')
            user.save()
        
        profile.save()
        
        # Log activity
        from authmain.models import ActivityLog
        ActivityLog.objects.create(
            user=request.user,
            action='profile_update',
            description=f"Admin {request.user.username} updated user {user.username}",
            ip_address=get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', ''),
            method='PATCH',
            path=request.path,
            status_code=200,
            request_data={'updated_user_id': user.id, 'updated_fields': list(request.data.keys())},
        )
        
        return Response({"detail": "User updated successfully."})

class SendDeleteConfirmationCodeView(APIView):
    permission_classes = [IsAdmin]
    
    def post(self, request, user_id):
        """Send a 6-digit confirmation code to admin's email for user deletion"""
        try:
            user_to_delete = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        
        # Generate 6-digit code
        import random
        code = ''.join([str(random.randint(0, 9)) for _ in range(6)])
        
        # Store code in cache (valid for 2 minutes = 120 seconds)
        from django.core.cache import cache
        cache_key = f'delete_user_code_{user_id}_{request.user.id}'
        cache.set(cache_key, code, timeout=120)
        
        # Send email to admin
        from django.core.mail import EmailMessage
        from django.conf import settings
        
        admin_email = request.user.email
        name = get_email_display_name(request.user)
        message = make_email_html(
            f"Hello {name},\n\n"
            f"You have requested to delete user: {user_to_delete.username} ({user_to_delete.email})\n\n"
            f"Your confirmation code is: {code}\n\n"
            f"This code is valid for 2 minutes.\n\n"
            f"If you did not request this action, please ignore this email.\n\n"
            f"{EMAIL_CLOSING}",
            footer_text='User deletion confirmation code',
        )
        try:
            reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
            extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
            msg = EmailMessage(
                subject='User Deletion Confirmation Code',
                body=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[admin_email],
                headers=extra,
            )
            msg.content_subtype = 'html'
            msg.send(fail_silently=False)
        except Exception as e:
            print(f"Error sending email: {e}")
            return Response(
                {"detail": "Failed to send confirmation code. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
        return Response({
            "detail": "Confirmation code sent to your email.",
            "code_expires_in": 120  # seconds
        })


class ConfirmDeleteUserView(APIView):
    permission_classes = [IsAdmin]
    
    def post(self, request, user_id):
        """Confirm user deletion with verification code"""
        try:
            user_to_delete = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        
        provided_code = request.data.get('code')
        if not provided_code:
            return Response({"detail": "Confirmation code is required."}, status=status.HTTP_400_BAD_REQUEST)
        
        # Verify code from cache
        from django.core.cache import cache
        cache_key = f'delete_user_code_{user_id}_{request.user.id}'
        stored_code = cache.get(cache_key)
        
        if not stored_code:
            return Response(
                {"detail": "Code has expired or was not found. Please request a new code."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if provided_code != stored_code:
            return Response(
                {"detail": "Invalid confirmation code."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Code is valid - delete user
        deleted_username = user_to_delete.username
        deleted_email = user_to_delete.email
        
        # Log activity before deletion
        from authmain.models import ActivityLog
        ActivityLog.objects.create(
            user=request.user,
            action='post_deleted',  # We'll use this as closest match or create new action
            description=f"Admin {request.user.username} deleted user {deleted_username} ({deleted_email})",
            ip_address=get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', ''),
            method='POST',
            path=request.path,
            status_code=200,
            request_data={'deleted_user_id': user_id, 'deleted_username': deleted_username},
        )
        
        # Delete user (this will cascade delete profile due to CASCADE)
        user_to_delete.delete()
        
        # Clear cache
        cache.delete(cache_key)
        
        return Response({
            "detail": f"User {deleted_username} has been deleted successfully."
        })


class GetUserDetailsView(APIView):
    permission_classes = [IsAdminOrSubAdmin]
    
    def get(self, request, user_id):
        """Get detailed information about a user: teams and created posts"""
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        
        # Get user's teams
        from posts.models import TeamMember, Team
        team_memberships = TeamMember.objects.filter(user=user).select_related('team')
        teams_data = []
        for membership in team_memberships:
            team = membership.team
            # Get all team members
            all_members = TeamMember.objects.filter(team=team).select_related('user')
            members_info = []
            for member in all_members:
                members_info.append({
                    'user_id': member.user.id,
                    'username': member.user.username,
                    'full_name': f"{member.user.first_name} {member.user.last_name}".strip(),
                    'is_leader': member.is_leader,
                    'is_founder': member.is_founder,
                })
            
            teams_data.append({
                'team_id': team.id,
                'team_name': team.name,
                'team_code': team.code,
                'created_at': team.created_at.isoformat(),
                'is_leader': membership.is_leader,
                'is_founder': membership.is_founder,
                'members_count': all_members.count(),
                'members': members_info,
            })
        
        # Get user's created posts/ideas
        from posts.models import IdeaPost
        from applications.models import IdeaApplication, TeamApplication
        
        user_posts = IdeaPost.objects.filter(user=user).order_by('-id')
        posts_data = []
        
        for post in user_posts:
            # Get application statistics
            individual_apps = IdeaApplication.objects.filter(idea_post=post)
            team_apps = TeamApplication.objects.filter(idea_post=post)
            
            # Count applications by status
            individual_pending = individual_apps.filter(status='pending').count()
            individual_accepted = individual_apps.filter(status='accepted').count()
            individual_rejected = individual_apps.filter(status='rejected').count()
            individual_withdrawn = individual_apps.filter(status='withdrawn').count()
            
            team_pending = team_apps.filter(status='pending').count()
            team_accepted = team_apps.filter(status='accepted').count()
            team_rejected = team_apps.filter(status='rejected').count()
            team_withdrawn = team_apps.filter(status='withdrawn').count()
            
            # Determine post status
            if post.isPending:
                status = 'pending'
            elif post.enable_disable:
                status = 'accepted'
            else:
                status = 'rejected'
            
            # Get detailed application lists
            individual_apps_list = []
            for app in individual_apps.select_related('user'):
                individual_apps_list.append({
                    'application_id': app.id,
                    'user_id': app.user.id,
                    'username': app.user.username,
                    'full_name': f"{app.user.first_name} {app.user.last_name}".strip(),
                    'email': app.user.email,
                    'status': app.status,
                    'applied_at': app.applied_at.isoformat() if app.applied_at else None,
                })
            
            team_apps_list = []
            for app in team_apps.select_related('team', 'applied_by'):
                # Get team members
                team_members = TeamMember.objects.filter(team=app.team).select_related('user')
                members_info = []
                for member in team_members:
                    members_info.append({
                        'user_id': member.user.id,
                        'username': member.user.username,
                        'full_name': f"{member.user.first_name} {member.user.last_name}".strip(),
                        'is_leader': member.is_leader,
                        'is_founder': member.is_founder,
                    })
                
                team_apps_list.append({
                    'application_id': app.id,
                    'team_id': app.team.id,
                    'team_name': app.team.name,
                    'team_code': app.team.code,
                    'applied_by_id': app.applied_by.id,
                    'applied_by_username': app.applied_by.username,
                    'applied_by_name': f"{app.applied_by.first_name} {app.applied_by.last_name}".strip(),
                    'status': app.status,
                    'applied_at': app.applied_at.isoformat() if app.applied_at else None,
                    'members': members_info,
                    'members_count': len(members_info),
                })
            
            posts_data.append({
                'post_id': post.id,
                'post_name': post.nume,
                'status': status,
                'is_pending': post.isPending,
                'is_enabled': post.enable_disable,
                'start_date': post.data_inceput.isoformat(),
                'end_date': post.data_final.isoformat(),
                'max_users': post.nr_max_de_utilizatori,
                'current_users': post.nr_de_utilizatori,
                'individual_applications': {
                    'total': individual_apps.count(),
                    'pending': individual_pending,
                    'accepted': individual_accepted,
                    'rejected': individual_rejected,
                    'withdrawn': individual_withdrawn,
                    'list': individual_apps_list,
                },
                'team_applications': {
                    'total': team_apps.count(),
                    'pending': team_pending,
                    'accepted': team_accepted,
                    'rejected': team_rejected,
                    'withdrawn': team_withdrawn,
                    'list': team_apps_list,
                },
            })
        
        return Response({
            'user_id': user.id,
            'username': user.username,
            'email': user.email,
            'full_name': f"{user.first_name} {user.last_name}".strip(),
            'teams': teams_data,
            'posts': posts_data,
            'teams_count': len(teams_data),
            'posts_count': len(posts_data),
        })


class AdminTeamsStatsView(APIView):
    """Admin-only: list all teams with application statistics (inscrieri, accepted, etc.)."""
    permission_classes = [IsAdminOrSubAdmin]

    def get(self, request):
        from posts.models import Team
        from applications.models import TeamApplication

        teams = Team.objects.all().order_by('name')
        data = []
        for team in teams:
            members_count = team.members.count()
            apps = TeamApplication.objects.filter(team=team)
            total = apps.count()
            pending = apps.filter(status='pending').count()
            accepted = apps.filter(status='accepted').count()
            confirmed = apps.filter(status='confirmed').count()
            rejected = apps.filter(status='rejected').count()
            withdrawn = apps.filter(status='withdrawn').count()
            data.append({
                'id': team.id,
                'name': team.name,
                'code': team.code,
                'created_at': team.created_at.isoformat() if team.created_at else None,
                'members_count': members_count,
                'applications_total': total,
                'applications_pending': pending,
                'applications_accepted': accepted,
                'applications_confirmed': confirmed,
                'applications_rejected': rejected,
                'applications_withdrawn': withdrawn,
            })
        return Response(data)


class AdminTeamDetailView(APIView):
    """Admin-only: get one team's details — members, applications (where accepted etc.), application history."""
    permission_classes = [IsAdminOrSubAdmin]

    def get(self, request, team_id):
        from posts.models import Team
        from applications.models import TeamApplication, ApplicationHistory

        try:
            team = Team.objects.get(id=team_id)
        except Team.DoesNotExist:
            return Response({"detail": "Team not found."}, status=status.HTTP_404_NOT_FOUND)

        members = []
        for m in team.members.select_related('user').all():
            members.append({
                'user_id': m.user.id,
                'username': m.user.username,
                'email': m.user.email or '',
                'full_name': f"{m.user.first_name or ''} {m.user.last_name or ''}".strip() or m.user.username,
                'is_leader': m.is_leader,
                'is_founder': m.is_founder,
            })

        applications = []
        for app in TeamApplication.objects.filter(team=team).select_related('idea_post', 'applied_by').order_by('-applied_at'):
            applications.append({
                'id': app.id,
                'idea_post_id': app.idea_post_id,
                'post_name': app.idea_post.nume,
                'status': app.status,
                'applied_at': app.applied_at.isoformat() if app.applied_at else None,
                'accepted_at': app.accepted_at.isoformat() if app.accepted_at else None,
                'applied_by': f"{app.applied_by.first_name or ''} {app.applied_by.last_name or ''}".strip() or app.applied_by.username,
            })

        history = []
        for h in ApplicationHistory.objects.filter(team=team).select_related('idea_post').order_by('-created_at')[:200]:
            history.append({
                'event': h.event,
                'event_display': dict(ApplicationHistory.EVENT_CHOICES).get(h.event, h.event),
                'post_name': h.idea_post.nume if h.idea_post_id else None,
                'idea_post_id': h.idea_post_id,
                'created_at': h.created_at.isoformat() if h.created_at else None,
            })

        return Response({
            'id': team.id,
            'name': team.name,
            'code': team.code,
            'created_at': team.created_at.isoformat() if team.created_at else None,
            'members_count': len(members),
            'members': members,
            'applications': applications,
            'history': history,
        })


class ResetRoleSelectionView(APIView):
    permission_classes = [IsAdmin]
    
    def post(self, request, user_id):
        """Reset needs_role_selection flag for a user (admin function)"""
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        
        # Reset role_selected flag
        profile = user.profile
        profile.role_selected = False
        profile.role = 'student'  # Reset to default role
        profile.save()
        
        # Log activity
        from authmain.models import ActivityLog
        ActivityLog.objects.create(
            user=request.user,
            action='profile_update',
            description=f"Admin {request.user.username} reset role selection for user {user.username}",
            ip_address=get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', ''),
            method='POST',
            path=request.path,
            status_code=200,
            request_data={'reset_user_id': user_id, 'action': 'reset_role_selection'},
        )
        
        return Response({
            "detail": f"Role selection has been reset for user {user.username}. They will be prompted to select a role again."
        })


class ActivityLogsView(APIView):
    permission_classes = [IsAdminOrSubAdmin]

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

        # Order by newest first (most recent logs at the top)
        queryset = queryset.order_by('-created_at')

        # Get total count
        total_count = queryset.count()

        # Apply pagination (first page = newest logs)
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
                'response_data': log.response_data,
                'created_at': log.created_at.isoformat(),
            })

        return Response({
            'count': total_count,
            'results': data,
        })


class ExportUsersCSVView(APIView):
    permission_classes = [IsAdminOrSubAdmin]

    def get(self, request):
        users = User.objects.all().select_related('profile').order_by('-date_joined')
        rows = []
        for user in users:
            profile = getattr(user, 'profile', None)
            rows.append([
                user.id,
                user.username,
                user.email,
                user.first_name,
                user.last_name,
                profile.role if profile else '',
                bool(user.is_active),
                user.date_joined.isoformat() if user.date_joined else '',
                user.last_login.isoformat() if user.last_login else '',
                profile.university if profile else '',
                profile.faculty if profile else '',
                profile.study_type if profile else '',
                profile.study_program if profile else '',
                profile.specialization if profile else '',
                profile.study_year if profile else '',
                profile.phone if profile else '',
                profile.position if profile else '',
            ])

        _log_admin_export(
            request,
            'export_users_csv',
            f"{request.user.username} exported users CSV ({len(rows)} rows)",
            request_data={'rows': len(rows)},
        )
        return _build_csv_response(
            'users_report.csv',
            [
                'id', 'username', 'email', 'first_name', 'last_name', 'role', 'is_active',
                'date_joined', 'last_login', 'university', 'faculty', 'study_type',
                'study_program', 'specialization', 'study_year', 'phone', 'position'
            ],
            rows,
        )


class ExportProjectsCSVView(APIView):
    permission_classes = [IsAdminOrSubAdmin]

    def get(self, request):
        projects = IdeaPost.objects.all().select_related('user', 'posted_on_behalf_of', 'uvt_category').order_by('-created_at')
        rows = []
        for project in projects:
            rows.append([
                project.id,
                project.nume,
                project.post_type,
                project.user.username if project.user else '',
                project.posted_on_behalf_of.username if project.posted_on_behalf_of else '',
                project.uvt_category.name if project.uvt_category else '',
                bool(project.enable_disable),
                bool(project.isPending),
                project.data_inceput.isoformat() if project.data_inceput else '',
                project.data_final.isoformat() if project.data_final else '',
                project.nr_max_de_utilizatori,
                project.nr_de_utilizatori,
                project.created_at.isoformat() if project.created_at else '',
            ])

        _log_admin_export(
            request,
            'export_projects_csv',
            f"{request.user.username} exported projects CSV ({len(rows)} rows)",
            request_data={'rows': len(rows)},
        )
        return _build_csv_response(
            'projects_report.csv',
            [
                'id', 'title', 'post_type', 'creator_username', 'posted_on_behalf_of', 'call_name',
                'is_published', 'is_pending', 'start_date', 'end_date', 'max_participants',
                'current_participants', 'created_at'
            ],
            rows,
        )


class ExportCallsCSVView(APIView):
    permission_classes = [IsAdminOrSubAdmin]

    def get(self, request):
        calls = Call.objects.all().select_related('owner').order_by('order', 'name')
        rows = []
        for call in calls:
            rows.append([
                call.id,
                call.name,
                call.slug,
                call.order,
                call.owner.username if call.owner else '',
                call.application_mode,
                call.submission_policy,
                bool(call.restrict_end_date),
                call.fixed_end_date.isoformat() if call.fixed_end_date else '',
                call.restriction_faculty or '',
                call.restriction_study_type or '',
                ', '.join(call.restriction_specializations or []),
                ', '.join(call.restriction_study_years or []),
                bool(call.team_size_restrictions),
                call.min_team_size if call.min_team_size is not None else '',
                call.max_team_size if call.max_team_size is not None else '',
                call.acceptance_deadline_hours if call.acceptance_deadline_hours is not None else '',
                call.max_confirm_acceptance_projects if call.max_confirm_acceptance_projects is not None else '',
                call.max_applications_per_applicant if call.max_applications_per_applicant is not None else '',
            ])

        _log_admin_export(
            request,
            'export_calls_csv',
            f"{request.user.username} exported calls CSV ({len(rows)} rows)",
            request_data={'rows': len(rows)},
        )
        return _build_csv_response(
            'calls_report.csv',
            [
                'id', 'name', 'slug', 'order', 'owner_username', 'application_mode',
                'submission_policy', 'restrict_end_date', 'fixed_end_date', 'restriction_faculty',
                'restriction_study_type', 'restriction_specializations', 'restriction_study_years',
                'team_size_restrictions', 'min_team_size', 'max_team_size', 'acceptance_deadline_hours',
                'max_confirm_acceptance_projects', 'max_applications_per_applicant'
            ],
            rows,
        )


class ExportLogsCSVView(APIView):
    permission_classes = [IsAdminOrSubAdmin]

    def get(self, request):
        from django.utils import timezone
        from datetime import timedelta

        action = request.query_params.get('action')
        user_id = request.query_params.get('user_id')
        days = request.query_params.get('days')

        queryset = ActivityLog.objects.all().select_related('user').order_by('-created_at')
        if action and action != 'all':
            queryset = queryset.filter(action=action)
        if user_id:
            queryset = queryset.filter(user_id=user_id)
        if days:
            try:
                days_int = int(days)
                if days_int > 0:
                    date_threshold = timezone.now() - timedelta(days=days_int)
                    queryset = queryset.filter(created_at__gte=date_threshold)
            except (TypeError, ValueError):
                pass

        rows = []
        for log in queryset[:5000]:
            rows.append([
                log.id,
                log.created_at.isoformat() if log.created_at else '',
                log.user.username if log.user else 'Anonymous',
                log.user.email if log.user else '',
                log.action,
                log.get_action_display(),
                log.description,
                log.method,
                log.path,
                log.status_code,
                str(log.ip_address) if log.ip_address else '',
                json.dumps(log.request_data, ensure_ascii=False) if log.request_data is not None else '',
                json.dumps(log.response_data, ensure_ascii=False) if log.response_data is not None else '',
            ])

        _log_admin_export(
            request,
            'export_logs_csv',
            f"{request.user.username} exported logs CSV ({len(rows)} rows)",
            request_data={'rows': len(rows), 'action': action, 'user_id': user_id, 'days': days},
        )
        return _build_csv_response(
            'activity_logs_report.csv',
            [
                'id', 'created_at', 'username', 'email', 'action', 'action_display', 'description',
                'method', 'path', 'status_code', 'ip_address', 'request_data', 'response_data'
            ],
            rows,
        )


class GetInitiatorsListView(APIView):
    """
    Get list of initiators and admins that a delegate (or admin) can post on behalf of.
    Accessible by users with 'delegate' or 'admin' role.
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        if not user_has_permission(request.user, 'view_initiator_directory'):
            return Response(
                {"detail": "You do not have permission to access this endpoint."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get all initiators and admins
        initiators = User.objects.filter(
            profile__role__in=['initiator', 'admin']
        ).select_related('profile').order_by('first_name', 'last_name')
        
        data = []
        for user in initiators:
            profile = getattr(user, 'profile', None)
            data.append({
                'id': user.id,
                'username': user.username,
                'full_name': f"{user.first_name} {user.last_name}".strip() or user.username,
                'email': user.email,
                'institution': profile.university if profile else None,
                'position': profile.position if profile else None,
                'role': profile.role if profile else None,
            })
        
        return Response(data)


class InstitutionListView(APIView):
    """
    List all institutions or create a new one.
    GET: List all institutions (with optional filters) — admin and sub-admin
    POST: Create a new institution — admin only
    """
    permission_classes = [IsAuthenticated, IsAdminOrSubAdmin]
    
    def get(self, request):
        institutions = Institution.objects.all()
        
        # Filter by type
        institution_type = request.query_params.get('type')
        if institution_type:
            institutions = institutions.filter(institution_type=institution_type)
        
        # Filter by active status
        is_active = request.query_params.get('is_active')
        if is_active is not None:
            institutions = institutions.filter(is_active=is_active.lower() == 'true')
        
        # Search by name or short_name
        search = request.query_params.get('search')
        if search:
            from django.db.models import Q
            institutions = institutions.filter(
                Q(name__icontains=search) | 
                Q(short_name__icontains=search) |
                Q(city__icontains=search)
            )
        
        serializer = InstitutionSerializer(institutions, many=True)
        return Response(serializer.data)
    
    def post(self, request):
        if not user_has_permission(request.user, 'manage_institutions'):
            return Response({"error": "Only administrators can create institutions."}, status=status.HTTP_403_FORBIDDEN)
        serializer = InstitutionSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class InstitutionDetailView(APIView):
    """
    Retrieve, update or delete an institution.
    GET: admin and sub-admin; PUT/PATCH/DELETE: admin only.
    """
    permission_classes = [IsAuthenticated, IsAdminOrSubAdmin]
    
    def get_object(self, pk):
        try:
            return Institution.objects.get(pk=pk)
        except Institution.DoesNotExist:
            return None
    
    def get(self, request, pk):
        institution = self.get_object(pk)
        if not institution:
            return Response({"error": "Institution not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = InstitutionSerializer(institution)
        return Response(serializer.data)
    
    def put(self, request, pk):
        if not user_has_permission(request.user, 'manage_institutions'):
            return Response({"error": "Only administrators can update institutions."}, status=status.HTTP_403_FORBIDDEN)
        institution = self.get_object(pk)
        if not institution:
            return Response({"error": "Institution not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = InstitutionSerializer(institution, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    def patch(self, request, pk):
        if not user_has_permission(request.user, 'manage_institutions'):
            return Response({"error": "Only administrators can update institutions."}, status=status.HTTP_403_FORBIDDEN)
        institution = self.get_object(pk)
        if not institution:
            return Response({"error": "Institution not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = InstitutionSerializer(institution, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    def delete(self, request, pk):
        if not user_has_permission(request.user, 'manage_institutions'):
            return Response({"error": "Only administrators can delete institutions."}, status=status.HTTP_403_FORBIDDEN)
        institution = self.get_object(pk)
        if not institution:
            return Response({"error": "Institution not found"}, status=status.HTTP_404_NOT_FOUND)
        institution.delete()
        return Response({"message": "Institution deleted successfully"}, status=status.HTTP_204_NO_CONTENT)


class InstitutionImportCSVView(APIView):
    """
    Import multiple institutions from a CSV file.
    Expected CSV format:
    name,short_name,institution_type,city,country,website,aliases
    
    aliases should be pipe-separated: "Alias1|Alias2|Alias3"
    """
    permission_classes = [IsAuthenticated, IsAdmin]
    parser_classes = [MultiPartParser]
    
    def post(self, request):
        import csv
        import io
        
        if 'file' not in request.FILES:
            return Response({"error": "No file provided"}, status=status.HTTP_400_BAD_REQUEST)
        
        csv_file = request.FILES['file']
        
        # Check file type
        if not csv_file.name.endswith('.csv'):
            return Response({"error": "File must be a CSV"}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Decode file
            decoded_file = csv_file.read().decode('utf-8')
            io_string = io.StringIO(decoded_file)
            reader = csv.DictReader(io_string)
            
            created = 0
            updated = 0
            errors = []
            
            for row_num, row in enumerate(reader, start=2):  # Start at 2 to account for header
                try:
                    name = row.get('name', '').strip()
                    if not name:
                        errors.append(f"Row {row_num}: Name is required")
                        continue
                    
                    # Parse aliases (pipe-separated)
                    aliases_str = row.get('aliases', '')
                    aliases = [a.strip() for a in aliases_str.split('|') if a.strip()] if aliases_str else []
                    
                    # Get or create institution
                    institution, was_created = Institution.objects.update_or_create(
                        name__iexact=name,
                        defaults={
                            'name': name,
                            'short_name': row.get('short_name', '').strip() or None,
                            'institution_type': row.get('institution_type', 'company').strip() or 'company',
                            'city': row.get('city', '').strip() or None,
                            'country': row.get('country', 'Romania').strip() or 'Romania',
                            'website': row.get('website', '').strip() or None,
                            'aliases': aliases,
                            'is_active': True,
                        }
                    )
                    
                    if was_created:
                        created += 1
                    else:
                        updated += 1
                        
                except Exception as e:
                    errors.append(f"Row {row_num}: {str(e)}")
            
            return Response({
                "message": f"Import completed. Created: {created}, Updated: {updated}",
                "created": created,
                "updated": updated,
                "errors": errors if errors else None
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response({"error": f"Failed to parse CSV: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)


class InstitutionTypesView(APIView):
    """
    Get available institution types for dropdown.
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        return Response(Institution.INSTITUTION_TYPES)


# ---------- Problem Reports (Report a problem) ----------


ALLOWED_REPORT_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.pdf'}
MAX_REPORT_ATTACHMENTS = 3


def _report_attachments_list(report):
    """Return list of {id, original_name, url} for a report's attachments. URL is path relative to API_BASE for authFetch."""
    return [
        {'id': a.id, 'original_name': a.original_name or os.path.basename(a.file.name), 'url': f'/auth/reports/{report.id}/attachments/{a.id}/'}
        for a in report.attachments.all().order_by('id')
    ]


class ProblemReportListCreateView(APIView):
    """POST: any authenticated user creates a report (optional: up to 3 attachments .jpg/.jpeg/.png/.pdf). GET: list with filter."""
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def post(self, request):
        subject = (request.data.get('subject') or '').strip()
        description = (request.data.get('description') or '').strip()
        if not subject:
            return Response({'error': 'Subject is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if not description:
            return Response({'error': 'Description is required.'}, status=status.HTTP_400_BAD_REQUEST)
        report = ProblemReport.objects.create(
            user=request.user,
            subject=subject[:255],
            description=description,
            status='unresolved',
        )
        # Handle file attachments (max 3, only .jpg, .jpeg, .png, .pdf)
        files = request.FILES.getlist('files') or request.FILES.getlist('attachments') or []
        if len(files) > MAX_REPORT_ATTACHMENTS:
            report.delete()
            return Response({'error': f'Maximum {MAX_REPORT_ATTACHMENTS} files allowed.'}, status=status.HTTP_400_BAD_REQUEST)
        for f in files:
            ext = os.path.splitext(getattr(f, 'name', ''))[1].lower()
            if ext not in ALLOWED_REPORT_EXTENSIONS:
                report.delete()
                return Response({'error': f'Only .jpg, .jpeg, .png and .pdf files are allowed. Got: {ext or "unknown"}'}, status=status.HTTP_400_BAD_REQUEST)
        for f in files:
            name = getattr(f, 'name', '') or 'file'
            att = ProblemReportAttachment(problem_report=report, file=f, original_name=name[:255])
            att.save()
        # Email confirmation to user
        to_email = request.user.email
        if to_email:
            try:
                name = get_email_display_name(request.user)
                body = make_email_html(
                    f"Hello {name},\n\nYour problem report has been received.\n\nSubject: {report.subject}\n\nWe will look into it and get back to you.\n\n{EMAIL_CLOSING}",
                    footer_text='Problem report received',
                )
                msg = EmailMessage(
                    subject=f"Problem report received - {report.subject[:50]}",
                    body=body,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[to_email],
                )
                msg.content_subtype = 'html'
                msg.send(fail_silently=True)
            except Exception:
                pass
        # In-app notification
        try:
            Notification.objects.create(
                user=request.user,
                message=f"Your problem report \"{report.subject}\" has been received. We will look into it.",
            )
        except Exception:
            pass
        return Response({
            'id': report.id,
            'subject': report.subject,
            'status': report.status,
            'created_at': report.created_at.isoformat(),
            'detail': 'Report submitted successfully.',
        }, status=status.HTTP_201_CREATED)

    def get(self, request):
        is_admin_or_sub = user_has_permission(request.user, 'view_reports')
        mine_only = request.query_params.get('mine', '').lower() in ('1', 'true', 'yes')
        status_filter = request.query_params.get('status', 'unresolved').lower()
        # "My tickets" (e.g. My Profile): always return only current user's reports
        if mine_only or not is_admin_or_sub:
            qs = ProblemReport.objects.filter(user=request.user).select_related('user', 'user__profile', 'resolved_by').prefetch_related('attachments')
        else:
            qs = ProblemReport.objects.all().select_related('user', 'user__profile', 'resolved_by').prefetch_related('attachments')
        if status_filter == 'unresolved':
            qs = qs.filter(status='unresolved')
        elif status_filter == 'resolved':
            qs = qs.filter(status='resolved')
        # else 'all' or invalid => no filter
        data = []
        for r in qs:
            item = {
                'id': r.id,
                'subject': r.subject,
                'description': r.description,
                'status': r.status,
                'created_at': r.created_at.isoformat(),
                'resolved_at': r.resolved_at.isoformat() if r.resolved_at else None,
                'resolution_message': (r.resolution_message or '').strip() or None,
                'attachments': _report_attachments_list(r),
            }
            if is_admin_or_sub and not mine_only:
                profile = getattr(r.user, 'profile', None)
                item['reporter'] = {
                    'id': r.user.id,
                    'username': r.user.username,
                    'email': r.user.email,
                    'first_name': r.user.first_name,
                    'last_name': r.user.last_name,
                    'role': profile.role if profile else None,
                }
            data.append(item)
        return Response(data)


class ProblemReportDetailView(APIView):
    """GET: admin only. Full report + reporter details (email, phone, profile link)."""
    permission_classes = [IsAuthenticated]

    def get(self, request, report_id):
        try:
            r = ProblemReport.objects.select_related('user', 'user__profile', 'resolved_by').prefetch_related('attachments').get(id=report_id)
        except ProblemReport.DoesNotExist:
            return Response({'error': 'Report not found.'}, status=status.HTTP_404_NOT_FOUND)
        is_admin_or_sub = user_has_permission(request.user, 'view_reports')
        if not is_admin_or_sub and r.user_id != request.user.id:
            return Response({'error': 'Only administrators can view this report.'}, status=status.HTTP_403_FORBIDDEN)
        profile = getattr(r.user, 'profile', None)
        return Response({
            'id': r.id,
            'subject': r.subject,
            'description': r.description,
            'status': r.status,
            'created_at': r.created_at.isoformat(),
            'resolved_at': r.resolved_at.isoformat() if r.resolved_at else None,
            'resolved_by_id': r.resolved_by_id,
            'resolution_message': (r.resolution_message or '').strip() or None,
            'attachments': _report_attachments_list(r),
            'reporter': {
                'id': r.user.id,
                'username': r.user.username,
                'email': r.user.email,
                'first_name': r.user.first_name,
                'last_name': r.user.last_name,
                'role': profile.role if profile else None,
                'phone': profile.phone if profile else None,
                'university': profile.university if profile else None,
                'position': profile.position if profile else None,
                'profile_url': f'/profile',
            },
        })


class ProblemReportAttachmentDownloadView(APIView):
    """GET: admin, sub_admin, or report owner can download an attachment."""
    permission_classes = [IsAuthenticated]

    def get(self, request, report_id, attachment_id):
        try:
            r = ProblemReport.objects.get(id=report_id)
        except ProblemReport.DoesNotExist:
            return Response({'error': 'Report not found.'}, status=status.HTTP_404_NOT_FOUND)
        is_admin_or_sub = user_has_permission(request.user, 'view_reports')
        if not is_admin_or_sub and r.user_id != request.user.id:
            return Response({'error': 'Not allowed to access this attachment.'}, status=status.HTTP_403_FORBIDDEN)
        try:
            att = ProblemReportAttachment.objects.get(problem_report_id=report_id, id=attachment_id)
        except ProblemReportAttachment.DoesNotExist:
            return Response({'error': 'Attachment not found.'}, status=status.HTTP_404_NOT_FOUND)
        if not att.file:
            return Response({'error': 'File not found.'}, status=status.HTTP_404_NOT_FOUND)
        filename = att.original_name or os.path.basename(att.file.name)
        try:
            response = FileResponse(att.file.open('rb'), as_attachment=True, filename=filename)
            return response
        except Exception:
            return Response({'error': 'Could not serve file.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ProblemReportUpdateStatusView(APIView):
    """PATCH: admin only. Set status to resolved (optional message) or unresolved. When resolved, attachments are deleted."""
    permission_classes = [IsAuthenticated]

    def patch(self, request, report_id):
        if not user_has_permission(request.user, 'resolve_reports'):
            return Response({'error': 'Only administrators can resolve reports.'}, status=status.HTTP_403_FORBIDDEN)
        try:
            r = ProblemReport.objects.select_related('user').prefetch_related('attachments').get(id=report_id)
        except ProblemReport.DoesNotExist:
            return Response({'error': 'Report not found.'}, status=status.HTTP_404_NOT_FOUND)
        new_status = (request.data.get('status') or '').lower()
        if new_status not in ('unresolved', 'resolved'):
            return Response({'error': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)
        from django.utils import timezone
        resolution_message = (request.data.get('message') or request.data.get('resolution_message') or '').strip()
        if new_status == 'resolved' and not resolution_message:
            return Response({'error': 'A resolution message is required when marking as resolved.'}, status=status.HTTP_400_BAD_REQUEST)
        if new_status == 'resolved':
            # Delete attachment files from storage and attachment records
            for att in list(r.attachments.all()):
                if att.file:
                    try:
                        att.file.delete(save=False)
                    except Exception:
                        pass
                att.delete()
        r.status = new_status
        if new_status == 'resolved':
            r.resolved_at = timezone.now()
            r.resolved_by = request.user
            r.resolution_message = resolution_message
            # Email + notification to reporter
            to_email = r.user.email
            if to_email:
                try:
                    name = get_email_display_name(r.user)
                    body = make_email_html(
                        f"Hello {name},\n\nYour problem report has been resolved.\n\nSubject: {r.subject}\n\nResolution:\n{resolution_message}\n\n{EMAIL_CLOSING}",
                        footer_text='Problem report resolved',
                    )
                    msg = EmailMessage(
                        subject=f"Problem report resolved - {r.subject[:50]}",
                        body=body,
                        from_email=settings.DEFAULT_FROM_EMAIL,
                        to=[to_email],
                    )
                    msg.content_subtype = 'html'
                    msg.send(fail_silently=True)
                except Exception:
                    pass
            try:
                Notification.objects.create(
                    user=r.user,
                    message=f"Your problem report \"{r.subject}\" has been resolved. {resolution_message[:100]}{'…' if len(resolution_message) > 100 else ''}",
                )
            except Exception:
                pass
        else:
            r.resolved_at = None
            r.resolved_by = None
            r.resolution_message = ''
        r.save()
        return Response({
            'id': r.id,
            'status': r.status,
            'resolved_at': r.resolved_at.isoformat() if r.resolved_at else None,
            'resolution_message': (r.resolution_message or '').strip() or None,
        })


class ProblemReportSendMessageView(APIView):
    """POST: admin only. Send custom email to the reporter."""
    permission_classes = [IsAuthenticated]

    def post(self, request, report_id):
        if not user_has_permission(request.user, 'message_reporters'):
            return Response({'error': 'Only administrators can send messages to reporters.'}, status=status.HTTP_403_FORBIDDEN)
        try:
            r = ProblemReport.objects.select_related('user').get(id=report_id)
        except ProblemReport.DoesNotExist:
            return Response({'error': 'Report not found.'}, status=status.HTTP_404_NOT_FOUND)
        message = (request.data.get('message') or '').strip()
        if not message:
            return Response({'error': 'Message is required.'}, status=status.HTTP_400_BAD_REQUEST)
        to_email = r.user.email
        if not to_email:
            return Response({'error': 'Reporter has no email.'}, status=status.HTTP_400_BAD_REQUEST)
        subject_email = f"Re: Your problem report - {r.subject[:50]}"
        reply_to = getattr(settings, 'REPLY_TO_EMAILS', None)
        extra = {'Reply-To': ', '.join(reply_to)} if reply_to else {}
        try:
            name = get_email_display_name(r.user)
            body = make_email_html(
                f"Hello {name},\n\n{message}\n\n{EMAIL_CLOSING}",
                footer_text='Reply to your problem report',
                is_html=False,
            )
            msg = EmailMessage(
                subject=subject_email,
                body=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[to_email],
                headers=extra,
            )
            msg.content_subtype = 'html'
            msg.send(fail_silently=False)
        except Exception as e:
            return Response({'error': f'Failed to send email: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        return Response({'detail': 'Email sent successfully.'})