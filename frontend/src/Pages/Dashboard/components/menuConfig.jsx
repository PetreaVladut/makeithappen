import HomeIcon from '@mui/icons-material/Home';
import WorkspacesIcon from '@mui/icons-material/Workspaces';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EmojiObjectsIcon from '@mui/icons-material/EmojiObjects';
import DashboardIcon from '@mui/icons-material/Dashboard';
import InsightsIcon from '@mui/icons-material/Insights';
import PersonIcon from "@mui/icons-material/Person";
import SchoolIcon from "@mui/icons-material/School";
import AssignmentIcon from '@mui/icons-material/Assignment';
import CampaignIcon from '@mui/icons-material/Campaign';

export const VIEW_DASHBOARD_HOME_STUDENT_PERMISSION = 'view_dashboard_home_student';
export const APPLY_TO_PROJECTS_PERMISSION = 'apply_to_projects';
export const CREATE_TEAMS_PERMISSION = 'create_teams';
export const VIEW_TEAM_WORKSPACE_PERMISSION = 'view_team_workspace';

export const getMenuItemsForRole = (role = "", isUvtStudent = false, permissions = []) => {
    const canViewDashboardHomeStudent = permissions.includes(VIEW_DASHBOARD_HOME_STUDENT_PERMISSION);
    const canApplyToProjects = permissions.includes(APPLY_TO_PROJECTS_PERMISSION);
    const canViewTeamWorkspace = permissions.includes(VIEW_TEAM_WORKSPACE_PERMISSION) && role !== 'initiator' && role !== 'call_owner';
    const canUseApplicationPanels = canApplyToProjects && role !== 'initiator';
    const base = canViewDashboardHomeStudent ? [
        { text: "Home", icon: HomeIcon, path: "/dashboard" },
    ] : [];

    const canCreateCall = permissions.includes('create_calls');
    const canViewCalls = permissions.includes('view_admin_calls');
    const canViewRegistrations = permissions.includes('view_registrations') || permissions.includes('view_any_registrations');
    const canAccessAdminPanel = permissions.includes('access_admin_panel');

    const showUvtMenu = canViewDashboardHomeStudent || canApplyToProjects || permissions.includes('create_posts') || canCreateCall || canViewCalls;
    const uvtMenu = showUvtMenu ? [
        { text: "Calls", icon: SchoolIcon, path: "/uvt-projects" },
    ] : [];

    const student = [
        ...(canUseApplicationPanels ? [
            { text: "Applied", icon: WorkspacesIcon, path: "/applied-projects" },
            { text: "Accepted", icon: CheckCircleIcon, path: "/accepted-projects" },
            { text: "Rejected", icon: CancelIcon, path: "/rejected-projects" },
        ] : []),
        ...(canViewTeamWorkspace ? [{ text: "Team", icon: WorkspacesIcon, path: "/team" }] : []),
    ];


    const initiator = [
        { text: "My Ideas", icon: EmojiObjectsIcon, path: "/my-ideas" },
        { text: "Registrations", icon: AssignmentIcon, path: "/registrations" },
    ];

    const initiatorNoRegistrations = [
        { text: "My Ideas", icon: EmojiObjectsIcon, path: "/my-ideas" },
    ];

    const callOwner = [
        ...(canCreateCall ? [{ text: "My Calls", icon: CampaignIcon, path: "/my-calls" }] : []),
        ...(canViewRegistrations ? [{ text: "Registrations", icon: AssignmentIcon, path: "/registrations" }] : []),
        ...(canAccessAdminPanel ? [{ text: "Advanced Dashboard", icon: InsightsIcon, path: "/dashboard/admin" }] : []),
    ];

    const callOwnerWorkspace = [];

    const adminOnly = [
        { text: "Advanced Dashboard", icon: InsightsIcon, path: "/dashboard/admin" },
    ];

    if (role === "admin" || role === "sub_admin") {
        return [...base, ...uvtMenu, ...adminOnly, ...student, ...initiator];
    }

    if (role === "student") {
        return [...base, ...uvtMenu, ...student];
    }

    if (role === "initiator") {
        return [...base, ...uvtMenu, ...student, ...initiator];
    }

    // Delegate: My Ideas but no Registrations (only initiator and admin/sub_admin can use Registrations)
    if (role === "delegate") {
        return [...base, ...uvtMenu, ...student, ...initiatorNoRegistrations];
    }

    if (role === "call_owner" || canCreateCall) {
        return [...base, ...uvtMenu, ...callOwnerWorkspace, ...callOwner];
    }

    return base;
};
