import HomeIcon from '@mui/icons-material/Home';
import WorkspacesIcon from '@mui/icons-material/Workspaces';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EmojiObjectsIcon from '@mui/icons-material/EmojiObjects';
import DashboardIcon from '@mui/icons-material/Dashboard';
import InsightsIcon from '@mui/icons-material/Insights';
import PersonIcon from "@mui/icons-material/Person";

export const getMenuItemsForRole = (role = "") => {
    const base = [
        { text: "Home", icon: HomeIcon, path: "/Dashboard" },
    ];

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

    if (role === "admin") {
        return [...base, ...adminOnly, ...student, ...initiator];
    }

    if (role === "student") {
        return [...base, ...student];
    }

    if (role === "initiator") {
        return [...base, ...student, ...initiator];
    }

    return base;
};
