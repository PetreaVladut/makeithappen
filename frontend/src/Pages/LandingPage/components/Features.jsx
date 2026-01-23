import * as React from 'react';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import { useTheme, alpha } from '@mui/material/styles';
import { motion } from 'framer-motion';
import Card from '@mui/material/Card';
import { styled } from '@mui/material/styles';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import BuildIcon from '@mui/icons-material/Build';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Chip from '@mui/material/Chip';

const steps = [
    {
        number: 1,
        stage: 'STEP 01',
        icon: <PersonAddIcon sx={{ fontSize: 28 }} />,
        title: 'Register',
        description: 'Sign up on the platform (preferably with your institutional email) and choose one of two roles: **Student** or **Initiator**.',
        side: 'right',
        color: '#00D9FF', // teal
    },
    {
        number: 2,
        stage: 'STEP 02',
        icon: <RocketLaunchIcon sx={{ fontSize: 28 }} />,
        title: 'Create Challenge',
        description: 'Initiators create **real-world challenges** based on actual projects within the platform.',
        side: 'left',
        color: '#9D4EDD', // purple
    },
    {
        number: 3,
        stage: 'STEP 03',
        icon: <GroupAddIcon sx={{ fontSize: 28 }} />,
        title: 'Apply to Join',
        description: 'Students apply to become part of **project teams** that match their interests and skills.',
        side: 'right',
        color: '#00D9FF', // teal
    },
    {
        number: 4,
        stage: 'STEP 04',
        icon: <BuildIcon sx={{ fontSize: 28 }} />,
        title: 'Collaborate & Build',
        description: 'Complete teams of initiators and students work together to **implement the project** and bring ideas to life.',
        side: 'left',
        color: '#9D4EDD', // purple
    },
];

const StyledCard = styled(Card)(({ theme, stepColor }) => ({
    borderRadius: '16px',
    border: `1px solid ${alpha(stepColor, 0.3)}`,
    background: theme.palette.mode === 'dark'
        ? `linear-gradient(135deg, ${alpha(theme.palette.background.paper, 0.9)} 0%, ${alpha(theme.palette.background.default, 0.95)} 100%)`
        : `linear-gradient(135deg, ${alpha('#ffffff', 0.95)} 0%, ${alpha('#f8f9fa', 0.98)} 100%)`,
    backdropFilter: 'blur(20px)',
    boxShadow: `0 8px 32px ${alpha(stepColor, 0.2)}, 0 0 0 1px ${alpha(stepColor, 0.1)}`,
    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
    position: 'relative',
    overflow: 'visible',
    '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: `0 12px 48px ${alpha(stepColor, 0.35)}, 0 0 0 1px ${alpha(stepColor, 0.2)}`,
        borderColor: alpha(stepColor, 0.5),
    },
}));

const TimelineCircle = styled(Box)(({ theme, stepColor, isActive }) => ({
    width: 56,
    height: 56,
    borderRadius: '50%',
    background: theme.palette.mode === 'dark' ? '#0a0a14' : '#f0f0f5',
    border: `2px solid ${stepColor}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    zIndex: 2,
    boxShadow: `0 0 20px ${alpha(stepColor, 0.5)}, 0 0 40px ${alpha(stepColor, 0.2)}`,
    transition: 'all 0.3s ease',
    [theme.breakpoints.down('sm')]: {
        width: 48,
        height: 48,
    },
    '&:hover': {
        transform: 'scale(1.05)',
        boxShadow: `0 0 30px ${alpha(stepColor, 0.6)}, 0 0 60px ${alpha(stepColor, 0.3)}`,
    },
}));

const TimelineLine = styled(Box)(({ theme }) => ({
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: '2px',
    background: `linear-gradient(180deg, ${alpha('#00D9FF', 0.3)} 0%, ${alpha('#9D4EDD', 0.3)} 100%)`,
    transform: 'translateX(-50%)',
    zIndex: 1,
    display: 'block',
    [theme.breakpoints.down('md')]: {
        display: 'none',
    },
}));

const IconBox = styled(Box)(({ stepColor }) => ({
    width: 56,
    height: 56,
    borderRadius: '16px',
    background: `linear-gradient(135deg, ${stepColor} 0%, ${alpha(stepColor, 0.7)} 100%)`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    boxShadow: `0 8px 24px ${alpha(stepColor, 0.4)}`,
    '& svg': {
        color: '#fff',
    },
}));

export default function Features() {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    const renderDescription = (text) => {
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                const boldText = part.slice(2, -2);
                return (
                                                    <Box
                                                        key={index}
                                                        component="span"
                                                        sx={{
                                                            color: 'text.primary',
                                                            fontWeight: 700,
                                                        }}
                                                    >
                                                        {boldText}
                                                    </Box>
                );
            }
            return <span key={index}>{part}</span>;
        });
    };

    return (
        <Container
            id="features"
            sx={{
                py: { xs: 6, sm: 10 },
                position: 'relative',
            }}
        >
                <Box
                    sx={{
                        width: '100%',
                        maxWidth: { xs: '100%', md: '1200px' },
                        mx: 'auto',
                    }}
                >
                    {/* Header */}
                    <Box
                        component={motion.div}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        sx={{ mb: 5, textAlign: 'center' }}
                    >
                        <Typography
                            component="h2"
                            variant="h2"
                            sx={{
                                color: 'text.primary',
                                fontWeight: 800,
                                fontSize: { xs: '2rem', sm: '3rem', md: '3.5rem' },
                                mb: 1.5,
                                lineHeight: 1.1,
                            }}
                        >
                            How It{' '}
                            <Box
                                component="span"
                                sx={{
                                    background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary?.main || theme.palette.primary.light} 100%)`,
                                    backgroundClip: 'text',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                }}
                            >
                                Works
                            </Box>
                        </Typography>
                        <Typography
                            variant="h6"
                            sx={{
                                color: 'text.secondary',
                                fontWeight: 400,
                                fontSize: { xs: '1rem', sm: '1.2rem' },
                                maxWidth: '900px',
                                mx: 'auto',
                                lineHeight: 1.6,
                            }}
                        >
                            MakeItHappen is a platform that connects students, professionals, and project initiators in a collaborative space designed to facilitate knowledge transfer and direct involvement in finding concrete solutions to social challenges.
                        </Typography>
                    </Box>

                    {/* Timeline */}
                    <Box sx={{ position: 'relative', mt: 5 }}>
                        <TimelineLine />
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {steps.map((step, index) => (
                                <Box
                                    key={step.number}
                                    component={motion.div}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.6, delay: index * 0.1 }}
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        flexDirection: { xs: 'row', md: step.side === 'left' ? 'row' : 'row-reverse' },
                                        position: 'relative',
                                    }}
                                >
                                    {/* Card */}
                                    <Box
                                        sx={{
                                            flex: 1,
                                            maxWidth: { xs: '100%', md: '45%' },
                                            // maxWidth: { xs: '100%', md: '45%' },
                                        }}
                                    >
                                        <StyledCard stepColor={step.color} sx={{ p: { xs: 2.5, sm: 3 } }}>
                                            <Box sx={{ display: 'flex', gap: 2.5, alignItems: 'flex-start' }}>
                                                <IconBox stepColor={step.color}>
                                                    {step.icon}
                                                </IconBox>
                                                <Box sx={{ flex: 1 }}>
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            color: step.color,
                                                            fontSize: '0.7rem',
                                                            fontWeight: 600,
                                                            letterSpacing: 2,
                                                            textTransform: 'uppercase',
                                                            display: 'block',
                                                            mb: 0.5,
                                                        }}
                                                    >
                                                        {step.stage}
                                                    </Typography>
                                                    <Typography
                                                        variant="h5"
                                                        sx={{
                                                            color: 'text.primary',
                                                            fontWeight: 700,
                                                            fontSize: { xs: '1.2rem', sm: '1.35rem' },
                                                            mb: 1.5,
                                                        }}
                                                    >
                                                        {step.title}
                                                    </Typography>
                                                    <Typography
                                                        variant="body1"
                                                        sx={{
                                                            color: 'text.secondary',
                                                            lineHeight: 1.8,
                                                            fontSize: { xs: '0.95rem', sm: '1.05rem' },
                                                        }}
                                                    >
                                                        {renderDescription(step.description)}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </StyledCard>
                                    </Box>

                                    {/* Timeline Circle with STAGE - hidden on mobile */}
                                    <Box
                                        sx={{
                                            position: 'absolute',
                                            left: '50%',
                                            transform: 'translateX(-50%)',
                                            zIndex: 2,
                                            display: { xs: 'none', md: 'flex' },
                                            alignItems: 'center',
                                            gap: 2,
                                            flexDirection: step.side === 'right' ? 'row' : 'row-reverse',
                                        }}
                                    >
                                        <TimelineCircle stepColor={step.color} isActive={index === 0}>
                                            <Typography
                                                variant="h5"
                                                sx={{
                                                    color: step.color,
                                                    fontWeight: 700,
                                                    fontSize: '1.1rem',
                                                }}
                                            >
                                                {step.number}
                                            </Typography>
                                        </TimelineCircle>
                                    </Box>
                                </Box>
                            ))}
                        </Box>
                    </Box>

                    {/* CTA Button */}
                    <Box
                        component={motion.div}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.8 }}
                        sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}
                    >
                        <Button
                            variant="contained"
                            endIcon={<ArrowForwardIcon />}
                            sx={{
                                borderRadius: '50px',
                                px: 5,
                                py: 1.25,
                                fontSize: '1rem',
                                fontWeight: 600,
                                background: `linear-gradient(90deg, ${alpha(theme.palette.primary.main, 0.2)} 0%, ${alpha(theme.palette.secondary?.main || theme.palette.primary.light, 0.2)} 100%)`,
                                border: `1px solid ${alpha(theme.palette.primary.main, 0.5)}`,
                                color: 'text.primary',
                                backdropFilter: 'blur(10px)',
                                boxShadow: `0 8px 32px ${alpha(theme.palette.primary.main, 0.3)}`,
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                    background: `linear-gradient(90deg, ${alpha(theme.palette.primary.main, 0.3)} 0%, ${alpha(theme.palette.secondary?.main || theme.palette.primary.light, 0.3)} 100%)`,
                                    transform: 'translateY(-2px)',
                                    boxShadow: `0 12px 40px ${alpha(theme.palette.primary.main, 0.4)}`,
                                    color: '#fff',
                                    '& .MuiSvgIcon-root': { color: '#fff' },
                                },
                            }}
                            onClick={() => {
                                const element = document.getElementById('features');
                                if (element) {
                                    window.location.href = '/signup';
                                }
                            }}
                        >
                            Launch Your Journey
                        </Button>
                    </Box>
                </Box>
        </Container>
    );
}
