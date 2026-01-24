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
import { styled } from "@mui/material/styles";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import NavbarBreadcrumbs from "./NavbarBreadcrumbs.jsx";
import CustomDatePicker from "./CustomDatePicker.jsx";

import Search from "./Search.jsx";
import { useNotifications } from "./NotificationContext.jsx";

// Styled notification button with search bar background
const StyledNotificationButton = styled(IconButton)({
  width: 42,
  height: 42,
  borderRadius: '50%',
  backgroundColor: '#1e2a3a',
  border: '1px solid rgba(255,255,255,0.2)',
  color: 'rgba(255,255,255,0.8)',
  transition: 'all 0.3s ease',
  '&:hover': {
    backgroundColor: '#2a3a4a',
    borderColor: 'rgba(255,255,255,0.4)',
  },
});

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

          <Box
            onClick={handleOpenMenu}
            component="button"
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              backgroundColor: '#1e2a3a',
              border: '1px solid rgba(255,255,255,0.2)',
              color: 'rgba(255,255,255,0.8)',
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
              },
            }}
          >
            <Badge badgeContent={unreadCount} color="error">
              <NotificationsRoundedIcon />
            </Badge>
          </Box>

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
                bgcolor: "#1e2a3a !important",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: 3,
                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                marginTop: 1,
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
                borderBottom: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <Typography variant="h6" fontWeight="bold" sx={{ color: '#fff' }}>
                Notifications
              </Typography>

              {notifications.length > 0 && (
                <Button
                  onClick={handleFadeOutAll}
                  size="small"
                  sx={{
                    textTransform: "none",
                    fontSize: 13,
                    color: '#2196f3',
                    '&:hover': {
                      backgroundColor: 'rgba(33, 150, 243, 0.1)',
                    }
                  }}
                >
                  Mark all as read
                </Button>
              )}
            </Box>

            {loading ? (
              <Box display="flex" justifyContent="center" py={2}>
                <CircularProgress size={25} sx={{ color: '#2196f3' }} />
              </Box>
            ) : localNotifications.length === 0 ? (
              <Typography align="center" sx={{ py: 2, color: 'rgba(255,255,255,0.5)' }}>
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
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: 0.5,
                      p: 1.2,
                      mb: 0.8,
                      borderRadius: 2,
                      whiteSpace: "normal",
                      wordBreak: "break-word",
                      bgcolor: 'rgba(33, 150, 243, 0.15)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      "&:hover": {
                        bgcolor: 'rgba(33, 150, 243, 0.25)',
                        transform: "scale(1.01)",
                      },
                      transition: "all 0.3s ease",
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{ color: "#fff", fontWeight: 500 }}
                    >
                      {n.message}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ alignSelf: "flex-end", color: 'rgba(255,255,255,0.5)' }}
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
