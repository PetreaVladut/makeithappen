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
    Stack,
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

export default function AppAppBar({ showNavItems = true }) {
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
        if (username && username.endsWith("_euvt") && keycloak && typeof keycloak.logout === "function") {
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


                                {showNavItems && (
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
                                )}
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
                                        sx: { backgroundColor: 'rgba(0, 0, 0, 0.6)' },
                                    }}
                                    PaperProps={{
                                        sx: {
                                            width: 280,
                                            maxWidth: '85vw',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'space-between',
                                            borderRadius: '0 12px 12px 0',
                                            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                                            backgroundColor: '#0a0f1e',
                                            background: 'linear-gradient(180deg, #0a0f1e 0%, #0f172a 100%)',
                                            borderRight: '1px solid rgba(51, 167, 73, 0.2)',
                                        },
                                    }}
                                >
                                    {/* Header – same gradient as dashboard, matches homepage brand */}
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
                                            onClick={() => { window.location.href = '/'; toggleDrawer(false)(); }}
                                            sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', flex: 1, minWidth: 0 }}
                                        >
                                            <Box sx={{ filter: 'brightness(0) invert(1)', width: 100 }}>
                                                <Sitemark width={100} />
                                            </Box>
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

                                    {/* Navigation label – same as dashboard */}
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
                                            Menu
                                        </Typography>
                                    </Box>

                                    {showNavItems && (
                                    <>
                                    {/* Nav links – homepage sections, modern style */}
                                    <Box sx={{ flexGrow: 1, overflowY: 'auto', py: 1 }}>
                                        {navItems.map((item) => (
                                            <Button
                                                key={item.label}
                                                component="a"
                                                href={item.href}
                                                variant="text"
                                                fullWidth
                                                onClick={toggleDrawer(false)}
                                                sx={{
                                                    justifyContent: 'flex-start',
                                                    textTransform: 'none',
                                                    fontWeight: 500,
                                                    py: 1.5,
                                                    px: 2,
                                                    my: 0.5,
                                                    borderRadius: 2,
                                                    color: 'rgba(255,255,255,0.85)',
                                                    '&:hover': {
                                                        backgroundColor: 'rgba(51, 167, 73, 0.08)',
                                                        color: '#fff',
                                                    },
                                                }}
                                            >
                                                {item.label}
                                            </Button>
                                        ))}
                                    </Box>

                                    {/* Divider */}
                                    <Box sx={{ px: 2 }}>
                                        <Divider sx={{ borderColor: 'rgba(51, 167, 73, 0.2)' }} />
                                    </Box>
                                    </>
                                    )}

                                    {/* Footer – auth block, same style as dashboard drawer */}
                                    <Stack spacing={1.5} sx={{ p: 2 }}>
                                        {!isLoadingAuth && isAuthenticated && userData ? (
                                            <>
                                                <Box
                                                    sx={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 1.5,
                                                        p: 1.5,
                                                        borderRadius: 2,
                                                        bgcolor: 'rgba(30, 42, 58, 0.5)',
                                                        border: '1px solid rgba(51, 167, 73, 0.15)',
                                                    }}
                                                >
                                                    <Avatar
                                                        sx={{
                                                            width: 42,
                                                            height: 42,
                                                            bgcolor: 'primary.main',
                                                            fontSize: '0.875rem',
                                                            fontWeight: 600,
                                                            border: '2px solid',
                                                            borderColor: '#33A749',
                                                        }}
                                                    >
                                                        {getUserInitials()}
                                                    </Avatar>
                                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{
                                                                fontWeight: 600,
                                                                color: '#fff',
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
                                                                color: 'rgba(255,255,255,0.5)',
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
                                                    fullWidth
                                                    startIcon={<DashboardIcon />}
                                                    onClick={toggleDrawer(false)}
                                                    sx={{
                                                        borderColor: 'rgba(51, 167, 73, 0.5)',
                                                        color: 'rgba(255,255,255,0.9)',
                                                        '&:hover': { borderColor: '#33A749', bgcolor: 'rgba(51, 167, 73, 0.1)' },
                                                    }}
                                                    variant="outlined"
                                                >
                                                    Dashboard
                                                </Button>
                                                <Button
                                                    component={RouterLink}
                                                    to="/profile"
                                                    size="medium"
                                                    fullWidth
                                                    startIcon={<PersonIcon />}
                                                    onClick={toggleDrawer(false)}
                                                    sx={{
                                                        borderColor: 'rgba(51, 167, 73, 0.5)',
                                                        color: 'rgba(255,255,255,0.9)',
                                                        '&:hover': { borderColor: '#33A749', bgcolor: 'rgba(51, 167, 73, 0.1)' },
                                                    }}
                                                    variant="outlined"
                                                >
                                                    Profile
                                                </Button>
                                                <Button
                                                    size="medium"
                                                    fullWidth
                                                    startIcon={<LogoutRoundedIcon />}
                                                    onClick={() => { toggleDrawer(false)(); handleLogout(); }}
                                                    sx={{
                                                        borderColor: 'rgba(239, 68, 68, 0.5)',
                                                        color: 'rgba(255,255,255,0.9)',
                                                        '&:hover': { borderColor: '#ef4444', bgcolor: 'rgba(239, 68, 68, 0.15)' },
                                                    }}
                                                    variant="outlined"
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
                                                    fullWidth
                                                    onClick={toggleDrawer(false)}
                                                    sx={{
                                                        color: 'rgba(255,255,255,0.9)',
                                                        '&:hover': { bgcolor: 'rgba(51, 167, 73, 0.08)' },
                                                    }}
                                                    variant="text"
                                                >
                                                    Sign in
                                                </Button>
                                                <Button
                                                    component={RouterLink}
                                                    to="/signup"
                                                    size="medium"
                                                    fullWidth
                                                    onClick={toggleDrawer(false)}
                                                    sx={{
                                                        bgcolor: 'rgba(51, 167, 73, 0.9)',
                                                        color: '#fff',
                                                        '&:hover': { bgcolor: 'rgba(51, 167, 73, 1)' },
                                                    }}
                                                    variant="contained"
                                                >
                                                    Sign up
                                                </Button>
                                            </>
                                        ) : null}
                                    </Stack>
                                </SwipeableDrawer>

                            </Box>
                        </StyledToolbar>
                    </Container>
                </AppBar>
            </motion.div>
        </>
    );
}