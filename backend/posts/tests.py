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
		self.client.force_authenticate(self.user)

	def test_create_call_accepts_uvt_restriction_field_types(self):
		response = self.client.post(
			reverse('admin_calls'),
			{
				'name': 'Faculty Pilot Call',
				'slug': 'faculty-pilot-call',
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
