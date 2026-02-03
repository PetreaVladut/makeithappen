import HomeIcon from '@mui/icons-material/Home';
import WorkspacesIcon from '@mui/icons-material/Workspaces';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EmojiObjectsIcon from '@mui/icons-material/EmojiObjects';
import DashboardIcon from '@mui/icons-material/Dashboard';
import InsightsIcon from '@mui/icons-material/Insights';
import PersonIcon from "@mui/icons-material/Person";
import SchoolIcon from "@mui/icons-material/School";

export const getMenuItemsForRole = (role = "", isUvtStudent = false) => {
    const base = [
        { text: "Home", icon: HomeIcon, path: "/dashboard" },
    ];

    // UVT Projects: admins, sub-admins, and UVT students; initiators and delegates can see (but not apply)
    const showUvtMenu = isUvtStudent || role === "admin" || role === "sub_admin" || role === "initiator" || role === "delegate";
    const uvtMenu = showUvtMenu ? [
        { text: "UVT Projects", icon: SchoolIcon, path: "/uvt-projects" },
    ] : [];

    const student = [
        { text: "Applied", icon: WorkspacesIcon, path: "/applied-projects" },
        { text: "Accepted", icon: CheckCircleIcon, path: "/accepted-projects" },
        { text: "Rejected", icon: CancelIcon, path: "/rejected-projects" },
        { text: "Team", icon: WorkspacesIcon, path: "/team" }
    ];


    const initiator = [
        { text: "My Ideas", icon: EmojiObjectsIcon, path: "/my-ideas" },
    ];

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

    // Delegate has same menu as initiator - can post ideas on behalf of others
    if (role === "delegate") {
        return [...base, ...uvtMenu, ...student, ...initiator];
    }

    return base;
};
