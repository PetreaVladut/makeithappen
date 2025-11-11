import * as React from 'react';
import { styled } from '@mui/material/styles';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import MuiToolbar from '@mui/material/Toolbar';
import { tabsClasses } from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Badge from '@mui/material/Badge';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Fade from '@mui/material/Fade';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import SideMenuMobile from './SideMenuMobile.jsx';
import MenuButton from './MenuButton.jsx';
import ColorModeIconDropdown from '../../../Customization/shared-theme/ColorModeIconDropdown.jsx';
import { useNotifications } from './NotificationContext.jsx';

const Toolbar = styled(MuiToolbar)({
  width: '100%',
  padding: '12px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'start',
  justifyContent: 'center',
  gap: '12px',
  flexShrink: 0,
  [`& ${tabsClasses.flexContainer}`]: {
    gap: '8px',
    p: '8px',
    pb: 0,
  },
});

export default function AppNavbar() {
  const [open, setOpen] = React.useState(false);
  const [anchorEl, setAnchorEl] = React.useState(null);
  const notificationOpen = Boolean(anchorEl);
  const { notifications, loading, markAsRead, markAllAsRead } = useNotifications();
  const [localNotifications, setLocalNotifications] = React.useState([]);

  React.useEffect(() => {
    setLocalNotifications(notifications);
  }, [notifications]);

  const toggleDrawer = (newOpen) => () => {
    setOpen(newOpen);
  };

  const handleOpenNotifications = (event) => setAnchorEl(event.currentTarget);
  const handleCloseNotifications = () => setAnchorEl(null);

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
    <AppBar
      position="fixed"
      sx={{
        display: { xs: 'auto', md: 'none' },
        boxShadow: 0,
        bgcolor: 'background.paper',
        backgroundImage: 'none',
        borderBottom: '1px solid',
        borderColor: 'divider',
        top: 'var(--template-frame-height, 0px)',
      }}
    >
      <Toolbar variant="regular">
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            flexGrow: 1,
            width: '100%',
            gap: 1,
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: 'center', mr: 'auto' }}
          >
            <CustomIcon />
            <Typography variant="h4" component="h1" sx={{ color: 'text.primary' }}>
              Dashboard
            </Typography>
          </Stack>
          
          {/* Notification Icon */}
          <IconButton color="inherit" size="small" onClick={handleOpenNotifications}>
            <Badge badgeContent={unreadCount} color="error">
              <NotificationsRoundedIcon />
            </Badge>
          </IconButton>

          {/* Notifications Menu */}
          <Menu
            anchorEl={anchorEl}
            open={notificationOpen}
            onClose={handleCloseNotifications}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            PaperProps={{
              sx: {
                width: 320,
                p: 1.5,
                maxHeight: 400,
                bgcolor: (theme) =>
                  theme.palette.mode === "dark" ? "#0e1117" : "#f9f9f9",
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
                  sx={{ textTransform: "none", fontSize: 12 }}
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
                      bgcolor: "rgba(25,118,210,0.25)",
                      "&:hover": {
                        bgcolor: "rgba(25,118,210,0.35)",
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

          <ColorModeIconDropdown />
          <MenuButton aria-label="menu" onClick={toggleDrawer(true)}>
            <MenuRoundedIcon />
          </MenuButton>
          <SideMenuMobile open={open} toggleDrawer={toggleDrawer} />
        </Stack>
      </Toolbar>
    </AppBar>
  );
}

export function CustomIcon() {
  return (
    <Box
      sx={{
        width: '1.5rem',
        height: '1.5rem',
        bgcolor: 'black',
        borderRadius: '999px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
        backgroundImage:
          'linear-gradient(135deg, hsl(210, 98%, 60%) 0%, hsl(210, 100%, 35%) 100%)',
        color: 'hsla(210, 100%, 95%, 0.9)',
        border: '1px solid',
        borderColor: 'hsl(210, 100%, 55%)',
        boxShadow: 'inset 0 2px 5px rgba(255, 255, 255, 0.3)',
      }}
    >
      <DashboardRoundedIcon color="inherit" sx={{ fontSize: '1rem' }} />
    </Box>
  );
}
