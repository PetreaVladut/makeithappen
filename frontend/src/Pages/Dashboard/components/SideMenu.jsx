import * as React from "react";
import { styled, useTheme } from "@mui/material/styles";
import {
    Avatar,
    Box,
    Divider,
    IconButton,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Stack,
    SwipeableDrawer,
    Tooltip,
    Typography,
    useMediaQuery
} from "@mui/material";
import MuiDrawer from "@mui/material/Drawer";
import MenuIcon from "@mui/icons-material/Menu";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import SchoolIcon from "@mui/icons-material/School";
import EmojiObjectsIcon from "@mui/icons-material/EmojiObjects";
import PersonIcon from "@mui/icons-material/Person";
import PeopleIcon from "@mui/icons-material/People";
import LogoutIcon from "@mui/icons-material/Logout";

import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { authFetch } from "../../Auth/Utilities/authFetch.jsx";
import SelectContent from "./SelectContent.jsx";
import keycloak from "../../Auth/Utilities/keycloak.js";
import { getMenuItemsForRole } from "./menuConfig.jsx";
import { getShortDisplayName } from "../../../utils/nameUtils.js";

const drawerWidth = 260;

const openedMixin = (theme) => ({
    width: drawerWidth,
    transition: theme.transitions.create("width", {
        easing: theme.transitions.easing.easeInOut,
        duration: 300,
    }),
    overflowX: "hidden",
    background: 'linear-gradient(180deg, rgba(10, 15, 30, 0.98) 0%, rgba(15, 23, 42, 0.98) 100%)',
    borderRight: '1px solid rgba(51, 167, 73, 0.15)',
});

const closedMixin = (theme) => ({
    transition: theme.transitions.create("width", {
        easing: theme.transitions.easing.easeInOut,
        duration: 300,
    }),
    overflowX: "hidden",
    width: `90px`,
    background: 'linear-gradient(180deg, rgba(10, 15, 30, 0.98) 0%, rgba(15, 23, 42, 0.98) 100%)',
    borderRight: '1px solid rgba(51, 167, 73, 0.15)',
});

const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop) => prop !== "open" })(
    ({ theme, open }) => ({
        width: drawerWidth,
        flexShrink: 0,
        whiteSpace: "nowrap",
        boxSizing: "border-box",
        ...(open && {
            ...openedMixin(theme),
            '& .MuiDrawer-paper': openedMixin(theme),
        }),
        ...(!open && {
            ...closedMixin(theme),
            '& .MuiDrawer-paper': closedMixin(theme),
        }),
    })
);

const getRoleIcon = (role) => {
    switch (role) {
        case "student":
            return <SchoolIcon fontSize="small" sx={{ color: "#33A749" }} />;
        case "initiator":
            return <EmojiObjectsIcon fontSize="small" sx={{ color: "#C7DA2C" }} />;
        case "delegate":
            return <PeopleIcon fontSize="small" sx={{ color: "#9c27b0" }} />;
        case "call_owner":
            return <EmojiObjectsIcon fontSize="small" sx={{ color: "#ff9800" }} />;
        case "admin":
            return <PersonIcon fontSize="small" sx={{ color: "#33A749" }} />;
        case "sub_admin":
            return <PersonIcon fontSize="small" sx={{ color: "#ec407a" }} />;
        default:
            return <PersonIcon fontSize="small" color="disabled" />;
    }
};

const getRoleBadgeColor = (role) => {
    switch (role) {
        case "student": return "#33A749";
        case "initiator": return "#C7DA2C";
        case "delegate": return "#9c27b0";
        case "call_owner": return "#ff9800";
        case "admin": return "#33A749";
        case "sub_admin": return "#ec407a"; // roz (pink)
        default: return "#666";
    }
};

const getRoleLabel = (role) => {
    if (role === "sub_admin") return "Sub Admin";
    if (role === "admin") return "Admin";
    if (role === "delegate") return "Delegate";
    if (role === "call_owner") return "Call Owner";
    if (role === "student") return "Student";
    if (role === "initiator") return "Initiator";
    return role || "Guest";
};

export default function SideMenu() {
    const [userData, setUserData] = useState(null);
    const [open, setOpen] = useState(true);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [hoveredItem, setHoveredItem] = useState(null);
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("md"));

    const fetchUserData = () => {
        authFetch("/auth/me/", { method: "GET" })
            .then((res) => res.json())
            .then((data) => setUserData(data))
            .catch((err) => console.error("User fetch error:", err));
    };

    useEffect(() => {
        fetchUserData();

        // Listen for role update events
        const handleRoleUpdate = (event) => {
            if (event.detail) {
                setUserData(event.detail);
            } else {
                // If no data in event, refresh from server
                fetchUserData();
            }
        };

        window.addEventListener('userRoleUpdated', handleRoleUpdate);

        return () => {
            window.removeEventListener('userRoleUpdated', handleRoleUpdate);
        };
    }, []);

    const handleLogout = () => {
        const username = userData?.username;
        if (username && username.endsWith("_euvt") && keycloak && typeof keycloak.logout === "function") {
            keycloak.logout({
                redirectUri: `${window.location.origin}/login`,
            });
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
        } else {
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
            navigate("/login");
        }
    };

    const role = userData?.role || "";

    // UVT Projects (student): show if @e-uvt.ro email OR all academic fields completed
    const email = (userData?.email || '').trim().toLowerCase();
    const isEuvtEmail = !!email && email.endsWith('@e-uvt.ro');
    const mainAcademic = [userData?.faculty, userData?.study_type, userData?.study_program, userData?.specialization, userData?.study_year];
    const allAcademicComplete = userData && mainAcademic.every(v => v != null && String(v).trim() !== '');
    const isUvtStudent = isEuvtEmail || allAcademicComplete;

    const permissions = userData?.permissions || [];
    const menuItems = getMenuItemsForRole(role, isUvtStudent, permissions);
    const fullName = userData
        ? getShortDisplayName(userData.first_name, userData.last_name)
        : "";

    const renderMenuItems = (items) => (
        <List component="nav" sx={{ px: 1.5, py: 0 }}>
            {items.map((item, index) => {
                const isActive =
                    location.pathname === item.path ||
                    (item.path === "/uvt-projects" && location.pathname.startsWith("/uvt-projects"));
                const isHovered = hoveredItem === index;

                return (
                    <Tooltip
                        title={!open ? item.text : ""}
                        placement="right"
                        key={index}
                        arrow
                    >
                        <ListItemButton
                            component={motion.div}
                            whileHover={{ x: 4 }}
                            whileTap={{ scale: 0.98 }}
                            selected={isActive}
                            onMouseEnter={() => setHoveredItem(index)}
                            onMouseLeave={() => setHoveredItem(null)}
                            onClick={() => {
                                navigate(item.path);
                                if (isMobile) setMobileOpen(false);
                            }}
                            sx={{
                                justifyContent: open ? "initial" : "center",
                                px: 2,
                                py: 0.9,
                                my: 0.25,
                                borderRadius: 2,
                                position: 'relative',
                                overflow: 'hidden',
                                transition: 'all 0.2s ease',
                                backgroundColor: isActive
                                    ? 'rgba(51, 167, 73, 0.15)'
                                    : isHovered
                                        ? 'rgba(51, 167, 73, 0.08)'
                                        : 'transparent',
                                '&::before': isActive ? {
                                    content: '""',
                                    position: 'absolute',
                                    left: 0,
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    width: 4,
                                    height: '60%',
                                    borderRadius: '0 4px 4px 0',
                                    background: 'linear-gradient(180deg, #C7DA2C 0%, #33A749 100%)',
                                } : {},
                                '&:hover': {
                                    backgroundColor: 'rgba(51, 167, 73, 0.12)',
                                },
                            }}
                        >
                            <ListItemIcon
                                sx={{
                                    minWidth: 0,
                                    mr: open ? 2 : "auto",
                                    justifyContent: "center",
                                    color: isActive ? "#33A749" : isHovered ? "#C7DA2C" : "rgba(255,255,255,0.6)",
                                    transition: 'color 0.2s ease',
                                }}
                            >
                                {item.icon && React.createElement(item.icon, {
                                    sx: { fontSize: 22 }
                                })}
                            </ListItemIcon>
                            <AnimatePresence>
                                {open && (
                                    <ListItemText
                                        component={motion.div}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -10 }}
                                        transition={{ duration: 0.2 }}
                                        primary={item.text}
                                        primaryTypographyProps={{
                                            fontSize: "0.9rem",
                                            fontWeight: isActive ? 600 : 400,
                                            color: isActive ? "#fff" : "rgba(255,255,255,0.8)",
                                        }}
                                    />
                                )}
                            </AnimatePresence>
                        </ListItemButton>
                    </Tooltip>
                );
            })}
        </List>
    );

    const drawerContent = (
        <Box display="flex" flexDirection="column" height="100%">
            {/* Header with gradient */}
            <Box
                sx={{
                    background: 'linear-gradient(90deg, #064b76 0%, #3daa4a 100%)',
                    p: 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: open ? "space-between" : "center",
                    minHeight: 58,
                }}
            >
                <AnimatePresence>
                    {open && (
                        <Box
                            component={motion.div}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => navigate("/")}
                            sx={{
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                            }}
                        >
                            <SelectContent />
                        </Box>
                    )}
                </AnimatePresence>

                <Box
                    component="button"
                    onClick={() => setOpen(!open)}
                    style={{
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        backgroundColor: '#1e2a3a',
                        border: '1px solid rgba(255,255,255,0.2)',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                    }}
                    sx={{
                        '&:hover': {
                            backgroundColor: '#2a3a4a !important',
                            borderColor: 'rgba(255,255,255,0.4)',
                        }
                    }}
                >
                    {open ? <ChevronLeftIcon /> : <MenuIcon />}
                </Box>
            </Box>

            {/* Navigation Label */}
            <AnimatePresence>
                {open && (
                    <Box
                        component={motion.div}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        sx={{ px: 3, pt: 1.5, pb: 0.5 }}
                    >
                        <Typography
                            variant="overline"
                            sx={{
                                color: 'rgba(255,255,255,0.4)',
                                letterSpacing: 2,
                                fontSize: '0.7rem',
                                fontWeight: 600,
                            }}
                        >
                            Navigation
                        </Typography>
                    </Box>
                )}
            </AnimatePresence>

            {/* Menu Items */}
            <Box flexGrow={1} sx={{ py: 0.5 }}>
                {menuItems.length > 0 && renderMenuItems(menuItems)}
            </Box>

            <Box sx={{ px: 2 }}>
                <Divider sx={{
                    borderColor: 'rgba(51, 167, 73, 0.2)',
                    '&::before, &::after': {
                        borderColor: 'rgba(51, 167, 73, 0.2)',
                    }
                }} />
            </Box>

            {/* User Profile Footer */}
            <Stack
                direction="row"
                alignItems="center"
                sx={{
                    p: 1,
                    m: 1,
                    borderRadius: 2,
                    minWidth: 0,
                    justifyContent: open ? 'space-between' : 'center',
                }}
            >
                {/* Profile Click Area */}
                <Tooltip title={!open ? fullName || userData?.username : ''} placement="right" arrow>
                    <Box
                        onClick={() => navigate('/profile')}
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: open ? 'flex-start' : 'center',
                            gap: open ? 1.5 : 0,
                            cursor: 'pointer',
                            borderRadius: 2,
                            p: open ? 1 : 0.5,
                            flexGrow: open ? 1 : 0,
                            minWidth: open ? 0 : 'auto',
                            overflow: 'hidden',
                            transition: 'background-color 0.2s ease',
                            '&:hover': {
                                backgroundColor: 'rgba(51, 167, 73, 0.08)',
                            }
                        }}
                    >
                        <Box
                            component={motion.div}
                            whileHover={{ scale: 1.1 }}
                            sx={{ position: 'relative', flexShrink: 0 }}
                        >
                            <Avatar
                                alt={fullName || userData?.username}
                                src="/static/images/avatar/7.jpg"
                                sx={{
                                    width: 38,
                                    height: 38,
                                    border: "3px solid",
                                    borderColor: getRoleBadgeColor(role),
                                    boxShadow: `0 0 12px ${getRoleBadgeColor(role)}40`,
                                }}
                            />
                            {/* Online indicator */}
                            <Box
                                sx={{
                                    position: 'absolute',
                                    bottom: 2,
                                    right: 2,
                                    width: 10,
                                    height: 10,
                                    borderRadius: '50%',
                                    backgroundColor: '#33A749',
                                    border: '2px solid rgba(10, 15, 30, 0.98)',
                                }}
                            />
                        </Box>

                        <AnimatePresence>
                            {open && (
                                <Box
                                    component={motion.div}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -10 }}
                                    sx={{ minWidth: 0, overflow: 'hidden', flex: 1 }}
                                >
                                    <Typography
                                        variant="body2"
                                        fontWeight={600}
                                        sx={{
                                            color: 'white',
                                            lineHeight: 1.2,
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                        }}
                                    >
                                        {fullName || userData?.username}
                                    </Typography>
                                    <Stack direction="row" alignItems="center" spacing={0.5}>
                                        {getRoleIcon(role)}
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                color: getRoleBadgeColor(role),
                                                fontWeight: 500,
                                            }}
                                        >
                                            {getRoleLabel(role)}
                                        </Typography>
                                    </Stack>
                                </Box>
                            )}
                        </AnimatePresence>
                    </Box>
                </Tooltip>

                {/* Logout Button - Separate */}
                {open && (
                    <Box
                        component="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleLogout();
                        }}
                        style={{
                            width: 38,
                            height: 38,
                            flexShrink: 0,
                            borderRadius: '50%',
                            backgroundColor: '#1e2a3a',
                            border: '1px solid rgba(255,255,255,0.2)',
                            color: 'rgba(255, 255, 255, 0.8)',
                            marginLeft: 4,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                        }}
                        sx={{
                            '& svg': {
                                transition: 'color 0.2s ease', // Faster transition for icon
                            },
                            '&:hover': {
                                backgroundColor: 'rgba(239, 68, 68, 0.3) !important',
                                borderColor: 'rgba(239, 68, 68, 0.5)',
                                color: '#ef4444 !important',
                                '& svg': {
                                    color: '#ef4444 !important',
                                }
                            }
                        }}
                    >
                        <LogoutIcon fontSize="small" />
                    </Box>
                )}
            </Stack>
        </Box>
    );

    if (!userData) {
        return (
            <Box
                sx={{
                    width: drawerWidth,
                    p: 3,
                    background: 'linear-gradient(180deg, rgba(10, 15, 30, 0.98) 0%, rgba(15, 23, 42, 0.98) 100%)',
                    height: '100vh',
                }}
            >
                <Box
                    component={motion.div}
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                >
                    <Typography variant="body2" color="rgba(255,255,255,0.5)">
                        Loading...
                    </Typography>
                </Box>
            </Box>
        );
    }

    return isMobile ? (
        <SwipeableDrawer
            open={mobileOpen}
            onOpen={() => setMobileOpen(true)}
            onClose={() => setMobileOpen(false)}
            sx={{
                '& .MuiDrawer-paper': {
                    width: drawerWidth,
                    background: 'linear-gradient(180deg, rgba(10, 15, 30, 0.98) 0%, rgba(15, 23, 42, 0.98) 100%)',
                    borderRight: '1px solid rgba(51, 167, 73, 0.15)',
                }
            }}
        >
            {drawerContent}
        </SwipeableDrawer>
    ) : (
        <Drawer variant="permanent" open={open}>
            {drawerContent}
        </Drawer>
    );
}
