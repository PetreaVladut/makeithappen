from django.urls import path

from .models import IdeaPost
from .views import create_post, get_posts, delete_post, update_post, get_industries, get_user_posts, create_team, \
    join_team, delete_team, kick_member, transfer_founder, get_team_members, accept_post, reject_post, get_public_posts, \
    leave_team, get_uvt_collective_posts, send_post_delete_code, confirm_delete_post, \
    list_calls, admin_calls, admin_call_detail, admin_calls_reorder, request_post_revision

urlpatterns = [
    path('posts/create/', create_post, name='create_post'),
    path('posts/all/', get_posts, name='all_posts'),
    path('posts/public/', get_public_posts, name='get_public_posts'),
    path('posts/uvt-collective/', get_uvt_collective_posts, name='get_uvt_collective_posts'),
    path('posts/delete/<int:post_id>/', delete_post, name='delete-post'),
    path('posts/<int:post_id>/send-delete-code/', send_post_delete_code, name='send-post-delete-code'),
    path('posts/<int:post_id>/confirm-delete/', confirm_delete_post, name='confirm-post-delete'),
    path('posts/update/<int:post_id>/', update_post, name='update_post'),
    path('posts/industries/', get_industries, name='industries'),
    path('posts/my-posts/', get_user_posts, name='my-posts'),
    path("posts/team/create/", create_team, name='create-team'),
    path("posts/team/join/", join_team, name='join-team'),
    path("posts/team/delete/", delete_team, name='delete-team'),
    path("posts/team/leave/", leave_team, name='leave-team'),
    path("posts/team/kick/", kick_member, name='kick-member'),
    path("posts/team/transfer-founder/", transfer_founder, name='transfer-founder'),
    path("posts/team/about/", get_team_members, name="about-team"),
    path("posts/<int:post_id>/accept/", accept_post, name="accept-post"),
    path("posts/<int:post_id>/reject/", reject_post, name="reject-post"),
    path("posts/<int:post_id>/request-revision/", request_post_revision, name="request-post-revision"),
    path('posts/uvt-categories/', list_calls, name='list_calls'),
    path('posts/uvt-categories/admin/', admin_calls, name='admin_calls'),
    path('posts/uvt-categories/admin/reorder/', admin_calls_reorder, name='admin_calls_reorder'),
    path('posts/uvt-categories/admin/<int:category_id>/', admin_call_detail, name='admin_call_detail'),
]

