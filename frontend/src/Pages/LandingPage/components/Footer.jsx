import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import GitHubIcon from '@mui/icons-material/GitHub';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import FacebookIcon from '@mui/icons-material/Facebook';
import SitemarkIcon from './SitemarkIcon.jsx';
import axios from 'axios';
import InstagramIcon from '@mui/icons-material/Instagram';
import Sitemark from "./SitemarkIcon.jsx";
import logoImg from '../../../Assets/logo.png';
// import {FacebookIcon} from "lucide-react";

function Copyright() {
    const currentYear = new Date().getFullYear();
    return (
        <Box sx={{ mt: 1 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                © {currentYear} <Box component="span" sx={{ fontWeight: 700, color: 'primary.main' }}>MakeItHappen</Box> — Universitatea de Vest din Timișoara
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5, display: 'block', opacity: 0.8 }}>
                Powered by students & local changemakers
            </Typography>
        </Box>
    );
}

export default function Footer() {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const handleLogoClick = () => {
        window.location.href = '/';
    };

    const isValidEmail = (email) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    const handleSubscribe = async () => {
        setMessage('');
        setError('');

        if (!isValidEmail(email)) {
            setError('Please enter a valid email address.');
            return;
        }

        try {
            await axios.post(
                'https://api.brevo.com/v3/contacts',
                {
                    email,
                    listIds: [2], // 🔁 Replace with your real list ID
                    updateEnabled: true,
                },
                {
                    headers: {
                        'api-key': import.meta.env.VITE_NEWSLETTER_KEY,
                        'Content-Type': 'application/json',
                    },
                }
            );
            setMessage('Subscribed successfully!');
            setEmail('');
        } catch (err) {
            console.error(err);
            setError('Subscription failed. Please try again.');
        }
    };

    return (
        <Container
            sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: { xs: 4, sm: 8 },
                py: { xs: 8, sm: 10 },
                textAlign: { sm: 'center', md: 'left' },
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    width: '100%',
                    justifyContent: 'space-between',
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                        minWidth: { xs: '100%', sm: '60%' },
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    <Box sx={{ width: { xs: '100%', sm: '60%' }, display: 'flex', alignItems: 'center', justifyContent: 'center', py: 4 }}>
                        <Box
                            onClick={handleLogoClick}
                            sx={{
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Box
                                component="img"
                                src={logoImg}
                                alt="Make it happen logo"
                                loading="lazy"
                                decoding="async"
                                sx={{
                                    height: { xs: 80, sm: 120 },
                                    width: 'auto',
                                    objectFit: 'contain',
                                    filter: 'brightness(0) invert(1)',
                                    transition: 'transform 0.3s ease, filter 0.3s ease',
                                    '&:hover': {
                                        transform: 'scale(1.05)',
                                    },
                                }}
                            />
                        </Box>
                    </Box>
                </Box>

                <Box sx={{ display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', gap: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                        Discover
                    </Typography>
                    <Link color="text.secondary" variant="body2" href="#hero">
                        Empowering Innovation
                    </Link>
                    <Link color="text.secondary" variant="body2" href="#features">
                        How the Platform Works
                    </Link>
                    <Link color="text.secondary" variant="body2" href="#testimonials">
                        Innovation in Action
                    </Link>
                    <Link color="text.secondary" variant="body2" href="#faq">
                        FAQs
                    </Link>
                </Box>

                <Box sx={{ display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', gap: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                        Platform
                    </Typography>
                    <Link color="text.secondary" variant="body2" href="https://www.uvt.ro/en/cercetare/cercetare-si-inovare/inovare-si-transfer-tehnologic/">
                        About us
                    </Link>
                    <Link color="text.secondary" variant="body2" href="https://www.uvt.ro/en/cercetare/cercetare-si-inovare/inovare-si-transfer-tehnologic-old/cum-apelez-la-serviciile-ctt-uvt/">
                        Contact
                    </Link>
                </Box>

                <Box sx={{ display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', gap: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                        Legal
                    </Typography>
                    <Link color="text.secondary" variant="body2" href="https://www.uvt.ro/gdpr/">
                        GDPR
                    </Link>
                    <Link color="text.secondary" variant="body2" href="/terms">
                        Terms of Use
                    </Link>
                    <Link color="text.secondary" variant="body2" href="https://www.uvt.ro/politica-de-confidentialitate/">
                        Privacy Policy
                    </Link>
                    <Link color="text.secondary" variant="body2" href="https://www.uvt.ro/politica-cookies/">
                        Cookies Policy
                    </Link>
                </Box>
            </Box>

            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    pt: { xs: 4, sm: 8 },
                    width: '100%',
                    borderTop: '1px solid',
                    borderColor: 'divider',
                }}
            >
                <div>
                    <Link color="text.secondary" variant="body2" href="https://www.uvt.ro/gdpr/">
                        GDPR
                    </Link>
                    <Typography sx={{ display: 'inline', mx: 0.5, opacity: 0.5 }}>
                        &nbsp;•&nbsp;
                    </Typography>
                    <Link color="text.secondary" variant="body2" href="/terms">
                        Terms of Use
                    </Link>
                    <Typography sx={{ display: 'inline', mx: 0.5, opacity: 0.5 }}>
                        &nbsp;•&nbsp;
                    </Typography>
                    <Link color="text.secondary" variant="body2" href="https://www.uvt.ro/politica-de-confidentialitate/">
                        Privacy Policy
                    </Link>
                    <Typography sx={{ display: 'inline', mx: 0.5, opacity: 0.5 }}>
                        &nbsp;•&nbsp;
                    </Typography>
                    <Link color="text.secondary" variant="body2" href="https://www.uvt.ro/politica-cookies/">
                        Cookies Policy
                    </Link>
                    <Copyright />
                </div>
                <Stack direction="row" spacing={1} useFlexGap sx={{ color: 'text.secondary' }}>
                    <IconButton color="inherit" size="small" href="https://www.instagram.com/cdi_uvt/" aria-label="GitHub">
                        <InstagramIcon />
                    </IconButton>
                    <IconButton color="inherit" size="small" href="https://www.facebook.com/CDI.UVT" aria-label="X">
                        <FacebookIcon />
                    </IconButton>
                    <IconButton color="inherit" size="small" href="https://www.linkedin.com/school/west-university-of-timisoara/posts/?feedView=all" aria-label="LinkedIn">
                        <LinkedInIcon />
                    </IconButton>
                </Stack>
            </Box>
        </Container>
    );
}
