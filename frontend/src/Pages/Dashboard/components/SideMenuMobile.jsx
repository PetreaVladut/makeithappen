import * as React from "react";
import PropTypes from "prop-types";
import {
  Avatar,
  Box,
  Button,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Tooltip,
  Typography,
  drawerClasses,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SchoolIcon from "@mui/icons-material/School";
import EmojiObjectsIcon from "@mui/icons-material/EmojiObjects";
import PersonIcon from "@mui/icons-material/Person";
import PeopleIcon from "@mui/icons-material/People";

import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { authFetch } from "../../Auth/Utilities/authFetch.jsx";
import { getMenuItemsForRole } from "./menuConfig.jsx";
import { getShortDisplayName } from "../../../utils/nameUtils.js";
import OptionsMenu from "./OptionsMenu.jsx";
import { useCreateDialog } from "../CreateDialogContext.jsx";

const getRoleIcon = (role) => {
  switch (role) {
    case "student":
      return <SchoolIcon fontSize="small" color="primary" />;
    case "initiator":
      return <EmojiObjectsIcon fontSize="small" sx={{ color: "warning.main" }} />;
    case "delegate":
      return <PeopleIcon fontSize="small" sx={{ color: "#9c27b0" }} />;
    case "admin":
      return <PersonIcon fontSize="small" color="success" />;
    default:
      return <PersonIcon fontSize="small" color="disabled" />;
  }
};

export default function SideMenuMobile({ open, toggleDrawer }) {
  const [userData, setUserData] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { openDialog } = useCreateDialog();

  const fetchUserData = () => {
    authFetch("/auth/me/", { method: "GET" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => setUserData(data))
      .catch((err) => {
        console.error("User fetch error:", err);
        setUserData(null);
      });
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

  const role = userData?.role || "";

  // Check if user is from West University of Timisoara
  const isUvtStudent = userData && (
    (userData.university && userData.university.toLowerCase().includes('west university')) ||
    (userData.email && userData.email.endsWith('@e-uvt.ro'))
  );

  const menuItems = getMenuItemsForRole(role, isUvtStudent);
  const fullName = userData
    ? getShortDisplayName(userData.first_name, userData.last_name)
    : "Guest";

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={toggleDrawer(false)}
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        [`& .${drawerClasses.paper}`]: {
          backgroundColor: "background.paper",
          backgroundImage: "none",
        },
      }}
    >
      <Stack sx={{ maxWidth: "70dvw", height: "100%" }}>
        {/* Header */}
        <Stack direction="row" alignItems="center" sx={{ p: 2, pb: 0, gap: 1 }}>
          <Avatar
            alt={fullName}
            src="/static/images/avatar/7.jpg"
            sx={{ width: 28, height: 28 }}
          />
          <Stack>
            <Typography variant="h6">{fullName}</Typography>
            <Stack direction="row" spacing={0.5} alignItems="center">
              {getRoleIcon(role)}
              <Typography variant="caption" sx={{ textTransform: "capitalize" }}>
                {role || "guest"}
              </Typography>
            </Stack>
          </Stack>
        </Stack>

        <Divider />

        {/* Menu Items */}
        <Stack sx={{ flexGrow: 1 }}>
          <List dense sx={{ px: 1, py: 0.5 }}>
            {menuItems.map((item, i) => {
              const isAdvanced = item.path === "/admin/dashboard";
              return (
                <React.Fragment key={i}>
                  {isAdvanced && <Divider sx={{ my: 1 }} />}
                  <Tooltip title={item.text} placement="right">
                    <ListItemButton
                      selected={location.pathname === item.path}
                      onClick={() => {
                        navigate(item.path);
                        toggleDrawer(false)();
                      }}
                      sx={{ borderRadius: 1, my: 0.25, minHeight: 42 }}
                    >
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        {item.icon && React.createElement(item.icon)}
                      </ListItemIcon>
                      <ListItemText
                        primary={item.text}
                        primaryTypographyProps={{ variant: "body2" }}
                      />
                    </ListItemButton>
                  </Tooltip>
                </React.Fragment>
              );
            })}
          </List>
          <Divider />
        </Stack>

        {/* Footer Actions */}
        <Stack spacing={1} sx={{ p: 2 }}>
          {(role === "admin" || role === "initiator" || role === "delegate") && (
            <Button
              fullWidth
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => {
                toggleDrawer(false)();
                setTimeout(openDialog, 300);
              }}
            >
              Add Project
            </Button>
          )}

          <Box mt={2} pt={1} borderTop="1px solid" borderColor="divider">
            <OptionsMenu />
          </Box>
        </Stack>
      </Stack>
    </Drawer>
  );
}

SideMenuMobile.propTypes = {
  open: PropTypes.bool.isRequired,
  toggleDrawer: PropTypes.func.isRequired,
};
