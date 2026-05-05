from datetime import timedelta

from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse
from django.utils.timezone import now
from rest_framework.test import APIClient

from applications.models import IdeaApplication, Notification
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
