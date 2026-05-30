import * as React from 'react';
import {
    Box, Container, Stack, TextField, Typography,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { motion } from 'framer-motion';
import uvtImage from '../../../Assets/uvt-sus.webp';
import {Typewriter} from "react-simple-typewriter";
// Particles removed for performance - was consuming too much RAM
// import Particles from '@tsparticles/react';
// import { loadFull } from 'tsparticles';
const MotionBox = motion(Box);
// import { useSwipeable } from 'react-swipeable'; // Removed - no longer needed
import { useNavigate } from 'react-router-dom';
import LogoCollection from "./LogoCollection.jsx";
import Features from "./Features.jsx";
import Divider from "@mui/material/Divider";
import Testimonials from "./Testimonials.jsx";
import FAQ from "./FAQ.jsx";
import Footer from "./Footer.jsx";
import {useEffect, useState} from "react";


const StyledBoxWrapper = styled(Box)(({ theme }) => ({
    position: 'relative',
    width: '100%',
    height: 500,
    marginTop: theme.spacing(8),
    borderRadius: theme.shape.borderRadius,
    overflow: 'hidden',
    cursor: 'pointer',
    outline: '6px solid',
    outlineColor: 'hsla(220, 25%, 80%, 0.2)',
    border: '1px solid',
    borderColor: theme.palette.grey[200],
    boxShadow: '0 0 24px 12px hsla(220, 100%, 85%, 0.3)',
    animation: 'pulse-glow 2.5s ease-in-out infinite',
    transition: 'all 0.4s ease',
    transform: 'scale(1)',

    '&:hover': {
        transform: 'scale(1.02)',
        outlineColor: 'hsla(220, 100%, 85%, 0.5)',
        boxShadow: '0 0 36px 18px hsla(220, 100%, 85%, 0.4)',
    },

    [theme.breakpoints.up('sm')]: {
        marginTop: theme.spacing(10),
        height: 700,
    },

    ...theme.applyStyles('dark', {
        outlineColor: 'hsla(210, 100%, 60%, 0.1)',
        borderColor: theme.palette.grey[700],
        boxShadow: '0 0 28px 14px hsla(210, 100%, 60%, 0.3)',
        animation: 'pulse-glow-dark 2.5s ease-in-out infinite',
        '&:hover': {
            outlineColor: 'hsla(210, 100%, 60%, 0.3)',
            boxShadow: '0 0 40px 20px hsla(210, 100%, 60%, 0.4)',
        },
    }),

    '@keyframes pulse-glow': {
        '0%': { boxShadow: '0 0 24px 12px hsla(220, 100%, 85%, 0.3)' },
        '50%': { boxShadow: '0 0 36px 18px hsla(220, 100%, 85%, 0.5)' },
        '100%': { boxShadow: '0 0 24px 12px hsla(220, 100%, 85%, 0.3)' },
    },

    '@keyframes pulse-glow-dark': {
        '0%': { boxShadow: '0 0 28px 14px hsla(210, 100%, 60%, 0.3)' },
        '50%': { boxShadow: '0 0 40px 20px hsla(210, 100%, 60%, 0.5)' },
        '100%': { boxShadow: '0 0 28px 14px hsla(210, 100%, 60%, 0.3)' },
    },


}));


const ImageLayer = styled(MotionBox)(({ theme }) => ({
    width: '100%',
    height: '100%',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    transition: 'background-image 1s ease',
    position: 'absolute',
    top: 0,
    left: 0,
}));

export default function Hero() {
    const [scrollYPercent, setScrollYPercent] = useState(50);
    useEffect(() => {
        let ticking = false;
        const handleScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    const scrollTop = window.scrollY;
                    const maxScroll = document.body.scrollHeight - window.innerHeight;
                    const percent = 50 + (scrollTop / maxScroll) * 30;
                    setScrollYPercent(percent);
                    ticking = false;
                });
                ticking = true;
            }
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);



    const navigate = useNavigate();

    const [email, setEmail] = React.useState('');

    return (
        <motion.div
            id="hero"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            style={{ width: '100%', position: 'relative', overflow: 'hidden' }}
        >
            <Box
                sx={(theme) => ({
                    width: '100%',
                    position: 'relative',
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: 'cover',
                    transition: 'background-position 0.4s ease, background-image 0.4s ease',
                    backgroundImage: `radial-gradient(
  ellipse 210% 75% at 50% ${scrollYPercent}%,
  hsla(210, 100%, 60%, 0.35),
  transparent
)`
,
                    backdropFilter: 'blur(2px)',
                    animation: 'pulse-bg 15s ease-in-out infinite',
                    '@keyframes pulse-bg': {
                        '0%': { backgroundPosition: 'center top' },
                        '50%': { backgroundPosition: 'center bottom' },
                        '100%': { backgroundPosition: 'center top' },
                    },
                    ...theme.applyStyles('dark', {
                        backgroundImage: `radial-gradient(
  ellipse 210% 75% at 50% ${scrollYPercent}%,
  hsla(210, 100%, 30%, 0.45),
  transparent
)`
,
                    }),
                })}
            >


            <Container
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    pt: { xs: 14, sm: 20 },
                    pb: { xs: 8, sm: 12 },
                }}
            >
                <Stack spacing={2} useFlexGap sx={{ alignItems: 'center', width: { xs: '100%', sm: '70%' } }}>
                    <Typography
                        variant="h1"
                        sx={{
                            display: 'flex',
                            flexDirection: { xs: 'column', sm: 'row' },
                            alignItems: 'center',
                            fontSize: 'clamp(3rem, 10vw, 3.5rem)',
                        }}
                    >
                        Empowering&nbsp;
                        <Typography
                            component="span"
                            sx={(theme) => {
                                const color = theme.palette.mode === 'dark'
                                    ? theme.palette.primary.light
                                    : theme.palette.primary.main;

                                return {
                                    fontSize: 'inherit',
                                    fontWeight: 600,
                                    color: color,
                                    WebkitTextStroke: `1px ${color}`,
                                    textShadow: `
        0 0 3px ${color},
        0 0 5px ${color},
        0 0 6px ${color}
      `,
                                    animation: 'glowPulseMatch 2.5s ease-in-out infinite',
                                    '@keyframes glowPulseMatch': {
                                        '0%, 100%': {
                                            textShadow: `
            0 0 3px ${color},
            0 0 5px ${color},
            0 0 6px ${color}
          `,
                                        },
                                        '50%': {
                                            textShadow: `
            0 0 1px ${color},
            0 0 2px ${color},
            0 0 3px ${color}
          `,
                                        },
                                    },
                                };
                            }}
                        >
                            Innovation
                        </Typography>





                    </Typography>


                    <Typography
                        variant="h6"
                        sx={{ textAlign: 'center', color: 'text.secondary', mt: 2 }}
                    >
                        <Typewriter
                            words={[
                                'Connecting visionary ideas from the local community',
                                'Empowering students to drive innovation',
                                'Bridging people, ideas, and action'
                            ]}
                            loop
                            cursor
                            cursorStyle="_"
                            typeSpeed={70}
                            deleteSpeed={50}
                            delaySpeed={2000}
                        />
                    </Typography>
                </Stack>

                <StyledBoxWrapper>

                    {/* Background Image */}
                    <Box
                        sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            backgroundImage: `url(${uvtImage})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            zIndex: 0,
                        }}
                    />
                    {/* Dark Blue Gradient Overlay */}
                    <Box
                        sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            background: 'linear-gradient(135deg, rgba(2, 20, 40, 0.65) 0%, rgba(6, 45, 80, 0.55) 50%, rgba(10, 60, 100, 0.5) 100%)',
                            zIndex: 1,
                        }}
                    />



                </StyledBoxWrapper>
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.2, duration: 0.5 }}
                    onClick={() => navigate('/signin')}
                    style={{
                        background: '#1976d2',
                        color: '#fff',
                        border: 'none',
                        padding: '1rem 2rem',
                        borderRadius: '2rem',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        marginTop: '2rem',
                        boxShadow: '0 0 12px rgba(0,172,255,0.6)'
                    }}
                >
                    Explore Projects
                </motion.button>

            </Container>

            <LogoCollection />
            <Features />
            <Divider />
            <Testimonials />
            <Divider />
            <FAQ />
            <Divider />
            <Footer />

        </Box>
        </motion.div>
    )
}
