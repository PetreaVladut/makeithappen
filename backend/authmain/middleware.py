import json
import logging
from django.utils.deprecation import MiddlewareMixin
from django.utils import timezone
from authmain.models import ActivityLog
from authmain.utils import get_client_ip
from django.contrib.auth.models import AnonymousUser

logger = logging.getLogger(__name__)

class ActivityLogMiddleware(MiddlewareMixin):
    """
    Middleware to log important API actions only (not all requests)
    """
    # Paths to skip logging completely (GET requests or non-important endpoints)
    SKIP_PATHS = [
        '/api/auth/refresh/',
        '/api/admin/activity-logs/',
        '/api/notifications/',
        '/api/posts/all/',
        '/api/posts/industries/',
        '/admin/',
        '/static/',
        '/media/',
    ]

    # Only log these actions (POST/PUT/PATCH/DELETE on specific endpoints)
    IMPORTANT_ACTIONS = [
        '/api/auth/login/',
        '/api/auth/logout/',
        '/api/auth/register/',
        '/api/auth/google-login/',
        '/api/auth/google-oauth/',
        '/api/auth/microsoft-login/',
        '/api/auth/uvt-login/',
        '/api/auth/me/',  # PATCH for profile updates (GET is skipped)
        '/api/auth/upload-cv/',
        '/api/posts/',  # Create, update, delete posts, team actions
        '/api/applications/',  # Application actions
        '/api/teams/',  # Team actions (if separate)
    ]

    def process_request(self, request):
        # Only log API requests
        if not request.path.startswith('/api/'):
            return None

        # Skip GET requests on /api/auth/me/ (only log PATCH for profile updates)
        if request.path == '/api/auth/me/' and request.method == 'GET':
            return None

        # Skip certain paths completely
        if any(skip_path in request.path for skip_path in self.SKIP_PATHS):
            return None

        # Only log important actions (POST, PUT, PATCH, DELETE)
        if request.method not in ['POST', 'PUT', 'PATCH', 'DELETE']:
            return None

        # Check if this is an important action path
        is_important = any(
            important_path in request.path 
            for important_path in self.IMPORTANT_ACTIONS
        )

        if not is_important:
            return None

        # Store request info for later use in process_response
        request._activity_log_info = {
            'method': request.method,
            'path': request.path,
            'ip_address': get_client_ip(request),
            'user_agent': request.META.get('HTTP_USER_AGENT', ''),
            'original_body': None,  # Store original body for comparison
        }

        # Get request body for POST/PUT/PATCH requests, but remove sensitive data
        if request.method in ['POST', 'PUT', 'PATCH']:
            try:
                original_data = json.loads(request.body) if request.body else {}
                request._activity_log_info['original_body'] = original_data.copy()
                # Remove sensitive fields
                sanitized_data = self.sanitize_request_data(original_data)
                request._activity_log_info['request_data'] = sanitized_data
            except (json.JSONDecodeError, UnicodeDecodeError):
                # Don't log raw body if it's not JSON (could contain passwords)
                request._activity_log_info['request_data'] = {'note': 'Non-JSON request body (not logged for security)'}

        return None

    def sanitize_request_data(self, data):
        """
        Remove sensitive information from request data before logging
        """
        if not isinstance(data, dict):
            return data

        sanitized = {}
        # Fields to never log
        sensitive_fields = [
            'password',
            'old_password',
            'new_password',
            'confirm_password',
            'access_token',
            'refresh_token',
            'token',
        ]

        for key, value in data.items():
            if key.lower() in sensitive_fields:
                sanitized[key] = '[REDACTED]'
            elif isinstance(value, dict):
                sanitized[key] = self.sanitize_request_data(value)
            elif isinstance(value, list):
                sanitized[key] = [
                    self.sanitize_request_data(item) if isinstance(item, dict) else item
                    for item in value
                ]
            else:
                sanitized[key] = value

        return sanitized

    def process_response(self, request, response):
        # Only log if we stored request info
        if not hasattr(request, '_activity_log_info'):
            return response
        if getattr(request, '_skip_activity_log', False):
            return response

        try:
            # Determine action type based on path and method
            action = self.determine_action(request, response)
            
            # Skip logging for social logins - they are logged directly in views
            # to have access to user and new_user status
            if action in ['google_login', 'microsoft_login', 'uvt_login']:
                return response
            
            # Get user from request
            user = request.user if hasattr(request, 'user') and not isinstance(request.user, AnonymousUser) else None

            description = self.generate_description(request, response, action, user)

            # Create log entry
            ActivityLog.objects.create(
                user=user,
                action=action,
                description=description,
                ip_address=request._activity_log_info.get('ip_address'),
                user_agent=request._activity_log_info.get('user_agent'),
                method=request._activity_log_info.get('method'),
                path=request._activity_log_info.get('path'),
                status_code=response.status_code,
                request_data=request._activity_log_info.get('request_data'),
            )
        except Exception as e:
            # Don't break the request if logging fails
            logger.error(f"Error creating activity log: {e}")

        return response

    def determine_action(self, request, response):
        path = request.path.lower()
        method = request.method

        # Check team operations FIRST (before posts to avoid confusion)
        if '/posts/team/' in path:
            if method == 'POST' and 'create' in path:
                return 'team_created'
            elif method == 'POST' and 'join' in path:
                return 'team_joined'
            elif method == 'POST' and 'leave' in path:
                return 'team_left'
            elif method == 'DELETE' and 'team' in path:
                return 'team_left'  # Team deletion

        # Check /teams/ path separately
        if '/teams/' in path:
            if method == 'POST' and 'create' in path:
                return 'team_created'
            elif method == 'POST' and 'join' in path:
                return 'team_joined'
            elif method == 'POST' and 'leave' in path:
                return 'team_left'

        # Profile CV upload
        if '/upload-cv/' in path or ('cv' in path and method == 'POST'):
            return 'profile_cv_upload'

        # Auth operations
        if '/auth/login/' in path and method == 'POST':
            return 'login'
        if '/auth/logout/' in path and method == 'POST':
            return 'logout'
        if '/auth/register/' in path and method == 'POST':
            return 'register'
        if '/auth/google-login/' in path and method == 'POST':
            return 'google_login'
        if '/auth/google-oauth/' in path and method == 'POST':
            return 'google_login'
        if '/auth/microsoft-login/' in path and method == 'POST':
            return 'microsoft_login'
        if '/auth/uvt-login/' in path and method == 'POST':
            return 'uvt_login'
        
        # Profile updates (only PATCH on /auth/me/)
        if '/auth/me/' in path and method == 'PATCH':
            return 'profile_update'

        # Post operations (check after teams to avoid false positives)
        if '/posts/' in path and '/team/' not in path:
            if '/request-revision/' in path and method in ['PUT', 'PATCH', 'POST']:
                return 'post_revision_requested'
            if '/accept/' in path and method == 'POST':
                return 'post_review_approved'
            if '/reject/' in path and method == 'POST':
                return 'post_review_rejected'
            if '/uvt-categories/admin/reorder/' in path and method == 'POST':
                return 'call_reordered'
            if '/uvt-categories/admin/' in path and method == 'POST':
                return 'call_created'
            if '/uvt-categories/admin/' in path and method == 'PUT':
                return 'call_updated'
            if '/uvt-categories/admin/' in path and method == 'DELETE':
                return 'call_deleted'
            if method == 'POST' and 'create' in path:
                return 'post_created'
            elif method == 'PUT' or method == 'PATCH':
                return 'post_updated'
            elif method == 'DELETE' and 'delete' in path:
                return 'post_deleted'

        # Application operations
        if '/applications/' in path:
            if method == 'POST' and 'apply' in path:
                return 'application_submitted'
            elif method == 'DELETE' and 'withdraw' in path:
                return 'application_withdrawn'
            elif method == 'POST' and ('accept' in path or 'reject' in path):
                if 'accept' in path:
                    return 'application_accepted'
                else:
                    return 'application_rejected'

        return 'other'

    def generate_description(self, request, response, action, user=None):
        if user is None:
            user = request.user if hasattr(request, 'user') and not isinstance(request.user, AnonymousUser) else None
        username = user.username if user else 'User'
        path = request.path
        method = request.method

        # For social logins, check response for new_user status
        is_new_user = False
        if action in ['google_login', 'microsoft_login', 'uvt_login']:
            try:
                response_data = json.loads(response.content)
                is_new_user = response_data.get('new_user', False)
            except:
                pass

        descriptions = {
            'register': f"New user registered: {username}",
            'profile_update': self.get_profile_update_description(request, username),
            'profile_cv_upload': f"{username} uploaded/updated their CV",
            'post_created': f"{username} created a new post",
            'post_updated': f"{username} updated a post",
            'post_deleted': f"{username} deleted a post",
            'post_review_approved': f"{username} approved a project review",
            'post_review_rejected': f"{username} rejected a project review",
            'post_revision_requested': f"{username} requested project revision",
            'call_created': f"{username} created a call",
            'call_updated': f"{username} updated a call",
            'call_deleted': f"{username} deleted a call",
            'call_reordered': f"{username} reordered calls",
            'application_submitted': f"{username} submitted an application",
            'application_withdrawn': f"{username} withdrew an application",
            'application_accepted': f"Application accepted for {username}",
            'application_rejected': f"Application rejected for {username}",
            'team_created': self.get_team_created_description(request, username),
            'team_joined': f"{username} joined a team",
            'team_left': f"{username} left a team",
            'login': f"{username} logged in",
            'google_login': f"{username} logged in via Google" + (" (new user)" if is_new_user else ""),
            'microsoft_login': f"{username} logged in via Microsoft" + (" (new user)" if is_new_user else ""),
            'uvt_login': f"{username} logged in via e-UVT" + (" (new user)" if is_new_user else ""),
            'logout': f"{username} logged out",
        }

        description = descriptions.get(action, f"{method} {path}")
        
        # Add response status
        if response.status_code >= 400:
            description += f" (Error: {response.status_code})"
        else:
            description += f" (Success)"

        return description

    def get_profile_update_description(self, request, username):
        """Generate detailed description of profile changes"""
        if not hasattr(request, '_activity_log_info') or not request._activity_log_info.get('original_body'):
            return f"{username} updated their profile"

        changes = []
        data = request._activity_log_info.get('original_body', {})
        
        if 'faculty' in data and data.get('faculty'):
            changes.append(f"faculty: '{data.get('faculty')}'")
        if 'university' in data and data.get('university'):
            changes.append(f"university: '{data.get('university')}'")
        if 'phone' in data and data.get('phone'):
            changes.append(f"phone: '{data.get('phone')}'")
        if 'position' in data and data.get('position'):
            changes.append(f"position: '{data.get('position')}'")

        if changes:
            return f"{username} updated profile: {', '.join(changes)}"
        return f"{username} updated their profile"

    def get_team_created_description(self, request, username):
        """Generate description with team name"""
        if not hasattr(request, '_activity_log_info') or not request._activity_log_info.get('original_body'):
            return f"{username} created a team"

        data = request._activity_log_info.get('original_body', {})
        team_name = data.get('name', 'Unknown')
        
        return f"{username} created a team: '{team_name}'"
