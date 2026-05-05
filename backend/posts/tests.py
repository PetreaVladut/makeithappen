from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from authmain.access import ensure_role_groups
from posts.models import Call


class AdminCallsTests(TestCase):
	def setUp(self):
		ensure_role_groups()
		self.client = APIClient()
		self.user = User.objects.create_user(username='call-owner', password='test-pass-123')
		self.user.profile.role = 'call_owner'
		self.user.profile.save()
		self.other_user = User.objects.create_user(username='other-call-owner', password='test-pass-123')
		self.other_user.profile.role = 'call_owner'
		self.other_user.profile.save()
		self.client.force_authenticate(self.user)

	def test_create_call_accepts_uvt_restriction_field_types(self):
		response = self.client.post(
			reverse('admin_calls'),
			{
				'name': 'Faculty Pilot Call',
				'slug': 'faculty-pilot-call',
				'submission_policy': 'multiple_multiple_acceptance',
				'restrict_end_date': True,
				'fixed_end_date': '2030-12-20',
				'application_mode': 'team_only',
				'acceptance_deadline_hours': 72,
				'max_confirm_acceptance_projects': 3,
				'max_applications_per_applicant': 5,
				'team_size_restrictions': True,
				'min_team_size': 2,
				'max_team_size': 5,
				'restriction_faculty': 'Facultatea de Informatică',
				'restriction_study_type': 'Studii universitare de licenţă',
				'restriction_specializations': ['Informatică', 'Matematică informatică'],
				'restriction_study_years': [1, '2'],
			},
			format='json',
		)

		self.assertEqual(response.status_code, 201, response.data)

		created_call = Call.objects.get(slug='faculty-pilot-call')
		self.assertEqual(created_call.name, 'Faculty Pilot Call')
		self.assertEqual(created_call.owner, self.user)
		self.assertEqual(created_call.restriction_faculty, 'Facultatea de Informatică')
		self.assertEqual(created_call.restriction_study_type, 'Studii universitare de licenţă')
		self.assertEqual(created_call.restriction_specializations, ['Informatică', 'Matematică informatică'])
		self.assertEqual(created_call.restriction_study_years, ['1', '2'])
		self.assertEqual(created_call.submission_policy, 'multiple_multiple_acceptance')
		self.assertTrue(created_call.restrict_end_date)
		self.assertEqual(str(created_call.fixed_end_date), '2030-12-20')
		self.assertEqual(created_call.application_mode, 'team_only')
		self.assertEqual(created_call.acceptance_deadline_hours, 72)
		self.assertEqual(created_call.max_confirm_acceptance_projects, 3)
		self.assertEqual(created_call.max_applications_per_applicant, 5)
		self.assertTrue(created_call.team_size_restrictions)
		self.assertEqual(created_call.min_team_size, 2)
		self.assertEqual(created_call.max_team_size, 5)

	def test_create_call_user_can_list_only_owned_calls_without_view_admin_calls(self):
		owned_call = Call.objects.create(name='Owned Call', slug='owned-call', owner=self.user)
		Call.objects.create(name='Other Call', slug='other-call', owner=self.other_user)

		response = self.client.get(reverse('admin_calls'))

		self.assertEqual(response.status_code, 200, response.data)
		self.assertEqual([item['id'] for item in response.data], [owned_call.id])

	def test_create_call_user_can_update_owned_call(self):
		owned_call = Call.objects.create(name='Owned Call', slug='owned-call', owner=self.user)

		response = self.client.put(
			reverse('admin_call_detail', args=[owned_call.id]),
			{'name': 'Owned Call Updated'},
			format='json',
		)

		self.assertEqual(response.status_code, 200, response.data)
		owned_call.refresh_from_db()
		self.assertEqual(owned_call.name, 'Owned Call Updated')

	def test_create_call_user_cannot_update_someone_elses_call(self):
		other_call = Call.objects.create(name='Other Call', slug='other-call', owner=self.other_user)

		response = self.client.put(
			reverse('admin_call_detail', args=[other_call.id]),
			{'name': 'Should Not Work'},
			format='json',
		)

		self.assertEqual(response.status_code, 403, response.data)
