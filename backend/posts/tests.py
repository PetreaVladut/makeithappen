from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.urls import reverse
from datetime import date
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
				'learning_outcomes_pool': '[{"uri":"http://data.europa.eu/esco/skill/a","label":"Critical thinking"},{"uri":"http://data.europa.eu/esco/skill/b","label":"Data analysis"}]',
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
		self.assertEqual(created_call.learning_outcomes_pool, [
			{'uri': 'http://data.europa.eu/esco/skill/a', 'label': 'Critical thinking'},
			{'uri': 'http://data.europa.eu/esco/skill/b', 'label': 'Data analysis'},
		])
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


class ChallengeLeadershipResourceTests(TestCase):
	def setUp(self):
		ensure_role_groups()
		self.client = APIClient()
		self.industry = Industry.objects.create(id=2, code='ai', label='Applied Innovation')
		self.user = User.objects.create_user(username='initiator-user', password='test-pass-123', email='initiator@example.com')
		self.user.profile.role = 'initiator'
		self.user.profile.save()
		self.call = Call.objects.create(
			name='Outcome Call',
			slug='outcome-call',
			owner=self.user,
			learning_outcomes_pool=[
				{'uri': 'http://data.europa.eu/esco/skill/a', 'label': 'Critical thinking'},
				{'uri': 'http://data.europa.eu/esco/skill/b', 'label': 'Data analysis'},
			],
		)
		self.client.force_authenticate(self.user)

	def test_create_post_accepts_multipart_leadership_resource_payload(self):
		document = SimpleUploadedFile('brief.pdf', b'%PDF-1.4\n%test\n', content_type='application/pdf')
		response = self.client.post(
			reverse('create_post'),
			{
				'industrie': self.industry.id,
				'nume': 'Resource-backed challenge',
				'descriere': '<p>A detailed challenge description.</p>',
				'data_inceput': '2030-01-10',
				'data_final': '2030-02-10',
				'nr_max_de_utilizatori': 4,
				'milestones': '[{"title":"Application deadline","date":"2030-01-20"}]',
				'contact_persons': '[{"name":"Initiator Lead","email":"initiator@example.com"}]',
				'leadership_acknowledged': 'true',
				'initiator_resources': '[{"title":"Operational expertise","details":"Weekly leadership and access to field data."}]',
				'university_resources': '[{"title":"Research mentor","details":"Monthly methodology reviews."}]',
				'uvt_category': self.call.slug,
				'selected_learning_outcomes': '[{"uri":"http://data.europa.eu/esco/skill/a","label":"Critical thinking"}]',
				'documents': document,
			},
			format='multipart',
		)

		self.assertEqual(response.status_code, 201, response.data)
		post = IdeaPost.objects.get(nume='Resource-backed challenge')
		self.assertTrue(post.leadership_acknowledged)
		self.assertEqual(post.initiator_resources, [{'title': 'Operational expertise', 'details': 'Weekly leadership and access to field data.'}])
		self.assertEqual(post.university_resources, [{'title': 'Research mentor', 'details': 'Monthly methodology reviews.'}])
		self.assertEqual(post.selected_learning_outcomes, [{'uri': 'http://data.europa.eu/esco/skill/a', 'label': 'Critical thinking'}])
		self.assertTrue(response.data['post']['leadership_acknowledged'])

	def test_create_post_rejects_selected_learning_outcomes_outside_call_pool(self):
		response = self.client.post(
			reverse('create_post'),
			{
				'industrie': self.industry.id,
				'nume': 'Invalid outcomes challenge',
				'descriere': '<p>A detailed challenge description.</p>',
				'data_inceput': '2030-01-10',
				'data_final': '2030-02-10',
				'nr_max_de_utilizatori': 4,
				'milestones': [{"title": "Application deadline", "date": "2030-01-20"}],
				'contact_persons': [{"name": "Initiator Lead", "email": "initiator@example.com"}],
				'leadership_acknowledged': True,
				'initiator_resources': [{"title": "Operational expertise", "details": "Weekly leadership and access to field data."}],
				'university_resources': [{"title": "Research mentor", "details": "Monthly methodology reviews."}],
				'uvt_category': self.call.slug,
				'selected_learning_outcomes': [{"uri": "http://data.europa.eu/esco/skill/x", "label": "Outside pool"}],
			},
			format='json',
		)

		self.assertEqual(response.status_code, 400, response.data)
		self.assertIn('selected_learning_outcomes', response.data)

	def test_update_post_accepts_leadership_resource_fields(self):
		post = IdeaPost.objects.create(
			user=self.user,
			nume='Editable challenge',
			industrie=self.industry,
			descriere='Editable description',
			data_inceput=date(2030, 3, 1),
			data_final=date(2030, 3, 30),
			nr_max_de_utilizatori=3,
			contact_persons=[{'name': 'Initiator Lead', 'email': 'initiator@example.com'}],
		)

		response = self.client.put(
			reverse('update_post', args=[post.id]),
			{
				'leadership_acknowledged': True,
				'initiator_resources': [{'title': 'Prototype budget', 'details': 'Budget for field validation materials.'}],
				'university_resources': [{'title': 'Lab access', 'details': 'Two testing sessions in a university lab.'}],
			},
			format='json',
		)

		self.assertEqual(response.status_code, 200, response.data)
		post.refresh_from_db()
		self.assertTrue(post.leadership_acknowledged)
		self.assertEqual(post.initiator_resources, [{'title': 'Prototype budget', 'details': 'Budget for field validation materials.'}])
		self.assertEqual(post.university_resources, [{'title': 'Lab access', 'details': 'Two testing sessions in a university lab.'}])

	def test_public_posts_include_leadership_resource_fields(self):
		IdeaPost.objects.create(
			user=self.user,
			nume='Published challenge',
			industrie=self.industry,
			descriere='Visible description',
			data_inceput=date(2030, 4, 1),
			data_final=date(2030, 4, 30),
			nr_max_de_utilizatori=5,
			enable_disable=True,
			isPending=False,
			contact_persons=[{'name': 'Initiator Lead', 'email': 'initiator@example.com'}],
			leadership_acknowledged=True,
			initiator_resources=[{'title': 'Sector network', 'details': 'Access to partner organisations.'}],
			university_resources=[{'title': 'Student team support', 'details': 'A multidisciplinary student team.'}],
		)

		response = self.client.get(reverse('get_public_posts'))

		self.assertEqual(response.status_code, 200, response.data)
		self.assertEqual(len(response.data), 1)


class ChallengeRevisionFlowTests(TestCase):
	def setUp(self):
		ensure_role_groups()
		self.client = APIClient()
		self.industry = Industry.objects.create(id=3, code='rev', label='Revision Domain')
		self.call_owner = User.objects.create_user(username='owner-review', password='test-pass-123', first_name='Call', last_name='Owner')
		self.call_owner.profile.role = 'call_owner'
		self.call_owner.profile.save(update_fields=['role'])
		self.initiator = User.objects.create_user(username='initiator-review', password='test-pass-123', email='initiator-review@example.com')
		self.initiator.profile.role = 'initiator'
		self.initiator.profile.save(update_fields=['role'])
		self.call = Call.objects.create(name='Revision Call', slug='revision-call', owner=self.call_owner)
		self.post = IdeaPost.objects.create(
			user=self.initiator,
			nume='Original Challenge',
			industrie=self.industry,
			descriere='<p>Original description</p>',
			data_inceput='2030-05-01',
			data_final='2030-05-20',
			nr_max_de_utilizatori=3,
			uvt_category=self.call,
			contact_persons=[{'name': 'Initiator Lead', 'email': 'initiator-review@example.com'}],
		)

	def test_request_post_revision_persists_structured_revision_metadata(self):
		self.client.force_authenticate(self.call_owner)

		response = self.client.put(
			reverse('request-post-revision', args=[self.post.id]),
			{
				'nume': 'Original Challenge v2',
				'descriere': '<p>Updated description with sharper scope.</p>',
				'revision_note': 'Please review @initiator-review and keep the scope aligned with the call goals.',
			},
			format='json',
		)

		self.assertEqual(response.status_code, 200, response.data)
		self.post.refresh_from_db()
		self.assertTrue(self.post.revision_requested)
		self.assertTrue(self.post.isPending)
		self.assertFalse(self.post.enable_disable)
		self.assertEqual(self.post.nume, 'Original Challenge v2')
		self.assertEqual(self.post.descriere, '<p>Updated description with sharper scope.</p>')
		self.assertEqual(self.post.revision_metadata['comment'], 'Please review @initiator-review and keep the scope aligned with the call goals.')
		self.assertEqual(self.post.revision_metadata['mentions'], ['@initiator-review'])
		change_fields = {item['field'] for item in self.post.revision_metadata['changes']}
		self.assertIn('nume', change_fields)
		self.assertIn('descriere', change_fields)
		self.assertEqual(response.data['post']['revision_metadata']['mentions'], ['@initiator-review'])

	def test_owner_resubmission_clears_revision_metadata(self):
		self.post.revision_requested = True
		self.post.revision_note = 'Please update this.'
		self.post.revision_metadata = {
			'comment': 'Please update this.',
			'mentions': ['@initiator-review'],
			'changes': [{'field': 'descriere', 'label': 'Description', 'before': '<p>Original description</p>', 'after': '<p>Updated description</p>'}],
		}
		self.post.isPending = True
		self.post.enable_disable = False
		self.post.save(update_fields=['revision_requested', 'revision_note', 'revision_metadata', 'isPending', 'enable_disable'])

		self.client.force_authenticate(self.initiator)
		response = self.client.put(
			reverse('update_post', args=[self.post.id]),
			{
				'descriere': '<p>Initiator resubmitted description</p>',
			},
			format='json',
		)

		self.assertEqual(response.status_code, 200, response.data)
		self.post.refresh_from_db()
		self.assertFalse(self.post.revision_requested)
		self.assertIsNone(self.post.revision_note)
		self.assertIsNone(self.post.revision_metadata)
		self.assertTrue(response.data[0]['leadership_acknowledged'])
		self.assertEqual(response.data[0]['initiator_resources'], [{'title': 'Sector network', 'details': 'Access to partner organisations.'}])
		self.assertEqual(response.data[0]['university_resources'], [{'title': 'Student team support', 'details': 'A multidisciplinary student team.'}])

class AdminCallCRUDTests(TestCase):
	"""Additional tests for call create/update/delete edge cases."""

	def setUp(self):
		ensure_role_groups()
		self.client = APIClient()
		self.user = User.objects.create_user(username='call-crud-owner', password='test-pass-123')
		self.user.profile.role = 'call_owner'
		self.user.profile.save()
		self.other_user = User.objects.create_user(username='other-crud-owner', password='test-pass-123')
		self.other_user.profile.role = 'call_owner'
		self.other_user.profile.save()
		self.client.force_authenticate(self.user)

	def test_call_owner_can_delete_owned_call(self):
		"""DELETE /admin/calls/<id>/ returns 204 and the call is removed."""
		call = Call.objects.create(name='Deletable Call', slug='deletable-call', owner=self.user)

		response = self.client.delete(reverse('admin_call_detail', args=[call.id]))

		self.assertEqual(response.status_code, 204, response.data)
		self.assertFalse(Call.objects.filter(id=call.id).exists())

	def test_call_owner_cannot_delete_someone_elses_call(self):
		"""DELETE on another owner's call must return 403."""
		other_call = Call.objects.create(name='Not Mine Delete', slug='not-mine-delete', owner=self.other_user)

		response = self.client.delete(reverse('admin_call_detail', args=[other_call.id]))

		self.assertEqual(response.status_code, 403, response.data)
		self.assertTrue(Call.objects.filter(id=other_call.id).exists())

	def test_create_call_rejects_duplicate_slug(self):
		"""Posting a call whose slug already exists must return 400."""
		Call.objects.create(name='Existing Call', slug='existing-slug', owner=self.user)

		response = self.client.post(
			reverse('admin_calls'),
			{'name': 'Duplicate Call', 'slug': 'existing-slug'},
			format='json',
		)

		self.assertEqual(response.status_code, 400, response.data)
		self.assertIn('already exists', response.data['error'])

	def test_create_call_team_size_restriction_requires_both_bounds(self):
		"""Enabling team_size_restrictions without max_team_size must return 400."""
		response = self.client.post(
			reverse('admin_calls'),
			{
				'name': 'Bad Team Call',
				'slug': 'bad-team-call',
				'application_mode': 'team_only',
				'team_size_restrictions': True,
				'min_team_size': 2,
			},
			format='json',
		)

		self.assertEqual(response.status_code, 400, response.data)

	def test_create_call_stores_restriction_study_years_as_strings(self):
		"""Integer study years sent as a JSON list must be stored as strings."""
		response = self.client.post(
			reverse('admin_calls'),
			{
				'name': 'Year Call',
				'slug': 'year-call',
				'restriction_faculty': 'Facultatea de Informatică',
				'restriction_study_years': ['1', '2', '3'],
			},
			format='json',
		)

		self.assertEqual(response.status_code, 201, response.data)
		call = Call.objects.get(slug='year-call')
		self.assertEqual(call.restriction_study_years, ['1', '2', '3'])

	def test_create_call_min_team_size_must_be_less_than_max(self):
		"""min_team_size >= max_team_size must be rejected with 400."""
		response = self.client.post(
			reverse('admin_calls'),
			{
				'name': 'Equal Size Call',
				'slug': 'equal-size-call',
				'application_mode': 'team_only',
				'team_size_restrictions': True,
				'min_team_size': 4,
				'max_team_size': 4,
			},
			format='json',
		)

		self.assertEqual(response.status_code, 400, response.data)

	def test_unauthenticated_cannot_access_admin_calls(self):
		"""Unauthenticated requests to admin_calls must return 401 or 403."""
		self.client.force_authenticate(user=None)

		response = self.client.get(reverse('admin_calls'))

		self.assertIn(response.status_code, [401, 403])