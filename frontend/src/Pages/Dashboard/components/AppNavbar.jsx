import * as React from 'react';
import { styled } from '@mui/material/styles';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import MuiToolbar from '@mui/material/Toolbar';
import { tabsClasses } from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import Badge from '@mui/material/Badge';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Fade from '@mui/material/Fade';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import SideMenuMobile from './SideMenuMobile.jsx';
import SelectContent from './SelectContent.jsx';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from './NotificationContext.jsx';

const Toolbar = styled(MuiToolbar)(({ theme }) => ({
  width: '100%',
  padding: '12px 16px',
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  minHeight: 56,
  [theme.breakpoints.down('sm')]: {
    padding: '8px 10px',
    minHeight: 48,
  },
  [`& ${tabsClasses.flexContainer}`]: {
    gap: '8px',
    p: '8px',
    pb: 0,
  },
}));

const desktopButtonStyle = {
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
  '&:hover': {
    backgroundColor: '#2a3a4a',
    borderColor: 'rgba(255,255,255,0.4)',
  },
};

export default function AppNavbar({ title = 'Dashboard', onOpenReportDialog }) {
  const navigate = useNavigate();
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
        background: 'linear-gradient(90deg, #064b76 0%, #3daa4a 100%)',
        backgroundImage: 'linear-gradient(90deg, #064b76 0%, #3daa4a 100%)',
        borderBottom: '1px solid rgba(255,255,255,0.15)',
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
            minWidth: 0,
          }}
        >
          {/* Left: logo + page title – same as desktop sidebar header */}
          <Box
            onClick={() => navigate('/')}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              flex: 1,
              minWidth: 0,
              cursor: 'pointer',
            }}
          >
            <Box sx={{ width: { xs: 72, sm: 100 }, flexShrink: 0 }}>
              <SelectContent />
            </Box>
            <Typography
              variant="h6"
              component="h1"
              sx={{
                color: 'white',
                fontWeight: 600,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontSize: { xs: '1rem', sm: '1.25rem' },
              }}
            >
              {title}
            </Typography>
          </Box>

          {/* Right: report bug + notification + menu – desktop-style dark circle buttons */}
          <Stack direction="row" sx={{ alignItems: 'center', gap: { xs: 0.25, sm: 0.5 }, flexShrink: 0 }}>
            {onOpenReportDialog && (
              <Box
                component="button"
                onClick={onOpenReportDialog}
                aria-label="Report a problem"
                sx={desktopButtonStyle}
              >
                <BugReportOutlinedIcon sx={{ fontSize: 22 }} />
              </Box>
            )}
            <Box
              onClick={handleOpenNotifications}
              component="button"
              sx={desktopButtonStyle}
            >
              <Badge badgeContent={unreadCount} color="error">
                <NotificationsRoundedIcon sx={{ fontSize: 22 }} />
              </Badge>
            </Box>

            <Box
              component="button"
              onClick={toggleDrawer(true)}
              aria-label="menu"
              sx={desktopButtonStyle}
            >
              <MenuRoundedIcon sx={{ fontSize: 22 }} />
            </Box>
          </Stack>

          <SideMenuMobile open={open} toggleDrawer={toggleDrawer} />
        </Stack>
      </Toolbar>

      {/* Notifications Menu – dark theme like desktop Header */}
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
                '&:hover': { backgroundColor: 'rgba(33, 150, 243, 0.1)' },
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
    </AppBar>
  );
}
