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
    ListSubheader,
    Stack,
    SwipeableDrawer,
    Tooltip,
    Typography,
    useMediaQuery
} from "@mui/material";
import MuiDrawer from "@mui/material/Drawer";
import MenuIcon from "@mui/icons-material/Menu";
import SchoolIcon from "@mui/icons-material/School";
import EmojiObjectsIcon from "@mui/icons-material/EmojiObjects";
import PersonIcon from "@mui/icons-material/Person";

import { motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { authFetch } from "../../Auth/Utilities/authFetch.jsx";
import SelectContent from "./SelectContent.jsx";
import MenuContent from "./MenuContent.jsx";
import OptionsMenu from "./OptionsMenu.jsx";
import { getMenuItemsForRole } from "./menuConfig.jsx";

const drawerWidth = 240;

const openedMixin = (theme) => ({
    width: drawerWidth,
    transition: theme.transitions.create("width", {
        easing: theme.transitions.easing.easeInOut,
        duration: theme.transitions.duration.standard,
    }),
    overflowX: "hidden",
});

const closedMixin = (theme) => ({
    transition: theme.transitions.create("width", {
        easing: theme.transitions.easing.easeInOut,
        duration: theme.transitions.duration.standard,
    }),
    overflowX: "hidden",
    width: `60px`,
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
            return <SchoolIcon fontSize="small" color="primary" />;
        case "initiator":
            return <EmojiObjectsIcon fontSize="small" sx={{ color: "orange" }} />;
        case "admin":
            return <PersonIcon fontSize="small" color="success" />;
        default:
            return <PersonIcon fontSize="small" color="disabled" />;
    }
};

export default function SideMenu() {
    const [userData, setUserData] = useState(null);
    const [open, setOpen] = useState(true);
    const [mobileOpen, setMobileOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("md"));

    useEffect(() => {
        authFetch("/auth/me/", { method: "GET" })
            .then((res) => res.json())
            .then((data) => setUserData(data))
            .catch((err) => console.error("User fetch error:", err));
    }, []);

    const role = userData?.role || "";
    const menuItems = getMenuItemsForRole(role);
    const fullName = userData
        ? `${userData.first_name || ""} ${userData.last_name || ""}`.trim()
        : "";

    const renderMenuItems = (label, items) => (
        <List
            component="nav"
            dense
            subheader={open ? <ListSubheader>{label}</ListSubheader> : null}
            sx={{ px: 1 }}
        >
            {items.map((item, index) => (
                <Tooltip title={!open ? item.text : ""} placement="right" key={index}>
                    <ListItemButton
                        selected={location.pathname === item.path}
                        onClick={() => {
                            navigate(item.path);
                            if (isMobile) setMobileOpen(false);
                        }}
                        sx={{ justifyContent: open ? "initial" : "center", px: 2 }}
                    >
                        <ListItemIcon
                            sx={{
                                minWidth: 0,
                                mr: open ? 2 : "auto",
                                color: location.pathname === item.path ? "primary.main" : "text.secondary",
                                justifyContent: "center",
                            }}
                        >
                            {item.icon && React.createElement(item.icon)}
                        </ListItemIcon>
                        {open && (
                            <ListItemText
                                primary={item.text}
                                primaryTypographyProps={{ fontSize: "0.875rem" }}
                            />
                        )}
                    </ListItemButton>
                </Tooltip>
            ))}
        </List>
    );

    const drawerContent = (
        <Box display="flex" flexDirection="column" height="100%">
            {/* Header */}
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: open ? "space-between" : "center",
                    px: 1.5,
                    py: 2,
                }}
            >
                <Box
                    component={motion.div}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigate("/")}
                    sx={{
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        pr: 1,
                    }}
                >
                    {open && <SelectContent />}
                </Box>

                <IconButton onClick={() => setOpen(!open)}>
                    <MenuIcon />
                </IconButton>
            </Box>

            <Divider />

            {/* Menu */}
            <Box flexGrow={1}>
                {menuItems.length > 0
                    ? renderMenuItems(role.charAt(0).toUpperCase() + role.slice(1), menuItems)
                    : <MenuContent />}
            </Box>

            <Divider />

            {/* Footer */}
            <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 2, py: 2 }}>
                {open && (
                    <Avatar
                        alt={fullName || userData?.username}
                        src="/static/images/avatar/7.jpg"
                        sx={{
                            width: 40,
                            height: 40,
                            border: "2px solid",
                            borderColor: "primary.main",
                            boxShadow: 2,
                        }}
                    />
                )}
                {open && (
                    <Box flexGrow={1}>
                        <Typography variant="body2" fontWeight={500}>
                            {fullName || userData?.username}
                        </Typography>
                        <Tooltip
                            title={
                                (() => {
                                    switch (role) {
                                        case "initiator":
                                            return "You are an initiator";
                                        case "admin":
                                            return "You are an admin";
                                        case "student":
                                            return "You are a student";
                                        default:
                                            return "You are a guest";
                                    }
                                })()
                            }
                            arrow
                        >
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 0.5,
                                    textTransform: "capitalize",
                                    transition: "all 0.3s ease",
                                    "&:hover": {
                                        color: "primary.main",
                                        transform: "scale(1.05)",
                                    },
                                }}
                            >
                                <Box
                                    component={motion.span}
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.4 }}
                                    sx={{ display: "flex", alignItems: "center" }}
                                >
                                    {getRoleIcon(role)}
                                </Box>
                                {role || "Guest"}
                            </Typography>
                        </Tooltip>
                    </Box>
                )}
                <OptionsMenu />
            </Stack>
        </Box>
    );

    if (!userData) {
        return (
            <Box sx={{ width: drawerWidth, p: 3 }}>
                <Typography variant="body2">Loading menu...</Typography>
            </Box>
        );
    }

    return isMobile ? (
        <SwipeableDrawer
            open={mobileOpen}
            onOpen={() => setMobileOpen(true)}
            onClose={() => setMobileOpen(false)}
            sx={{ '& .MuiDrawer-paper': { width: drawerWidth } }}
        >
            {drawerContent}
        </SwipeableDrawer>
    ) : (
        <Drawer variant="permanent" open={open}>
            {drawerContent}
        </Drawer>
    );
}
