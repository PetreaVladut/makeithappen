import * as React from 'react';
import {
    AppBar,
    Avatar,
    Box,
    Button,
    Container,
    Divider,
    IconButton,
    Menu,
    Toolbar,
    Drawer,
    MenuItem,
    Typography,
} from '@mui/material';
import { styled, alpha } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PersonIcon from '@mui/icons-material/Person';
import { Link as RouterLink } from 'react-router-dom';
import { motion, useAnimation } from 'framer-motion';
// import ColorModeIconDropdown from '../../../Customization/shared-theme/ColorModeIconDropdown.jsx';
import Sitemark from './SitemarkIcon.jsx';
import SwipeableDrawer from '@mui/material/SwipeableDrawer';
import { useTheme } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { authFetch } from '../../Auth/Utilities/authFetch.jsx';
import { API_BASE } from '../../Auth/Utilities/contants.js';
import keycloak from '../../Auth/Utilities/keycloak.js';
import { getFirstPartOfFirstName, getShortDisplayName } from '../../../utils/nameUtils.js';

const navItems = [
    { label: 'How It Works', href: '#features' },
    { label: 'Innovation in Action', href: '#testimonials' },
    { label: 'FAQs', href: '#faq' },
];

const MotionButton = motion(Button);

const StyledToolbar = styled(Toolbar)(({ theme }) => ({
    display: 'flex',
    justifyContent: 'space-between',
    backdropFilter: 'blur(24px)',
    borderRadius: `calc(${theme.shape.borderRadius}px + 8px)`,
    border: '1px solid',
    borderColor: (theme.vars || theme).palette.divider,
    backgroundColor: theme.vars
        ? `rgba(${theme.vars.palette.background.defaultChannel} / 0.4)`
        : alpha(theme.palette.background.default, 0.4),
    boxShadow: (theme.vars || theme).shadows[1],
    padding: '8px 12px',
    transition: 'box-shadow 0.3s ease, border 0.3s ease',

    '&:hover': {
        boxShadow: '0 0 0 2px hsla(210, 100%, 75%, 0.5), 0 10px 30px rgba(0,0,0,0.08)',
        borderColor: 'hsla(210, 100%, 75%, 0.5)',
    },

    ...(theme.applyStyles?.('dark', {
        boxShadow: 'hsla(220, 30%, 5%, 0.5) 0px 5px 15px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px',
        '&:hover': {
            boxShadow: '0 0 0 2px hsla(210, 100%, 70%, 0.5), 0 10px 30px rgba(100,150,255,0.15)',
            borderColor: 'hsla(210, 100%, 70%, 0.6)',
        },
    })),
}));

export default function AppAppBar() {
    const theme = useTheme();
    const handleLogoClick = () => {
        window.location.href = '/';
    };

    const navigate = useNavigate();

    const [open, setOpen] = React.useState(false);
    const [activeSection, setActiveSection] = React.useState('');
    const [scrollProgress, setScrollProgress] = React.useState(0);
    const controls = useAnimation();
    const hideTimerRef = React.useRef(null);
    const [userData, setUserData] = React.useState(null);
    const [isAuthenticated, setIsAuthenticated] = React.useState(false);
    const [isLoadingAuth, setIsLoadingAuth] = React.useState(true);
    const [anchorEl, setAnchorEl] = React.useState(null);
    const menuOpen = Boolean(anchorEl);

    const toggleDrawer = (newOpen) => () => setOpen(newOpen);

    const showAppBar = () => {
        controls.start({ y: 0, transition: { duration: 0.6, ease: 'easeOut' } });
    };

    const hideAppBar = () => {
        if (window.scrollY > window.innerHeight / 2) {
            controls.start({ y: -120, transition: { duration: 1.5, ease: 'easeInOut' } });
        }
    };

    const startInactivityTimer = () => {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = setTimeout(hideAppBar, 5000);
    };

    const updateScrollProgress = () => {
        const scrollTop = window.scrollY;
        const docHeight = document.body.scrollHeight - window.innerHeight;
        const scrolled = (scrollTop / docHeight) * 100;
        setScrollProgress(scrolled);
    };

    React.useEffect(() => {
        let lastScroll = window.scrollY;
        let ticking = false;

        const onScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    const current = window.scrollY;
                    if (current !== lastScroll) {
                        lastScroll = current;
                        showAppBar();
                        startInactivityTimer();
                    }

                    updateScrollProgress();

                    // Prevent highlight when at top
                    if (window.scrollY === 0) {
                        setActiveSection('');
                        ticking = false;
                        return;
                    }

                    const sectionPositions = navItems
                        .map(({ href }) => {
                            const el = document.querySelector(href);
                            if (!el) return null;
                            const rect = el.getBoundingClientRect();
                            return { href, top: Math.abs(rect.top) };
                        })
                        .filter(Boolean);

                    if (sectionPositions.length > 0) {
                        const closest = sectionPositions.reduce((prev, curr) => (prev.top < curr.top ? prev : curr));
                        setActiveSection(closest.href);
                    }
                    ticking = false;
                });
                ticking = true;
            }
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        startInactivityTimer();
        updateScrollProgress();

        return () => {
            window.removeEventListener('scroll', onScroll);
            clearTimeout(hideTimerRef.current);
        };
    }, []);

    const handleNavClick = () => {
        showAppBar();
        startInactivityTimer();
    };

    // Check authentication and fetch user data
    React.useEffect(() => {
        const checkAuth = async () => {
            setIsLoadingAuth(true);
            const accessToken = localStorage.getItem('accessToken');
            const refreshToken = localStorage.getItem('refreshToken');

            if (!accessToken || !refreshToken) {
                setIsAuthenticated(false);
                setUserData(null);
                setIsLoadingAuth(false);
                return;
            }

            try {
                // Use direct fetch to avoid redirects from authFetch
                const res = await fetch(`${API_BASE}/auth/me/`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${accessToken}`,
                        'Content-Type': 'application/json',
                    },
                });

                if (res.ok) {
                    const data = await res.json();
                    setUserData(data);
                    setIsAuthenticated(true);
                } else if (res.status === 401) {
                    // Token expired or invalid
                    setIsAuthenticated(false);
                    setUserData(null);
                    localStorage.removeItem('accessToken');
                    localStorage.removeItem('refreshToken');
                } else {
                    setIsAuthenticated(false);
                    setUserData(null);
                }
            } catch (err) {
                // Network error or other issues
                setIsAuthenticated(false);
                setUserData(null);
            } finally {
                setIsLoadingAuth(false);
            }
        };
        checkAuth();
    }, []);

    // Generate user initials (use first part of first name)
    const getUserInitials = () => {
        if (!userData) return '';
        const first = getFirstPartOfFirstName(userData.first_name);
        const lastName = userData.last_name || '';
        if (first && lastName) {
            return `${first[0]}${lastName[0]}`.toUpperCase();
        }
        if (userData.username) {
            return userData.username.substring(0, 2).toUpperCase();
        }
        return 'U';
    };

    // Get user full name (first part of first name + last initial, e.g. "Alexandru N.")
    const getUserName = () => {
        if (!userData) return '';
        const fullName = getShortDisplayName(userData.first_name, userData.last_name);
        return fullName || userData.username || 'User';
    };

    // Handle menu open
    const handleMenuClick = (event) => {
        setAnchorEl(event.currentTarget);
    };

    // Handle menu close
    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    // Handle logout
    const handleLogout = () => {
        handleMenuClose();
        const username = userData?.username;
        if (username && username.endsWith("_euvt")) {
            keycloak.logout({
                redirectUri: `${window.location.origin}/login`,
            });
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
        } else {
            // On homepage, just clear tokens and update state without navigation
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
        }
        setIsAuthenticated(false);
        setUserData(null);
    };

    return (
        <>
            <Box
                sx={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: `${scrollProgress}%`,
                    height: '4px',
                    backgroundColor: 'primary.main',
                    zIndex: 1500,
                    transition: 'width 0.2s ease-out',
                }}
            />
            <motion.div animate={controls} initial={{ y: 0 }}>
                <AppBar
                    position="fixed"
                    enableColorOnDark
                    sx={{
                        bgcolor: 'transparent',
                        boxShadow: 0,
                        backgroundImage: 'none',
                        mt: 'calc(var(--template-frame-height, 0px) + 28px)',
                    }}
                >
                    <Container maxWidth="lg">
                        <StyledToolbar variant="dense" disableGutters>
                            <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <Box
                                        onClick={handleLogoClick}
                                        sx={{
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'flex-start',
                                            '& img': {
                                                filter: 'brightness(0) invert(1)',
                                                height: { xs: 32, sm: 40 },
                                                width: 'auto',
                                            }
                                        }}
                                    >
                                        <Sitemark />
                                    </Box>
                                </Box>


                                <Box sx={{ display: { xs: 'none', md: 'flex' }, ml: 2, gap: 2 }}>
                                    {navItems.map((item) => (
                                        <Box key={item.label} sx={{ position: 'relative' }}>
                                            <MotionButton
                                                component="a"
                                                href={item.href}
                                                variant="text"
                                                size="small"
                                                onClick={handleNavClick}
                                                whileHover={{ scale: 1.07 }}
                                                transition={{ type: 'spring', stiffness: 300 }}
                                                sx={{
                                                    position: 'relative',
                                                    color:
                                                        activeSection === item.href
                                                            ? theme.palette.mode === 'dark'
                                                                ? theme.palette.primary.light
                                                                : theme.palette.primary.dark
                                                            : theme.palette.text.secondary,
                                                    fontWeight: activeSection === item.href ? 600 : 400,
                                                    textDecoration: activeSection === item.href ? 'underline' : 'none',
                                                    textUnderlineOffset: '6px',
                                                    textTransform: 'none',
                                                    transition: 'all 0.3s ease',
                                                }}
                                            >
                                                {item.label}
                                            </MotionButton>

                                            {activeSection === item.href && (
                                                <motion.div
                                                    layoutId="nav-dot"
                                                    style={{
                                                        position: 'absolute',
                                                        left: '50%',
                                                        bottom: -4,
                                                        transform: 'translateX(-50%)',
                                                        width: 6,
                                                        height: 6,
                                                        borderRadius: '50%',
                                                        backgroundColor:
                                                            theme.palette.mode === 'dark'
                                                                ? theme.palette.secondary.light
                                                                : theme.palette.primary.main,
                                                    }}
                                                />
                                            )}


                                        </Box>
                                    ))}
                                </Box>
                            </Box>

                            {/* Desktop Buttons */}
                            <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1 }}>
                                {!isLoadingAuth && isAuthenticated && userData ? (
                                    <>
                                        <Box
                                            onClick={handleMenuClick}
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 1,
                                                cursor: 'pointer',
                                                px: 1.5,
                                                py: 0.5,
                                                borderRadius: 2,
                                                transition: 'background-color 0.2s ease',
                                                '&:hover': {
                                                    backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                                },
                                            }}
                                        >
                                            <Avatar
                                                sx={{
                                                    width: 36,
                                                    height: 36,
                                                    bgcolor: theme.palette.primary.main,
                                                    fontSize: '0.875rem',
                                                    fontWeight: 600,
                                                }}
                                            >
                                                {getUserInitials()}
                                            </Avatar>
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    fontWeight: 500,
                                                    color: 'text.primary',
                                                    display: { xs: 'none', lg: 'block' },
                                                }}
                                            >
                                                {getUserName()}
                                            </Typography>
                                        </Box>
                                        <Menu
                                            anchorEl={anchorEl}
                                            open={menuOpen}
                                            onClose={handleMenuClose}
                                            anchorOrigin={{
                                                vertical: 'bottom',
                                                horizontal: 'right',
                                            }}
                                            transformOrigin={{
                                                vertical: 'top',
                                                horizontal: 'right',
                                            }}
                                            PaperProps={{
                                                sx: {
                                                    mt: 1,
                                                    minWidth: 200,
                                                    boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                                                },
                                            }}
                                        >
                                            <MenuItem
                                                onClick={() => {
                                                    handleMenuClose();
                                                    navigate('/dashboard');
                                                }}
                                            >
                                                <DashboardIcon sx={{ mr: 1.5, fontSize: 20 }} />
                                                Dashboard
                                            </MenuItem>
                                            <MenuItem
                                                onClick={() => {
                                                    handleMenuClose();
                                                    navigate('/profile');
                                                }}
                                            >
                                                <PersonIcon sx={{ mr: 1.5, fontSize: 20 }} />
                                                Profile
                                            </MenuItem>
                                            <Divider />
                                            <MenuItem
                                                onClick={handleLogout}
                                                sx={{
                                                    color: '#ff6b6b',
                                                    '&:hover': {
                                                        backgroundColor: 'rgba(255, 107, 107, 0.1)',
                                                    },
                                                }}
                                            >
                                                <LogoutRoundedIcon sx={{ mr: 1.5, fontSize: 20 }} />
                                                Sign out
                                            </MenuItem>
                                        </Menu>
                                        {/* <ColorModeIconDropdown /> */}
                                    </>
                                ) : !isLoadingAuth ? (
                                    <>
                                        <Button component={RouterLink} to="/signin" color="primary" variant="text" size="small">
                                            Sign in
                                        </Button>
                                        <MotionButton
                                            component={RouterLink}
                                            to="/signup"
                                            color="primary"
                                            variant="contained"
                                            size="small"
                                            whileTap={{ scale: 0.95 }}
                                            whileHover={{ boxShadow: '0 0 10px rgba(0,0,0,0.3)' }}
                                        >
                                            Sign up
                                        </MotionButton>
                                        {/* <ColorModeIconDropdown /> */}
                                    </>
                                ) : null}
                            </Box>

                            {/* Mobile Drawer Toggle */}
                            <Box sx={{ display: { xs: 'flex', md: 'none' }, gap: 1 }}>
                                {/* <ColorModeIconDropdown size="medium" /> */}
                                <IconButton aria-label="Menu button" onClick={toggleDrawer(true)}>
                                    <MenuIcon />
                                </IconButton>
                                <SwipeableDrawer
                                    anchor="left"
                                    open={open}
                                    onClose={toggleDrawer(false)}
                                    onOpen={toggleDrawer(true)}
                                    disableBackdropTransition={false}
                                    disableDiscovery={false}
                                    transitionDuration={{ enter: 300, exit: 200 }}
                                    BackdropProps={{
                                        sx: {
                                            backgroundColor: 'rgba(0, 0, 0, 0.4)',
                                        },
                                    }}
                                    PaperProps={{
                                        sx: (theme) => ({
                                            width: '80%',
                                            maxWidth: 300,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'space-between',
                                            borderRadius: '0px 12px 12px 0px',
                                            boxShadow: '0 0 12px 8px hsla(220, 25%, 80%, 0.2)',
                                            outline: '6px solid',
                                            outlineColor: 'hsla(220, 25%, 80%, 0.2)',
                                            border: '1px solid',
                                            borderColor: (theme.vars || theme).palette.grey[200],
                                            backgroundImage: 'radial-gradient(ellipse 80% 50% at 50% -20%, hsl(210, 100%, 90%), transparent)',
                                            backgroundRepeat: 'no-repeat',
                                            backgroundSize: 'cover',
                                            color: 'text.primary',

                                            ...theme.applyStyles?.('dark', {
                                                backgroundImage: 'radial-gradient(ellipse 80% 50% at 50% -20%, hsl(210, 100%, 16%), transparent)',
                                                boxShadow: '0 0 24px 12px hsla(210, 100%, 25%, 0.2)',
                                                borderColor: (theme.vars || theme).palette.grey[700],
                                                outlineColor: 'hsla(220, 20%, 42%, 0.1)',
                                            }),
                                        }),
                                    }}
                                >
                                    {/* Header */}
                                    <Box
                                        sx={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            p: 2,
                                            borderBottom: '1px solid',
                                            borderColor: 'divider',
                                            position: 'sticky',
                                            top: 0,
                                            zIndex: 1,
                                            backgroundColor: 'background.default',
                                        }}
                                    >
                                        <Sitemark width={100} />
                                        <IconButton onClick={toggleDrawer(false)}>
                                            <CloseRoundedIcon />
                                        </IconButton>
                                    </Box>

                                    {/* Scrollable Nav Links */}
                                    <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 2, pt: 2 }}>
                                        {navItems.map((item) => (
                                            <Button
                                                key={item.label}
                                                component="a"
                                                href={item.href}
                                                variant="text"
                                                color="info"
                                                fullWidth
                                                onClick={toggleDrawer(false)}
                                                sx={{
                                                    justifyContent: 'flex-start',
                                                    textTransform: 'none',
                                                    fontWeight: 500,
                                                    py: 1.25,
                                                }}
                                            >
                                                {item.label}
                                            </Button>
                                        ))}
                                    </Box>

                                    {/* Footer Actions */}
                                    <Box
                                        sx={{
                                            p: 2,
                                            borderTop: '1px solid',
                                            borderColor: 'divider',
                                        }}
                                    >
                                        {!isLoadingAuth && isAuthenticated && userData ? (
                                            <>
                                                <Box
                                                    sx={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 1.5,
                                                        mb: 2,
                                                        p: 1.5,
                                                        borderRadius: 2,
                                                        backgroundColor: alpha(theme.palette.primary.main, 0.08),
                                                    }}
                                                >
                                                    <Avatar
                                                        sx={{
                                                            width: 40,
                                                            height: 40,
                                                            bgcolor: theme.palette.primary.main,
                                                            fontSize: '0.875rem',
                                                            fontWeight: 600,
                                                        }}
                                                    >
                                                        {getUserInitials()}
                                                    </Avatar>
                                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{
                                                                fontWeight: 600,
                                                                color: 'text.primary',
                                                                overflow: 'hidden',
                                                                textOverflow: 'ellipsis',
                                                                whiteSpace: 'nowrap',
                                                            }}
                                                        >
                                                            {getUserName()}
                                                        </Typography>
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                color: 'text.secondary',
                                                                overflow: 'hidden',
                                                                textOverflow: 'ellipsis',
                                                                whiteSpace: 'nowrap',
                                                            }}
                                                        >
                                                            {userData.role || 'User'}
                                                        </Typography>
                                                    </Box>
                                                </Box>
                                                <Button
                                                    component={RouterLink}
                                                    to="/dashboard"
                                                    size="medium"
                                                    color="primary"
                                                    variant="outlined"
                                                    fullWidth
                                                    startIcon={<DashboardIcon />}
                                                    onClick={toggleDrawer(false)}
                                                    sx={{ mb: 1 }}
                                                >
                                                    Dashboard
                                                </Button>
                                                <Button
                                                    component={RouterLink}
                                                    to="/profile"
                                                    size="medium"
                                                    color="primary"
                                                    variant="outlined"
                                                    fullWidth
                                                    startIcon={<PersonIcon />}
                                                    onClick={toggleDrawer(false)}
                                                    sx={{ mb: 1 }}
                                                >
                                                    Profile
                                                </Button>
                                                <Button
                                                    size="medium"
                                                    variant="text"
                                                    fullWidth
                                                    startIcon={<LogoutRoundedIcon />}
                                                    onClick={() => {
                                                        toggleDrawer(false)();
                                                        handleLogout();
                                                    }}
                                                    sx={{
                                                        color: '#ff6b6b',
                                                        '&:hover': {
                                                            backgroundColor: 'rgba(255, 107, 107, 0.1)',
                                                        },
                                                    }}
                                                >
                                                    Sign out
                                                </Button>
                                            </>
                                        ) : !isLoadingAuth ? (
                                            <>
                                                <Button
                                                    component={RouterLink}
                                                    to="/signin"
                                                    size="medium"
                                                    color="primary"
                                                    variant="text"
                                                    fullWidth
                                                    onClick={toggleDrawer(false)}
                                                    sx={{ mb: 1 }}
                                                >
                                                    Sign in
                                                </Button>
                                                <Button
                                                    component={RouterLink}
                                                    to="/signup"
                                                    size="medium"
                                                    color="primary"
                                                    variant="contained"
                                                    fullWidth
                                                    onClick={toggleDrawer(false)}
                                                >
                                                    Sign up
                                                </Button>
                                            </>
                                        ) : null}
                                    </Box>
                                </SwipeableDrawer>

                            </Box>
                        </StyledToolbar>
                    </Container>
                </AppBar>
            </motion.div>
        </>
    );
}