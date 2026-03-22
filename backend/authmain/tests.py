from django.test import TestCase
from django.contrib.auth.models import User

from authmain.access import ensure_role_groups, get_user_permission_codes


class RolePermissionSyncTests(TestCase):
	def test_user_permissions_follow_profile_role(self):
		ensure_role_groups()
		user = User.objects.create_user(username='sync-user', email='sync@example.com', password='Password1!')

		self.assertIn('access_student_portal', get_user_permission_codes(user))
		self.assertNotIn('create_posts', get_user_permission_codes(user))

		user.profile.role = 'initiator'
		user.profile.save()
		user.refresh_from_db()

		codes = get_user_permission_codes(user)
		self.assertIn('create_posts', codes)
		self.assertIn('view_registrations', codes)
		self.assertNotIn('manage_users', codes)

	def test_sub_admin_stays_read_only_for_user_management(self):
		ensure_role_groups()
		user = User.objects.create_user(username='sub-admin', email='sub@example.com', password='Password1!')
		user.profile.role = 'sub_admin'
		user.profile.save()
		user.refresh_from_db()

		codes = get_user_permission_codes(user)
		self.assertIn('access_admin_panel', codes)
		self.assertIn('view_users', codes)
		self.assertNotIn('manage_users', codes)
