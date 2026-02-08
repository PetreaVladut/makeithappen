import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { initKeycloakForRedirect } from '../Utilities/keycloak';
import { API_BASE } from '../Utilities/contants.js';
import { Box, CircularProgress, Typography, useTheme } from '@mui/material';

const RedirectUVT = () => {
    const navigate = useNavigate();
    const theme = useTheme();

    useEffect(() => {
        const loginWithKeycloak = async () => {
            try {
                const keycloak = await initKeycloakForRedirect({
                    checkLoginIframe: false,
                    flow: 'standard',
                    pkceMethod: 'S256',
                });

                const nextParam = new URLSearchParams(window.location.search).get('next');
                const redirectUri = nextParam
                    ? `${window.location.origin}/redirect-uvt?next=${nextParam}`
                    : `${window.location.origin}/redirect-uvt`;

                if (!keycloak.authenticated || !keycloak.idToken) {
                    keycloak.login({ redirectUri });
                    return;
                }

                if (nextParam === 'euvtdev') {
                    sessionStorage.setItem('euvt_dev_token', keycloak.idToken);
                    navigate('/euvtdev');
                    return;
                }

                const response = await fetch(`${API_BASE}/auth/uvt-login/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token: keycloak.idToken }),
                });

                const data = await response.json();
                if (response.ok) {
                    localStorage.setItem('accessToken', data.access);
                    localStorage.setItem('refreshToken', data.refresh);
                    navigate('/dashboard');
                } else {
                    navigate('/login', { state: { error: data.detail || 'Login failed' } });
                }
            } catch (err) {
                console.error('Keycloak redirect error:', err);
                navigate('/login', { state: { error: 'Keycloak redirect error' } });
            }
        };

        loginWithKeycloak();
    }, [navigate]);


    return (
        <Box
            display="flex"
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            height="90vh"
            textAlign="center"
        >
            <CircularProgress size={60} thickness={5} />
            <Typography variant="h6" mt={3}>
                Logging in with e-UVT...
            </Typography>
        </Box>
    );
};

export default RedirectUVT;