from rest_framework.permissions import BasePermission
from .access import STUDENT_FEATURE_PERMISSION_CODES, user_has_any_permission, user_has_permission

class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return user_has_permission(request.user, 'access_admin_panel') and user_has_permission(request.user, 'manage_users')


class IsAdminOrSubAdmin(BasePermission):
    """Admin or sub-admin (read-only admin). Use with view-level checks for write operations."""
    def has_permission(self, request, view):
        return user_has_permission(request.user, 'access_admin_panel')


class IsStudent(BasePermission):
    def has_permission(self, request, view):
        return user_has_any_permission(request.user, STUDENT_FEATURE_PERMISSION_CODES)


class IsCallOwner(BasePermission):
    def has_permission(self, request, view):
        return user_has_permission(request.user, 'access_call_owner_portal')