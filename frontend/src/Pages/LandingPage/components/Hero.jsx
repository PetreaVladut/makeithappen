import * as React from 'react';
import {
    Box, Container, Stack, TextField, Typography,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { motion } from 'framer-motion';
import ci1 from '../../../Assets/LandingPage/lp_main_image_1.png';
import ci2 from '../../../Assets/LandingPage/lp_main_image_2.png';
import { AnimatePresence } from 'framer-motion';
import {Typewriter} from "react-simple-typewriter";
import Particles from '@tsparticles/react';
import { loadFull } from 'tsparticles';
const MotionBox = motion(Box);
import { useSwipeable } from 'react-swipeable';
import { useNavigate } from 'react-router-dom';
import LogoCollection from "./LogoCollection.jsx";
import Features from "./Features.jsx";
import Divider from "@mui/material/Divider";
import Testimonials from "./Testimonials.jsx";
import Highlights from "./Highlights.jsx";
import Pricing from "./Pricing.jsx";
import FAQ from "./FAQ.jsx";
import Footer from "./Footer.jsx";
import {useEffect, useState} from "react";

const images = [
    { src: ci1 },
    { src: ci2 }
];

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
    const handlers = useSwipeable({
        onSwipedLeft: () => setActiveIndex((prev) => (prev + 1) % images.length),
        onSwipedRight: () => setActiveIndex((prev) => (prev - 1 + images.length) % images.length),
        preventDefaultTouchmoveEvent: true,
        trackMouse: true, // optional, enables mouse swipe on desktop
    });
    const [scrollYPercent, setScrollYPercent] = useState(50);
    useEffect(() => {
        const handleScroll = () => {
            const scrollTop = window.scrollY;
            const maxScroll = document.body.scrollHeight - window.innerHeight;
            const percent = 50 + (scrollTop / maxScroll) * 30; // adjust 30 for intensity
            setScrollYPercent(percent);
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);



    const navigate = useNavigate();

    const [email, setEmail] = React.useState('');
    const [activeIndex, setActiveIndex] = React.useState(0);
    const [hovering, setHovering] = React.useState(false);
    const [gradientPos, setGradientPos] = React.useState({ x: 50, y: -20 });

    const current = images[activeIndex];

    const handleMouseMove = (e) => {
        const bounds = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - bounds.left) / bounds.width) * 100;
        const y = ((e.clientY - bounds.top) / bounds.height) * 100 - 30;
        setGradientPos({ x, y });

        // Apply parallax offsets
        const offsetX = ((e.clientX - bounds.left) / bounds.width - 0.5) * 10;
        const offsetY = ((e.clientY - bounds.top) / bounds.height - 0.5) * 10;
        document.documentElement.style.setProperty('--hero-offset-x', `${offsetX}px`);
        document.documentElement.style.setProperty('--hero-offset-y', `${offsetY}px`);
    };

    React.useEffect(() => {
        const interval = setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % images.length);
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <motion.div
            id="hero"
            onMouseMove={handleMouseMove}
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
  ellipse 210% 75% at ${gradientPos.x}% ${scrollYPercent}%,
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
  ellipse 210% 75% at ${gradientPos.x}% ${scrollYPercent}%,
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

                <StyledBoxWrapper
                    {...handlers} // 👈 Enables swipe left/right
                    onMouseEnter={() => setHovering(true)}
                    onMouseLeave={() => setHovering(false)}
                >

                    <AnimatePresence mode="sync">
                        {images.map((img, index) =>
                            index === activeIndex ? (
                                <ImageLayer
                                    key={img.src}
                                    initial={{
                                        opacity: 0,
                                        scale: 1.02,
                                        filter: 'blur(8px)',
                                    }}
                                    animate={{
                                        opacity: 1,
                                        scale: hovering ? 1.04 : 1.025,
                                        filter: 'blur(0px) brightness(1.03)',
                                    }}
                                    exit={{
                                        opacity: 0,
                                        scale: 1.02,
                                        filter: 'blur(8px)',
                                    }}
                                    transition={{
                                        opacity: { duration: 1.2, ease: 'easeInOut' },
                                        scale: { duration: 8, ease: 'easeOut' },
                                        filter: { duration: 1.2 },
                                    }}
                                    style={{
                                        backgroundImage: `url(${img.src})`,
                                        transform: `translate(var(--hero-offset-x, 0), var(--hero-offset-y, 0))`,
                                        willChange: 'opacity, transform, filter',
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        height: '100%',
                                        zIndex: 0,
                                    }}
                                />
                            ) : null
                        )}
                    </AnimatePresence>

                    <Box sx={{ position: 'absolute', bottom: 12, width: '100%', display: 'flex', justifyContent: 'center', gap: 1, zIndex: 5 }}>
                        {images.map((_, i) => (
                            <Box
                                key={i}
                                onClick={() => setActiveIndex(i)}
                                sx={{
                                    width: 10,
                                    height: 10,
                                    borderRadius: '50%',
                                    backgroundColor: i === activeIndex ? 'primary.main' : 'grey.500',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s ease',
                                    '&:hover': {
                                        backgroundColor: 'primary.dark',
                                    },
                                }}
                            />
                        ))}
                    </Box>

                    <Box
                        sx={{
                            position: 'absolute',
                            width: 150,
                            height: 150,
                            borderRadius: '50%',
                            background: 'radial-gradient(circle, rgba(0,172,255,0.3) 0%, transparent 70%)',
                            pointerEvents: 'none',
                            mixBlendMode: 'screen',
                            transform: `translate(${gradientPos.x}px, ${gradientPos.y}px)`,
                            transition: 'transform 0.05s ease',
                            zIndex: 1,
                        }}
                    />

                    <Particles
                        id="tsparticles"
                        init={loadFull}
                        options={{
                            fullScreen: false,
                            fpsLimit: 60,
                            particles: {
                                number: { value: 30 },
                                color: { value: "#00aaff" },
                                shape: { type: "circle" },
                                opacity: { value: 0.3 },
                                size: { value: { min: 1, max: 4 } },
                                move: { enable: true, speed: 1 },
                            },
                        }}
                        style={{
                            position: 'absolute',
                            zIndex: 0,
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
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
            <Highlights />
            <Divider />
            <Pricing />
            <Divider />
            <FAQ />
            <Divider />
            <Footer />

        </Box>
        </motion.div>
    )
}
