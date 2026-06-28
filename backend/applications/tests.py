from datetime import timedelta

from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse
from django.utils.timezone import now
from rest_framework.test import APIClient

from applications.models import IdeaApplication, Notification, ProjectFeedback, TeamApplication
from applications.views import check_can_apply_to_uvt_idea
from authmain.access import ensure_role_groups
from posts.models import Call, IdeaPost, Industry, Team, TeamMember


class CallSubmissionPolicyTests(TestCase):
	def setUp(self):
		ensure_role_groups()
		self.client = APIClient()
		self.industry = Industry.objects.create(id=1, code='it', label='IT')
		self.call = Call.objects.create(
			name='Spring Call',
			slug='spring-call',
			submission_policy='unique_submissions',
		)
		self.coordinator = User.objects.create_user(username='coordinator', password='test-pass-123')
		self.student = User.objects.create_user(username='student', password='test-pass-123')
		self.idea_one = self._create_idea('Challenge One', self.coordinator, self.call)
		self.idea_two = self._create_idea('Challenge Two', self.coordinator, self.call)

	def _create_idea(self, name, owner, call):
		today = now().date()
		return IdeaPost.objects.create(
			user=owner,
			nume=name,
			industrie=self.industry,
			descriere='Test description',
			data_inceput=today,
			data_final=today + timedelta(days=10),
			nr_max_de_utilizatori=3,
			isPending=False,
			uvt_category=call,
		)

	def test_unique_submissions_blocks_second_active_application(self):
		IdeaApplication.objects.create(user=self.student, idea_post=self.idea_one, status='pending')

		self.client.force_authenticate(self.student)
		response = self.client.post(reverse('apply_to_idea', args=[self.idea_two.id]), {'answers': []}, format='json')

		self.assertEqual(response.status_code, 400, response.data)
		self.assertIn('only one active submission', response.data['error'])

	def test_multiple_single_acceptance_blocks_accepting_applicant_with_existing_offer(self):
		self.call.submission_policy = 'multiple_single_acceptance'
		self.call.save(update_fields=['submission_policy'])
		other_idea = self._create_idea('Challenge Three', self.coordinator, self.call)
		IdeaApplication.objects.create(user=self.student, idea_post=other_idea, status='accepted', accepted_at=now())
		pending_application = IdeaApplication.objects.create(user=self.student, idea_post=self.idea_two, status='pending')

		self.client.force_authenticate(self.coordinator)
		response = self.client.post(reverse('accept-applicant', args=[self.idea_two.id, self.student.id]))

		self.assertEqual(response.status_code, 400, response.data)
		pending_application.refresh_from_db()
		self.assertEqual(pending_application.status, 'pending')
		self.assertEqual(Notification.objects.filter(user=self.coordinator).count(), 1)
		self.assertEqual(Notification.objects.filter(user=self.student).count(), 1)

	def test_multiple_multiple_acceptance_allows_accepting_applicant_with_existing_offer(self):
		self.call.submission_policy = 'multiple_multiple_acceptance'
		self.call.save(update_fields=['submission_policy'])
		other_idea = self._create_idea('Challenge Four', self.coordinator, self.call)
		IdeaApplication.objects.create(user=self.student, idea_post=other_idea, status='accepted', accepted_at=now())
		pending_application = IdeaApplication.objects.create(user=self.student, idea_post=self.idea_two, status='pending')

		self.client.force_authenticate(self.coordinator)
		response = self.client.post(reverse('accept-applicant', args=[self.idea_two.id, self.student.id]))

		self.assertEqual(response.status_code, 200, response.data)
		pending_application.refresh_from_db()
		self.assertEqual(pending_application.status, 'accepted')

	def test_unique_submissions_blocks_team_member_with_existing_individual_application(self):
		team = Team.objects.create(name='Alpha', code='ALPHA1')
		TeamMember.objects.create(user=self.student, team=team, is_leader=True)
		other_member = User.objects.create_user(username='other-member', password='test-pass-123')
		TeamMember.objects.create(user=other_member, team=team)
		IdeaApplication.objects.create(user=self.student, idea_post=self.idea_one, status='pending')

		self.client.force_authenticate(self.student)
		response = self.client.post(reverse('apply_team_to_idea', args=[self.idea_two.id]), {'answers': []}, format='json')

		self.assertEqual(response.status_code, 400, response.data)
		self.assertIn('only one active submission', response.data['error'])

	def test_apply_requires_permission(self):
		self.student.profile.role = ''
		self.student.profile.save(update_fields=['role'])

		self.client.force_authenticate(self.student)
		response = self.client.post(reverse('apply_to_idea', args=[self.idea_two.id]), {'answers': []}, format='json')

		self.assertEqual(response.status_code, 403, response.data)
		self.assertEqual(response.data['error'], 'You do not have permission to apply to projects.')


class ProjectFeedbackTests(TestCase):
	def setUp(self):
		ensure_role_groups()
		self.client = APIClient()
		self.industry = Industry.objects.create(id=2, code='eng', label='Engineering')
		self.owner = User.objects.create_user(username='owner', password='test-pass-123')
		self.student = User.objects.create_user(username='feedback-student', password='test-pass-123')
		self.team_member = User.objects.create_user(username='team-member', password='test-pass-123')
		today = now().date()
		self.idea = IdeaPost.objects.create(
			user=self.owner,
			nume='Ended Project',
			industrie=self.industry,
			descriere='Test description',
			data_inceput=today,
			data_final=today + timedelta(days=7),
			nr_max_de_utilizatori=3,
			isPending=False,
		)
		IdeaPost.objects.filter(pk=self.idea.pk).update(
			data_inceput=today - timedelta(days=10),
			data_final=today - timedelta(days=1),
		)
		self.idea.refresh_from_db()

	def _payload(self):
		return {
			'involvement_description': 'Am coordonat testarea si integrarea livrabilelor.',
			'activity_rating': 4,
			'learned_domain_specific': True,
			'learned_domain_specific_details': 'Am aprofundat competente de analiza si implementare.',
			'learned_other_domain': True,
			'learned_other_domain_details': 'Am invatat si elemente de comunicare si organizare.',
			'mentorship_quality_rating': 5,
			'mentorship_description': 'Mentoratul a fost clar si constant.',
			'project_results': 'Am livrat un prototip functional si o prezentare finala.',
			'innovation_potential': True,
		}

	def test_confirmed_individual_can_submit_feedback_once(self):
		IdeaApplication.objects.create(user=self.student, idea_post=self.idea, status='confirmed')

		self.client.force_authenticate(self.student)
		response = self.client.post(reverse('project_feedback', args=[self.idea.id]), self._payload(), format='json')

		self.assertEqual(response.status_code, 201, response.data)
		self.assertTrue(response.data['submitted'])
		self.assertEqual(ProjectFeedback.objects.filter(user=self.student, idea_post=self.idea).count(), 1)

		second = self.client.post(reverse('project_feedback', args=[self.idea.id]), self._payload(), format='json')
		self.assertEqual(second.status_code, 400, second.data)

	def test_confirmed_team_member_can_fetch_feedback_access(self):
		team = Team.objects.create(name='Feedback Team', code='FDBACK')
		TeamMember.objects.create(user=self.team_member, team=team, is_leader=True)
		TeamApplication.objects.create(team=team, idea_post=self.idea, applied_by=self.team_member, status='confirmed')

		self.client.force_authenticate(self.team_member)
		response = self.client.get(reverse('project_feedback', args=[self.idea.id]))

		self.assertEqual(response.status_code, 200, response.data)
		self.assertFalse(response.data['submitted'])
		self.assertEqual(response.data['application_type'], 'team')


class CallRestrictionSemanticsTests(TestCase):
	def setUp(self):
		ensure_role_groups()
		self.industry = Industry.objects.create(id=3, code='biz', label='Business')
		self.owner = User.objects.create_user(username='call-owner-open', password='test-pass-123')
		self.non_uvt_user = User.objects.create_user(username='external-user', email='external@example.com', password='test-pass-123')

	def _create_idea(self, slug, call, restrictions=None):
		today = now().date()
		return IdeaPost.objects.create(
			user=self.owner,
			nume=f'Idea for {slug}',
			industrie=self.industry,
			descriere='Test description',
			data_inceput=today,
			data_final=today + timedelta(days=10),
			nr_max_de_utilizatori=3,
			isPending=False,
			uvt_category=call,
			uvt_restrictions=restrictions or [],
		)

	def test_call_without_restriction_is_not_uvt_only(self):
		open_call = Call.objects.create(name='Open Call', slug='open-call', owner=self.owner)
		idea = self._create_idea('open-call', open_call)

		can_apply, error = check_can_apply_to_uvt_idea(self.non_uvt_user, idea)

		self.assertTrue(can_apply)
		self.assertIsNone(error)

	def test_all_uvt_call_still_blocks_non_uvt_user(self):
		all_uvt_call = Call.objects.create(name='All UVT Call', slug='all-uvt-call', owner=self.owner, restriction_faculty='ALL_UVT')
		idea = self._create_idea('all-uvt-call', all_uvt_call)

		can_apply, error = check_can_apply_to_uvt_idea(self.non_uvt_user, idea)

		self.assertFalse(can_apply)
		self.assertEqual(error, 'This project is exclusively for students from West University of Timisoara.')


class RegistrationsPanelDataTests(TestCase):
	def setUp(self):
		ensure_role_groups()
		self.client = APIClient()
		self.industry = Industry.objects.create(id=4, code='law', label='Law')
		self.call_owner = User.objects.create_user(username='call-owner-panel', password='test-pass-123')
		self.call_owner.profile.role = 'call_owner'
		self.call_owner.profile.save()
		self.initiator = User.objects.create_user(username='initiator-panel', password='test-pass-123')
		self.initiator.profile.role = 'initiator'
		self.initiator.profile.save()
		self.admin = User.objects.create_user(username='admin-panel', password='test-pass-123')
		self.admin.profile.role = 'admin'
		self.admin.profile.save()
		self.call = Call.objects.create(name='Registration Call', slug='registration-call', owner=self.call_owner)
		today = now().date()
		self.pending_project = IdeaPost.objects.create(
			user=self.initiator,
			nume='Pending Call Challenge',
			industrie=self.industry,
			descriere='Awaiting moderation',
			data_inceput=today,
			data_final=today + timedelta(days=7),
			nr_max_de_utilizatori=4,
			enable_disable=False,
			isPending=True,
			uvt_category=self.call,
		)

	def test_call_owner_registrations_include_owned_calls_and_child_projects(self):
		self.client.force_authenticate(self.call_owner)

		response = self.client.get(reverse('initiator_registrations'))

		self.assertEqual(response.status_code, 200, response.data)
		self.assertEqual(response.data['projects'], [])
		self.assertEqual(len(response.data['owned_calls']), 1)
		owned_call = response.data['owned_calls'][0]
		self.assertEqual(owned_call['id'], self.call.id)
		self.assertEqual(owned_call['pending_project_count'], 1)
		self.assertEqual(len(owned_call['projects']), 1)
		self.assertEqual(owned_call['projects'][0]['id'], self.pending_project.id)
		self.assertEqual(owned_call['projects'][0]['status_label'], 'pending')
		self.assertTrue(owned_call['projects'][0]['can_moderate_post'])
		self.assertFalse(owned_call['projects'][0]['can_edit_post'])

	def test_initiator_registrations_mark_own_projects_as_editable(self):
		self.client.force_authenticate(self.initiator)

		response = self.client.get(reverse('initiator_registrations'))

		self.assertEqual(response.status_code, 200, response.data)
		self.assertEqual(len(response.data['projects']), 1)
		project = response.data['projects'][0]
		self.assertEqual(project['id'], self.pending_project.id)
		self.assertTrue(project['can_edit_post'])
		self.assertFalse(project['can_moderate_post'])

	def test_admin_view_as_list_includes_call_owners(self):
		self.client.force_authenticate(self.admin)

		response = self.client.get(reverse('list_initiators'))

		self.assertEqual(response.status_code, 200, response.data)
		roles_by_id = {item['id']: item['role'] for item in response.data['initiators']}
		self.assertEqual(roles_by_id[self.call_owner.id], 'call_owner')


class ApplicationLifecycleTests(TestCase):
	"""Tests for individual application withdraw, acceptance guard, and post date validation."""

	def setUp(self):
		ensure_role_groups()
		self.client = APIClient()
		self.industry = Industry.objects.create(id=10, code='lc', label='Lifecycle')
		self.coordinator = User.objects.create_user(username='lc-coordinator', password='test-pass-123')
		self.coordinator.profile.role = 'initiator'
		self.coordinator.profile.save()
		self.student = User.objects.create_user(username='lc-student', password='test-pass-123')
		self.student.profile.role = 'student'
		self.student.profile.save(update_fields=['role'])
		today = now().date()
		self.idea = IdeaPost.objects.create(
			user=self.coordinator,
			nume='Lifecycle Challenge',
			industrie=self.industry,
			descriere='Test lifecycle',
			data_inceput=today,
			data_final=today + timedelta(days=10),
			nr_max_de_utilizatori=3,
			isPending=False,
		)

	def test_student_can_withdraw_pending_application(self):
		"""A student with a pending application can withdraw it and status becomes 'withdrawn'."""
		app = IdeaApplication.objects.create(user=self.student, idea_post=self.idea, status='pending')
		self.client.force_authenticate(self.student)

		response = self.client.delete(reverse('withdraw-individual-application', args=[self.idea.id]))

		self.assertEqual(response.status_code, 200, response.data)
		app.refresh_from_db()
		self.assertEqual(app.status, 'withdrawn')

	def test_student_cannot_withdraw_confirmed_application(self):
		"""A confirmed application cannot be withdrawn — must return 400."""
		IdeaApplication.objects.create(user=self.student, idea_post=self.idea, status='confirmed')
		self.client.force_authenticate(self.student)

		response = self.client.delete(reverse('withdraw-individual-application', args=[self.idea.id]))

		self.assertEqual(response.status_code, 400, response.data)

	def test_unrelated_coordinator_cannot_accept_applicant(self):
		"""A coordinator who doesn't own the project must not be able to accept applicants."""
		other_coordinator = User.objects.create_user(username='other-lc-coord', password='test-pass-123')
		other_coordinator.profile.role = 'initiator'
		other_coordinator.profile.save()
		IdeaApplication.objects.create(user=self.student, idea_post=self.idea, status='pending')
		self.client.force_authenticate(other_coordinator)

		response = self.client.post(reverse('accept-applicant', args=[self.idea.id, self.student.id]))

		self.assertEqual(response.status_code, 403, response.data)

	def test_create_post_rejects_end_date_before_start_date(self):
		"""A post with data_final < data_inceput must be rejected with a 400 referencing data_final."""
		self.client.force_authenticate(self.coordinator)

		response = self.client.post(
			reverse('create_post'),
			{
				'nume': 'Bad Dates Challenge',
				'industrie': self.industry.id,
				'descriere': 'Testing bad date range',
				'data_inceput': '2030-06-10',
				'data_final': '2030-06-05',
				'nr_max_de_utilizatori': 2,
			},
			format='json',
		)

		self.assertEqual(response.status_code, 400, response.data)
		self.assertIn('data_final', response.data)

	def test_withdraw_nonexistent_application_returns_404(self):
		"""Withdrawing when the student has no application on the idea must return 404."""
		self.client.force_authenticate(self.student)

		response = self.client.delete(reverse('withdraw-individual-application', args=[self.idea.id]))

		self.assertEqual(response.status_code, 404, response.data)
