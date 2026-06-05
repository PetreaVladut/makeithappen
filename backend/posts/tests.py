from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from authmain.access import ensure_role_groups
from posts.models import Call, IdeaPost, Industry


class AdminCallsTests(TestCase):
	def setUp(self):
		ensure_role_groups()
		self.client = APIClient()
		self.industry = Industry.objects.create(id=1, code='it', label='IT')
		self.user = User.objects.create_user(username='call-owner', password='test-pass-123')
		self.user.profile.role = 'call_owner'
		self.user.profile.save()
		self.other_user = User.objects.create_user(username='other-call-owner', password='test-pass-123')
		self.other_user.profile.role = 'call_owner'
		self.other_user.profile.save()
		self.client.force_authenticate(self.user)

	def test_create_call_accepts_uvt_restriction_field_types(self):
		coordinator = User.objects.create_user(username='coordinator', password='test-pass-123', first_name='Casey', last_name='Coordinator')
		coordinator.profile.role = 'initiator'
		coordinator.profile.save()
		logo = SimpleUploadedFile('call-logo.png', b'fake-image-bytes', content_type='image/png')
		response = self.client.post(
			reverse('admin_calls'),
			{
				'name': 'Faculty Pilot Call',
				'slug': 'faculty-pilot-call',
				'description': 'A focused pilot call for informatics projects.',
				'learning_outcomes': 'Team collaboration\nIndustry exposure',
				'owner': coordinator.id,
				'logo': logo,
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
			format='multipart',
		)

		self.assertEqual(response.status_code, 201, response.data)

		created_call = Call.objects.get(slug='faculty-pilot-call')
		self.assertEqual(created_call.name, 'Faculty Pilot Call')
		self.assertEqual(created_call.description, 'A focused pilot call for informatics projects.')
		self.assertEqual(created_call.learning_outcomes, 'Team collaboration\nIndustry exposure')
		self.assertEqual(created_call.owner, coordinator)
		self.assertTrue(created_call.logo.name.startswith('call_logos/'))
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
		self.assertEqual(response.data['owner_name'], 'Casey Coordinator')
		self.assertTrue(response.data['logo_url'].endswith('.png'))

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

	def test_create_team_requires_permission(self):
		student = User.objects.create_user(username='no-team-permission', password='test-pass-123')
		student.profile.role = ''
		student.profile.save(update_fields=['role'])
		self.client.force_authenticate(student)

		response = self.client.post(reverse('create-team'), {'name': 'Blocked Team'}, format='json')

		self.assertEqual(response.status_code, 403, response.data)
		self.assertEqual(response.data['error'], 'You do not have permission to create teams.')

	def test_public_posts_include_projects_with_parent_call(self):
		call = Call.objects.create(name='Parent Call', slug='parent-call', owner=self.user)
		IdeaPost.objects.create(
			user=self.user,
			nume='Linked Challenge',
			industrie=self.industry,
			descriere='Visible on home feed',
			data_inceput='2030-01-10',
			data_final='2030-01-20',
			nr_max_de_utilizatori=4,
			enable_disable=True,
			isPending=False,
			uvt_category=call,
		)

		response = self.client.get(reverse('get_public_posts'))

		self.assertEqual(response.status_code, 200, response.data)
		self.assertEqual(len(response.data), 1)
		self.assertEqual(response.data[0]['nume'], 'Linked Challenge')
		self.assertEqual(response.data[0]['uvt_category']['slug'], 'parent-call')

	def test_call_owner_can_accept_pending_project_under_owned_call(self):
		call = Call.objects.create(name='Owned Call', slug='owned-call-accept', owner=self.user)
		project = IdeaPost.objects.create(
			user=self.other_user,
			nume='Pending Challenge',
			industrie=self.industry,
			descriere='Needs moderation',
			data_inceput='2030-02-01',
			data_final='2030-02-10',
			nr_max_de_utilizatori=3,
			enable_disable=False,
			isPending=True,
			uvt_category=call,
		)

		response = self.client.post(reverse('accept-post', args=[project.id]))

		self.assertEqual(response.status_code, 200, response.data)
		project.refresh_from_db()
		self.assertTrue(project.enable_disable)
		self.assertFalse(project.isPending)

	def test_call_owner_cannot_accept_project_under_other_call(self):
		call = Call.objects.create(name='Other Owned Call', slug='other-owned-call-accept', owner=self.other_user)
		project = IdeaPost.objects.create(
			user=self.other_user,
			nume='Foreign Pending Challenge',
			industrie=self.industry,
			descriere='Needs moderation',
			data_inceput='2030-03-01',
			data_final='2030-03-10',
			nr_max_de_utilizatori=3,
			enable_disable=False,
			isPending=True,
			uvt_category=call,
		)

		response = self.client.post(reverse('accept-post', args=[project.id]))

		self.assertEqual(response.status_code, 403, response.data)
		project.refresh_from_db()
		self.assertFalse(project.enable_disable)
		self.assertTrue(project.isPending)
