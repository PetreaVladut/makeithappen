import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import keycloak from '../Utilities/keycloak';
import { Box, CircularProgress, Typography, useTheme } from '@mui/material';

const RedirectUVT = () => {
    const navigate = useNavigate();
    const theme = useTheme();

    useEffect(() => {
        const loginWithKeycloak = async () => {
            try {
                await keycloak.init({
                    checkLoginIframe: false,
                    flow: 'standard',
                    pkceMethod: 'S256',
                });

                if (!keycloak.authenticated || !keycloak.idToken) {
                    keycloak.login({
                        redirectUri: `${window.location.origin}/redirect-uvt`,
                    });
                    return;
                }

                // ... dacă deja ești autentificat, mergi mai departe
                const response = await fetch('/api/auth/uvt-login/', {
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