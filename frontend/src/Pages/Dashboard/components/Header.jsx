import React, { useState, useEffect } from "react";
import {
  Stack,
  IconButton,
  Menu,
  MenuItem,
  Badge,
  Typography,
  CircularProgress,
  Box,
  Button,
  Fade,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import NavbarBreadcrumbs from "./NavbarBreadcrumbs.jsx";
import CustomDatePicker from "./CustomDatePicker.jsx";

import Search from "./Search.jsx";
import { useNotifications } from "./NotificationContext.jsx";

export default function Header({ title }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const { notifications, loading, markAsRead, markAllAsRead } = useNotifications();
  const [localNotifications, setLocalNotifications] = useState([]);

  useEffect(() => {
    setLocalNotifications(notifications);
  }, [notifications]);

  const handleOpenMenu = (event) => setAnchorEl(event.currentTarget);
  const handleCloseMenu = () => setAnchorEl(null);

  const handleFadeOutAndMarkAsRead = (id) => {
    setLocalNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, fadingOut: true } : n))
    );
    setTimeout(async () => {
      await markAsRead(id);
    }, 300);
  };

  const handleFadeOutAll = () => {
    setLocalNotifications((prev) => prev.map((n) => ({ ...n, fadingOut: true })));
    setTimeout(async () => {
      await markAllAsRead();
    }, 300);
  };

  const unreadCount = notifications.length;

  return (
    <Stack
      direction="row"
      sx={{
        display: { xs: "none", md: "flex" },
        width: "100%",
        alignItems: "center",
        justifyContent: "space-between",
        maxWidth: { sm: "100%", md: "1700px" },
        pt: 1.5,
      }}
      spacing={2}
    >
      {/* Left section - Breadcrumbs */}
      <Box sx={{ flex: 1, display: 'flex', justifyContent: 'flex-start' }}>
        <NavbarBreadcrumbs title={title} />
      </Box>

      {/* Center section - Search Bar */}
      <Box sx={{
        display: 'flex',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Search />
      </Box>

      {/* Right section - Controls */}
      <Box sx={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
          <CustomDatePicker />

          <IconButton color="inherit" onClick={handleOpenMenu}>
            <Badge badgeContent={unreadCount} color="error">
              <NotificationsRoundedIcon />
            </Badge>
          </IconButton>

          <Menu
            anchorEl={anchorEl}
            open={open}
            onClose={handleCloseMenu}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            PaperProps={{
              sx: {
                width: 340,
                p: 1.5,
                maxHeight: 420,
                bgcolor: "background.paper",
                borderRadius: 3,
                boxShadow: 4,
              },
            }}
          >
            <Box
              sx={{
                px: 2,
                py: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
              }}
            >
              <Typography variant="h6" fontWeight="bold">
                Notifications
              </Typography>

              {notifications.length > 0 && (
                <Button
                  onClick={handleFadeOutAll}
                  size="small"
                  sx={{ textTransform: "none", fontSize: 13 }}
                >
                  Mark all as read
                </Button>
              )}
            </Box>

            {loading ? (
              <Box display="flex" justifyContent="center" py={2}>
                <CircularProgress size={25} />
              </Box>
            ) : localNotifications.length === 0 ? (
              <Typography color="text.secondary" align="center" sx={{ py: 2 }}>
                No notifications
              </Typography>
            ) : (
              localNotifications.map((n) => (
                <Fade
                  in={!n.fadingOut}
                  timeout={300}
                  key={n.id}
                  unmountOnExit
                >
                  <MenuItem
                    onClick={() => handleFadeOutAndMarkAsRead(n.id)}
                    sx={(theme) => ({
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: 0.5,
                      p: 1.2,
                      mb: 0.8,
                      borderRadius: 2,
                      whiteSpace: "normal",
                      wordBreak: "break-word",
                      bgcolor: alpha(theme.palette.primary.main, 0.15),
                      "&:hover": {
                        bgcolor: alpha(theme.palette.primary.main, 0.25),
                        transform: "scale(1.01)",
                      },
                      transition: "all 0.3s ease",
                    })}
                  >
                    <Typography
                      variant="body2"
                      sx={{ color: "text.primary", fontWeight: 500 }}
                    >
                      {n.message}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ alignSelf: "flex-end" }}
                    >
                      {new Date(n.created_at).toLocaleString()}
                    </Typography>
                  </MenuItem>
                </Fade>
              ))
            )}
          </Menu>


        </Stack>
      </Box>
    </Stack>
  );
}
