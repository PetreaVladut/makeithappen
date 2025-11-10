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
// import {FacebookIcon} from "lucide-react";

function Copyright() {
    return (
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
            {'Copyright © '}
            Community Ideas Platform 2025
            <br />
            Powered by students & local changemakers from Timișoara
        </Typography>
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
            setMessage('✅ Subscribed successfully!');
            setEmail('');
        } catch (err) {
            console.error(err);
            setError('❌ Subscription failed. Please try again.');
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
                    }}
                >
                    <Box sx={{ width: { xs: '100%', sm: '60%' } }}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Box
                                onClick={handleLogoClick}
                                sx={{
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'flex-start',
                                }}
                            >
                                <Sitemark />
                            </Box>
                        </Box>
                        <Typography variant="body2" gutterBottom sx={{ fontWeight: 600, mt: 2 }}>
                            Stay connected
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                            Get the latest updates on student projects and local challenges - straight to your inbox.
                        </Typography>
                        <InputLabel htmlFor="email-newsletter">Email</InputLabel>
                        <Stack direction="row" spacing={1} useFlexGap>
                            <TextField
                                id="email-newsletter"
                                hiddenLabel
                                size="small"
                                variant="outlined"
                                fullWidth
                                placeholder="Your email address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                error={!!error}
                                helperText={error}
                                sx={{ width: '250px' }}
                            />
                            <Button
                                variant="contained"
                                color="primary"
                                size="small"
                                sx={{ flexShrink: 0 }}
                                onClick={handleSubscribe}
                            >
                                Subscribe
                            </Button>
                        </Stack>
                        {message && (
                            <Typography variant="caption" sx={{ mt: 1, display: 'block', color: 'success.main' }}>
                                {message}
                            </Typography>
                        )}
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
                    <Link color="text.secondary" variant="body2" href="#highlights">
                        Highlights
                    </Link>
                    <Link color="text.secondary" variant="body2" href="#testimonials">
                        Innovation in Action
                    </Link>
                    <Link color="text.secondary" variant="body2" href="#pricing">
                        Get involved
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
                    <Link color="text.secondary" variant="body2" href="https://www.uvt.ro/en/cercetare/cercetare-si-inovare/inovare-si-transfer-tehnologic-old/cum-apelez-la-serviciile-ctt-uvt/">
                        Partnerships
                    </Link>
                </Box>

                <Box sx={{ display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', gap: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                        Legal
                    </Typography>
                    <Link color="text.secondary" variant="body2" href="/terms">
                        Terms of Use
                    </Link>
                    <Link color="text.secondary" variant="body2" href="/privacy">
                        Privacy Policy
                    </Link>
                    <Link color="text.secondary" variant="body2" href="/accessibility">
                        Accessibility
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
                    <Link color="text.secondary" variant="body2" href="/privacy">
                        Privacy Policy
                    </Link>
                    <Typography sx={{ display: 'inline', mx: 0.5, opacity: 0.5 }}>
                        &nbsp;•&nbsp;
                    </Typography>
                    <Link color="text.secondary" variant="body2" href="/terms">
                        Terms of Use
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
