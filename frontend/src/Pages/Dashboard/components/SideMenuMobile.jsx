import * as React from "react";
import PropTypes from "prop-types";
import {
  Avatar,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
  drawerClasses,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SchoolIcon from "@mui/icons-material/School";
import EmojiObjectsIcon from "@mui/icons-material/EmojiObjects";
import PersonIcon from "@mui/icons-material/Person";
import PeopleIcon from "@mui/icons-material/People";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";

import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { authFetch } from "../../Auth/Utilities/authFetch.jsx";
import keycloak from "../../Auth/Utilities/keycloak.js";
import { getMenuItemsForRole } from "./menuConfig.jsx";
import { getShortDisplayName } from "../../../utils/nameUtils.js";
import SelectContent from "./SelectContent.jsx";
import { useCreateDialog } from "../CreateDialogContext.jsx";
import GoogleTranslateWidget from "../../../components/GoogleTranslateWidget.jsx";

const drawerWidth = 260;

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

    const handleRoleUpdate = (event) => {
      if (event.detail) {
        setUserData(event.detail);
      } else {
        fetchUserData();
      }
    };

    window.addEventListener('userRoleUpdated', handleRoleUpdate);
    return () => window.removeEventListener('userRoleUpdated', handleRoleUpdate);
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
    toggleDrawer(false)();
  };

  const role = userData?.role || "";
  const permissions = userData?.permissions || [];
  const canCreateProject = permissions.includes("create_posts");
  const canCreateCall = permissions.includes("create_calls");
  // UVT Projects (student): show if @e-uvt.ro email OR all academic fields completed
  const email = (userData?.email || '').trim().toLowerCase();
  const isEuvtEmail = !!email && email.endsWith('@e-uvt.ro');
  const mainAcademic = [userData?.faculty, userData?.study_type, userData?.study_program, userData?.specialization, userData?.study_year];
  const allAcademicComplete = userData && mainAcademic.every(v => v != null && String(v).trim() !== '');
  const isUvtStudent = isEuvtEmail || allAcademicComplete;
  const menuItems = getMenuItemsForRole(role, isUvtStudent, permissions);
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
          width: drawerWidth,
          maxWidth: "85vw",
          backgroundColor: '#0a0f1e',
          background: 'linear-gradient(180deg, #0a0f1e 0%, #0f172a 100%)',
          backgroundImage: 'none',
          borderLeft: '1px solid rgba(51, 167, 73, 0.2)',
          opacity: 1,
        },
      }}
      slotProps={{
        backdrop: {
          sx: {
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
          },
        },
      }}
    >
      <Box
        display="flex"
        flexDirection="column"
        height="100%"
        sx={{
          backgroundColor: '#0a0f1e',
          background: 'linear-gradient(180deg, #0a0f1e 0%, #0f172a 100%)',
          minHeight: '100%',
        }}
      >
        {/* Header – same gradient as desktop */}
        <Box
          sx={{
            background: 'linear-gradient(90deg, #064b76 0%, #3daa4a 100%)',
            p: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: 70,
          }}
        >
          <Box
            onClick={() => {
              navigate("/");
              toggleDrawer(false)();
            }}
            sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', flex: 1, minWidth: 0 }}
          >
            <SelectContent />
          </Box>
          <IconButton
            onClick={toggleDrawer(false)}
            sx={{
              color: 'white',
              bgcolor: 'rgba(0,0,0,0.2)',
              border: '1px solid rgba(255,255,255,0.2)',
              '&:hover': { bgcolor: 'rgba(0,0,0,0.3)' },
            }}
          >
            <CloseRoundedIcon />
          </IconButton>
        </Box>

        {/* Navigation label – same as desktop */}
        <Box sx={{ px: 3, pt: 3, pb: 1 }}>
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

        {/* Menu items – same style as desktop */}
        <Box flexGrow={1} sx={{ py: 1, overflow: 'auto' }}>
          <List component="nav" sx={{ px: 1.5, py: 1 }}>
            {menuItems.map((item, index) => {
              const isAdvanced = item.path === "/admin/dashboard";
              const isActive =
                  location.pathname === item.path ||
                  (item.path === "/uvt-projects" && location.pathname.startsWith("/uvt-projects"));
              return (
                <React.Fragment key={index}>
                  {isAdvanced && (
                    <Box sx={{ px: 2, py: 0.5 }}>
                      <Divider sx={{ borderColor: 'rgba(51, 167, 73, 0.2)' }} />
                    </Box>
                  )}
                  <ListItemButton
                    selected={isActive}
                    onClick={() => {
                      navigate(item.path);
                      toggleDrawer(false)();
                    }}
                    sx={{
                      justifyContent: 'initial',
                      px: 2,
                      py: 1.5,
                      my: 0.5,
                      borderRadius: 2,
                      position: 'relative',
                      overflow: 'hidden',
                      backgroundColor: isActive ? 'rgba(51, 167, 73, 0.15)' : 'transparent',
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
                        backgroundColor: isActive ? 'rgba(51, 167, 73, 0.2)' : 'rgba(51, 167, 73, 0.08)',
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: 0,
                        mr: 2,
                        justifyContent: 'center',
                        color: isActive ? '#33A749' : 'rgba(255,255,255,0.6)',
                      }}
                    >
                      {item.icon && React.createElement(item.icon, { sx: { fontSize: 22 } })}
                    </ListItemIcon>
                    <ListItemText
                      primary={item.text}
                      primaryTypographyProps={{
                        fontSize: '0.9rem',
                        fontWeight: isActive ? 600 : 400,
                        color: isActive ? '#fff' : 'rgba(255,255,255,0.8)',
                      }}
                    />
                  </ListItemButton>
                </React.Fragment>
              );
            })}
          </List>
        </Box>

        {/* Divider – same as desktop */}
        <Box sx={{ px: 2 }}>
          <Divider sx={{
            borderColor: 'rgba(51, 167, 73, 0.2)',
            '&::before, &::after': { borderColor: 'rgba(51, 167, 73, 0.2)' },
          }} />
        </Box>

        {/* Footer – Profile + Logout directly (no 3-dots menu) */}
        <Stack spacing={1} sx={{ p: 2 }}>
          {canCreateCall && (
            <Button
              fullWidth
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => {
                toggleDrawer(false)();
                setTimeout(() => openDialog('call'), 300);
              }}
              sx={{
                bgcolor: 'rgba(245, 124, 0, 0.92)',
                '&:hover': { bgcolor: 'rgba(245, 124, 0, 1)' },
              }}
            >
              Add Call
            </Button>
          )}

          {canCreateProject && (
            <Button
              fullWidth
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => {
                toggleDrawer(false)();
                setTimeout(() => openDialog('project'), 300);
              }}
              sx={{
                bgcolor: 'rgba(51, 167, 73, 0.9)',
                '&:hover': { bgcolor: 'rgba(51, 167, 73, 1)' },
              }}
            >
              Add Project
            </Button>
          )}

          <Stack
            direction="row"
            alignItems="center"
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: 'rgba(30, 42, 58, 0.5)',
              border: '1px solid rgba(51, 167, 73, 0.15)',
            }}
          >
            <Avatar
              alt={fullName}
              src="/static/images/avatar/7.jpg"
              sx={{
                width: 42,
                height: 42,
                border: '3px solid',
                borderColor: getRoleBadgeColor(role),
                boxShadow: `0 0 12px ${getRoleBadgeColor(role)}40`,
              }}
            />
            <Box sx={{ flex: 1, minWidth: 0, ml: 1.5, overflow: 'hidden' }}>
              <Typography variant="body2" fontWeight={600} sx={{ color: 'white', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {fullName || userData?.username}
              </Typography>
              <Stack direction="row" alignItems="center" spacing={0.5}>
                {getRoleIcon(role)}
                <Typography variant="caption" sx={{ color: getRoleBadgeColor(role), fontWeight: 500 }}>
                  {getRoleLabel(role)}
                </Typography>
              </Stack>
            </Box>
          </Stack>

          <Box sx={{ width: '100%' }}>
            <GoogleTranslateWidget variant="mobile" />
          </Box>
          <Stack direction="row" spacing={1}>
            <Button
              fullWidth
              variant="outlined"
              size="small"
              onClick={() => {
                navigate('/profile');
                toggleDrawer(false)();
              }}
              sx={{
                borderColor: 'rgba(51, 167, 73, 0.5)',
                color: 'rgba(255,255,255,0.9)',
                '&:hover': { borderColor: '#33A749', bgcolor: 'rgba(51, 167, 73, 0.1)' },
              }}
            >
              Profile
            </Button>
            <Button
              fullWidth
              variant="outlined"
              size="small"
              startIcon={<LogoutRoundedIcon />}
              onClick={handleLogout}
              sx={{
                borderColor: 'rgba(239, 68, 68, 0.5)',
                color: 'rgba(255,255,255,0.9)',
                '&:hover': { borderColor: '#ef4444', bgcolor: 'rgba(239, 68, 68, 0.15)' },
              }}
            >
              Logout
            </Button>
          </Stack>
        </Stack>
      </Box>
    </Drawer>
  );
}

SideMenuMobile.propTypes = {
  open: PropTypes.bool.isRequired,
  toggleDrawer: PropTypes.func.isRequired,
};
