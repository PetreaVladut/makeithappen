from django.contrib.auth.models import Group, Permission


PERMISSION_DEFINITIONS = [
    ("view_dashboard_home_student", "Can view the student dashboard home"),
    ("apply_to_projects", "Can apply to projects"),
    ("create_teams", "Can create teams"),
    ("view_team_workspace", "Can view the team workspace"),
    ("access_call_owner_portal", "Can access call-owner features"),
    ("access_admin_panel", "Can access the admin panel"),
    ("view_users", "Can view users in the admin area"),
    ("manage_users", "Can update users in the admin area"),
    ("delete_users", "Can delete users in the admin area"),
    ("view_activity_logs", "Can view activity logs"),
    ("view_admin_team_stats", "Can view admin team statistics"),
    ("view_initiator_directory", "Can list initiators for delegation or view-as flows"),
    ("view_institutions", "Can view institutions"),
    ("manage_institutions", "Can create, update, and delete institutions"),
    ("import_institutions", "Can import institutions"),
    ("view_reports", "Can view reported problems"),
    ("resolve_reports", "Can resolve reported problems"),
    ("message_reporters", "Can send messages to reporters"),
    ("create_posts", "Can create posts"),
    ("post_on_behalf", "Can create posts on behalf of another account"),
    ("view_all_posts", "Can view all posts in the admin area"),
    ("moderate_posts", "Can approve or reject posts"),
    ("edit_any_post", "Can edit any post"),
    ("view_admin_calls", "Can view UVT category admin data"),
    ("manage_calls", "Can update or delete calls"),
    ("create_calls", "Can create calls"),
    ("reorder_calls", "Can reorder calls"),
    ("bypass_uvt_project_access", "Can access UVT projects without academic constraints"),
    ("bypass_call_access", "Can access calls without academic constraints"),
    ("view_registrations", "Can view registrations for owned projects"),
    ("view_any_registrations", "Can view registrations for any managed project"),
    ("manage_any_registrations", "Can modify registrations for any managed project"),
    ("export_registrations", "Can export registrations for owned projects"),
    ("export_any_registrations", "Can export registrations for any managed project"),
    ("export_collective_projects", "Can export collective project data"),
]


ROLE_GROUP_NAMES = {
    "student": "role_student",
    "initiator": "role_initiator",
    "delegate": "role_delegate",
    "call_owner": "role_call_owner",
    "admin": "role_admin",
    "sub_admin": "role_sub_admin",
}


STUDENT_FEATURE_PERMISSION_CODES = {
    "view_dashboard_home_student",
    "apply_to_projects",
    "create_teams",
    "view_team_workspace",
}


ROLE_PERMISSION_CODES = {
    "student": {
        *STUDENT_FEATURE_PERMISSION_CODES,
    },
    "initiator": {
        *STUDENT_FEATURE_PERMISSION_CODES,
        "create_posts",
        "bypass_uvt_project_access",
        "bypass_call_access",
        "view_registrations",
        "export_registrations",
    },
    "delegate": {
        *STUDENT_FEATURE_PERMISSION_CODES,
        "create_posts",
        "post_on_behalf",
        "bypass_call_access", #bypass group specific viewing restrictions
        "view_initiator_directory",
    },
    "call_owner": {
        *STUDENT_FEATURE_PERMISSION_CODES,
        "access_call_owner_portal",
        "access_admin_panel",
        "create_posts",
        "create_calls",
        "manage_calls",
        "view_all_posts", #can view all posts in the admin area
        "view_users",
        "view_activity_logs",
        "view_admin_team_stats",
        "view_institutions",
        "view_reports",
        "view_admin_calls",
        "view_registrations",
        "export_registrations",
    },
    "admin": {
        *STUDENT_FEATURE_PERMISSION_CODES,
        "access_admin_panel",
        "create_posts",
        "post_on_behalf",
        "view_all_posts",
        "moderate_posts",
        "edit_any_post",
        "view_users",
        "manage_users",
        "delete_users",
        "view_activity_logs",
        "view_admin_team_stats",
        "view_initiator_directory",
        "view_institutions",
        "manage_institutions",
        "import_institutions",
        "view_reports",
        "resolve_reports",
        "message_reporters",
        "view_admin_calls",
        "manage_calls",
        "create_calls",
        "reorder_calls",
        "bypass_uvt_project_access",
        "bypass_call_access",
        "view_registrations",
        "view_any_registrations",
        "manage_any_registrations",
        "export_registrations",
        "export_any_registrations",
        "export_collective_projects",
    },
    "sub_admin": {
        *STUDENT_FEATURE_PERMISSION_CODES,
        "access_admin_panel",
        "view_all_posts",
        "view_users",
        "view_activity_logs",
        "view_admin_team_stats",
        "view_initiator_directory",
        "view_institutions",
        "view_reports",
        "view_admin_calls",
        "bypass_uvt_project_access",
        "bypass_call_access",
        "view_any_registrations",
        "export_any_registrations",
        "export_collective_projects",
    },
}


def get_all_permission_codes():
    return tuple(code for code, _ in PERMISSION_DEFINITIONS)


def ensure_role_groups():
    permission_ids = {
        permission.codename: permission.id
        for permission in Permission.objects.filter(
            content_type__app_label="authmain",
            codename__in=get_all_permission_codes(),
        )
    }
    groups = {}
    for role, group_name in ROLE_GROUP_NAMES.items():
        group, _ = Group.objects.get_or_create(name=group_name)
        target_ids = [
            permission_ids[code]
            for code in ROLE_PERMISSION_CODES.get(role, set())
            if code in permission_ids
        ]
        group.permissions.set(target_ids)
        groups[role] = group
    return groups


def sync_user_role_group(user):
    if not getattr(user, "is_authenticated", False):
        return

    profile = getattr(user, "profile", None)
    if profile is None:
        return

    groups = ensure_role_groups()
    role_group_names = tuple(ROLE_GROUP_NAMES.values())
    role_groups = Group.objects.filter(name__in=role_group_names)
    if role_groups.exists():
        user.groups.remove(*role_groups)

    target_group = groups.get(profile.role)
    if target_group is not None:
        user.groups.add(target_group)

    if hasattr(user, "_cached_permission_codes"):
        delattr(user, "_cached_permission_codes")


def get_user_permission_codes(user):
    if not getattr(user, "is_authenticated", False):
        return set()

    cached_codes = getattr(user, "_cached_permission_codes", None)
    if cached_codes is not None:
        return cached_codes

    if user.is_superuser:
        codes = set(get_all_permission_codes())
    else:
        codes = {
            permission.split(".", 1)[1]
            for permission in user.get_all_permissions()
            if permission.startswith("authmain.")
        }
        # Keep effective permissions aligned with profile role even if group sync is stale.
        profile = getattr(user, "profile", None)
        role = getattr(profile, "role", None)
        if role:
            codes.update(ROLE_PERMISSION_CODES.get(role, set()))

    user._cached_permission_codes = codes
    return codes


def user_has_permission(user, code):
    return code in get_user_permission_codes(user)


def user_has_any_permission(user, codes):
    return bool(get_user_permission_codes(user).intersection(codes))