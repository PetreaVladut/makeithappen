from datetime import timedelta

from django.test import TestCase
from django.contrib.auth.models import User
from django.urls import reverse
from django.utils.timezone import now
from rest_framework.test import APIClient

from authmain.access import ensure_role_groups, get_user_permission_codes
from applications.models import IdeaApplication, TeamApplication
from posts.models import Call, IdeaPost, Industry, Team, TeamMember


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


class MeViewParticipationHistoryTests(TestCase):
    def setUp(self):
        ensure_role_groups()
        self.client = APIClient()
        self.industry = Industry.objects.create(id=99, code="history", label="History")
        self.call = Call.objects.create(name="Innovation Spring Call", slug="innovation-spring-call")
        self.student = User.objects.create_user(
            username="history-student",
            email="history-student@example.com",
            password="Password1!",
            first_name="Test",
            last_name="Student",
        )
        self.student.profile.role = "student"
        self.student.profile.save(update_fields=["role"])

        self.poster = User.objects.create_user(
            username="delegate-owner",
            email="delegate-owner@example.com",
            password="Password1!",
            first_name="Poster",
            last_name="User",
        )
        self.coordinator = User.objects.create_user(
            username="coord-user",
            email="coord@example.com",
            password="Password1!",
            first_name="Casey",
            last_name="Coordinator",
        )

    def _create_past_idea(self, name):
        today = now().date()
        idea = IdeaPost.objects.create(
            user=self.poster,
            posted_on_behalf_of=self.coordinator,
            nume=name,
            industrie=self.industry,
            uvt_category=self.call,
            descriere="Test description",
            data_inceput=today,
            data_final=today,
            nr_max_de_utilizatori=4,
            isPending=False,
        )
        IdeaPost.objects.filter(pk=idea.pk).update(
            data_inceput=today - timedelta(days=10),
            data_final=today - timedelta(days=1),
        )
        idea.refresh_from_db()
        return idea

    def _create_current_idea(self, name):
        today = now().date()
        return IdeaPost.objects.create(
            user=self.poster,
            posted_on_behalf_of=self.coordinator,
            nume=name,
            industrie=self.industry,
            uvt_category=self.call,
            descriere="Current description",
            data_inceput=today,
            data_final=today + timedelta(days=5),
            nr_max_de_utilizatori=4,
            isPending=False,
        )

    def test_me_includes_past_confirmed_participation_history_with_coordinator_name(self):
        individual_idea = self._create_past_idea("Past Individual Challenge")
        team_idea = self._create_past_idea("Past Team Challenge")
        current_idea = self._create_current_idea("Current Challenge")

        IdeaApplication.objects.create(user=self.student, idea_post=individual_idea, status="confirmed")
        IdeaApplication.objects.create(user=self.student, idea_post=current_idea, status="confirmed")

        team = Team.objects.create(name="History Team", code="HISTTEAM")
        TeamMember.objects.create(user=self.student, team=team, is_leader=True)
        TeamApplication.objects.create(team=team, idea_post=team_idea, applied_by=self.student, status="confirmed")

        self.client.force_authenticate(self.student)
        response = self.client.get(reverse("me"))

        self.assertEqual(response.status_code, 200, response.data)
        history = response.data["participation_history"]
        self.assertEqual(len(history), 2, history)

        individual_entry = next(item for item in history if item["application_type"] == "individual")
        self.assertEqual(individual_entry["project_name"], "Past Individual Challenge")
        self.assertEqual(individual_entry["coordinator_name"], "Casey Coordinator")
        self.assertEqual(individual_entry["call_name"], "Innovation Spring Call")
        self.assertEqual(individual_entry["challenge_category"], "History")
        self.assertIsNone(individual_entry["team_name"])

        team_entry = next(item for item in history if item["application_type"] == "team")
        self.assertEqual(team_entry["project_name"], "Past Team Challenge")
        self.assertEqual(team_entry["coordinator_name"], "Casey Coordinator")
        self.assertEqual(team_entry["call_name"], "Innovation Spring Call")
        self.assertEqual(team_entry["challenge_category"], "History")
        self.assertEqual(team_entry["team_name"], "History Team")


class UserProfilePermissionTests(TestCase):
    """Tests for /me/ endpoint and live role/permission behaviour."""

    def setUp(self):
        ensure_role_groups()
        self.client = APIClient()

    def test_unauthenticated_me_returns_401(self):
        """GET /me/ without credentials must return 401."""
        response = self.client.get(reverse("me"))
        self.assertEqual(response.status_code, 401)

    def test_me_returns_correct_role_and_permissions(self):
        """Authenticated student sees expected role and permissions in /me/."""
        user = User.objects.create_user(username="student-me", email="student-me@example.com", password="pass")
        user.profile.role = "student"
        user.profile.save()
        self.client.force_authenticate(user)

        response = self.client.get(reverse("me"))

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["profile"]["role"], "student")
        self.assertIn("apply_to_projects", response.data["permissions"])
        self.assertNotIn("create_calls", response.data["permissions"])

    def test_role_change_updates_permissions_immediately(self):
        """Changing a user's role must be reflected in get_user_permission_codes without re-login."""
        user = User.objects.create_user(username="role-changer", email="role-changer@example.com", password="pass")
        user.profile.role = "student"
        user.profile.save()

        codes_before = get_user_permission_codes(user)
        self.assertNotIn("create_posts", codes_before)

        user.profile.role = "initiator"
        user.profile.save()

        codes_after = get_user_permission_codes(user)
        self.assertIn("create_posts", codes_after)
        self.assertIn("view_registrations", codes_after)

    def test_call_owner_has_create_calls_but_not_manage_calls(self):
        """call_owner must be granted create_calls but not manage_calls or view_admin_calls."""
        user = User.objects.create_user(username="co-perm", email="co-perm@example.com", password="pass")
        user.profile.role = "call_owner"
        user.profile.save()

        codes = get_user_permission_codes(user)
        self.assertIn("create_calls", codes)
        self.assertNotIn("manage_calls", codes)
        self.assertNotIn("view_admin_calls", codes)

    def test_admin_has_all_privileged_permissions(self):
        """admin role must include manage_users, delete_users, manage_calls, and moderate_posts."""
        user = User.objects.create_user(username="full-admin", email="full-admin@example.com", password="pass")
        user.profile.role = "admin"
        user.profile.save()

        codes = get_user_permission_codes(user)
        for perm in ("manage_users", "delete_users", "manage_calls", "moderate_posts", "view_reports"):
            self.assertIn(perm, codes)
