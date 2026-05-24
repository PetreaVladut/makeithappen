from django.test import TestCase
from django.contrib.auth.models import User

from authmain.access import ensure_role_groups, get_user_permission_codes


class RolePermissionSyncTests(TestCase):
    def _create_user_with_role(self, role):
        user = User.objects.create_user(
            username=f"{role}-user",
            email=f"{role}@example.com",
            password="Password1!",
        )
        user.profile.role = role
        user.profile.save()
        user.refresh_from_db()
        return user

    def test_user_permissions_follow_profile_role(self):
        ensure_role_groups()
        user = self._create_user_with_role("student")

        self.assertIn("view_dashboard_home_student", get_user_permission_codes(user))
        self.assertIn("apply_to_projects", get_user_permission_codes(user))
        self.assertIn("create_teams", get_user_permission_codes(user))
        self.assertIn("view_team_workspace", get_user_permission_codes(user))
        self.assertNotIn("create_posts", get_user_permission_codes(user))

        user.profile.role = "initiator"
        user.profile.save()
        user.refresh_from_db()

        codes = get_user_permission_codes(user)
        self.assertIn("create_posts", codes)
        self.assertIn("view_registrations", codes)
        self.assertNotIn("manage_users", codes)

    def test_role_permission_samples_match_access_matrix(self):
        ensure_role_groups()
        cases = {
            "student": {
                "allowed": {"view_dashboard_home_student", "apply_to_projects", "create_teams", "view_team_workspace"},
                "blocked": {"view_users", "manage_users", "create_calls"},
            },
            "initiator": {
                "allowed": {"view_dashboard_home_student", "apply_to_projects", "create_posts", "view_registrations"},
                "blocked": {"view_users", "manage_users", "create_calls"},
            },
            "delegate": {
                "allowed": {"create_teams", "view_team_workspace", "post_on_behalf", "view_initiator_directory"},
                "blocked": {"view_users", "manage_users", "manage_calls"},
            },
            "call_owner": {
                "allowed": {"apply_to_projects", "create_calls", "view_users"},
                "blocked": {"manage_users", "manage_calls", "delete_users"},
            },
            "sub_admin": {
                "allowed": {"apply_to_projects", "view_users", "export_any_registrations"},
                "blocked": {"manage_users", "delete_users", "moderate_posts"},
            },
            "admin": {
                "allowed": {"create_teams", "manage_users", "view_reports"},
                "blocked": set(),
            },
        }

        for role, expectations in cases.items():
            with self.subTest(role=role):
                user = self._create_user_with_role(role)
                codes = get_user_permission_codes(user)

                for code in expectations["allowed"]:
                    self.assertIn(code, codes)
                for code in expectations["blocked"]:
                    self.assertNotIn(code, codes)

    def test_role_permissions_are_available_even_without_group_sync(self):
        user = User.objects.create_user(
            username="role-fallback",
            email="fallback@example.com",
            password="Password1!",
        )
        user.profile.role = "admin"
        user.profile.save()

        codes = get_user_permission_codes(user)
        self.assertIn("manage_users", codes)
        self.assertIn("view_reports", codes)
        self.assertIn("view_dashboard_home_student", codes)
        self.assertIn("apply_to_projects", codes)
