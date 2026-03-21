from rest_framework.permissions import BasePermission

class IsInitiator(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.profile.role == 'initiator'

class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.profile.role == 'admin'


class IsAdminOrSubAdmin(BasePermission):
    """Admin or sub-admin (read-only admin). Use with view-level checks for write operations."""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.profile.role in ('admin', 'sub_admin')


class IsStudent(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.profile.role == 'student'


class IsCallOwner(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.profile.role == 'call_owner'