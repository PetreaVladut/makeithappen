from rest_framework.permissions import BasePermission
from .access import user_has_permission

class IsInitiator(BasePermission):
    def has_permission(self, request, view):
        return user_has_permission(request.user, 'access_initiator_portal')

class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return user_has_permission(request.user, 'access_admin_panel') and user_has_permission(request.user, 'manage_users')


class IsAdminOrSubAdmin(BasePermission):
    """Admin or sub-admin (read-only admin). Use with view-level checks for write operations."""
    def has_permission(self, request, view):
        return user_has_permission(request.user, 'access_admin_panel')


class IsStudent(BasePermission):
    def has_permission(self, request, view):
        return user_has_permission(request.user, 'access_student_portal')


class IsCallOwner(BasePermission):
    def has_permission(self, request, view):
        return user_has_permission(request.user, 'access_call_owner_portal')