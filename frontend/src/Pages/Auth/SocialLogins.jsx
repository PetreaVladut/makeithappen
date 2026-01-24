import React from 'react';
import {
    Box, Button, CircularProgress
} from '@mui/material';
import { GoogleIcon, MicrosoftIcon, SiglaUVT } from './Sign-in/components/CustomIcons.jsx';
import useGooglePopup from "./Utilities/useGooglePopup.js";

// Styled social button matching the reference design
const socialButtonStyles = {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '12px',
    padding: '10px 16px',
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: '14px',
    fontWeight: 500,
    textTransform: 'none',
    transition: 'all 0.2s ease',
    '&:hover': {
        backgroundColor: 'rgba(30, 41, 59, 0.8)',
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    '& .MuiButton-startIcon': {
        marginRight: '8px',
        '& svg, & img': {
            transition: 'transform 0.2s ease',
        },
    },
    '&:hover .MuiButton-startIcon svg, &:hover .MuiButton-startIcon img': {
        transform: 'scale(1.1)',
    },
};

export default function SocialLogins({
    loadingMicrosoft,
    loadingUVT,
    loginWithUVT,
    handleMicrosoftLogin,
    setAlert,
    navigate
}) {
    const signInWithGoogle = useGooglePopup({
        clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        onSuccess: async (accessToken) => {
            try {
                const userInfo = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
                    headers: { Authorization: `Bearer ${accessToken}` },
                }).then(res => res.json());

                const res = await fetch("/api/auth/google-login/", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ token: accessToken }),
                });

                const data = await res.json();
                if (res.ok) {
                    localStorage.setItem("accessToken", data.access);
                    localStorage.setItem("refreshToken", data.refresh);
                    navigate("/dashboard");
                } else {
                    setAlert({ message: data.detail || "Login failed", severity: "error" });
                }
            } catch (err) {
                console.error("Google login error:", err);
                setAlert({ message: "Google login failed", severity: "error" });
            }
        },
        onError: (err) => {
            console.error("Google login failed:", err);
            setAlert({ message: "Google login failed", severity: "error" });
        },
    });

    return (
        <Box sx={{ display: 'flex', flexDirection: 'row', gap: 2, width: '100%' }}>
            <Button
                variant="outlined"
                startIcon={loadingUVT ? <CircularProgress size={18} sx={{ color: 'white' }} /> : <SiglaUVT />}
                onClick={loginWithUVT}
                disabled={loadingUVT}
                sx={socialButtonStyles}
            >
                e-uvt.ro
            </Button>

            <Button
                type="button"
                variant="outlined"
                startIcon={<GoogleIcon />}
                onClick={signInWithGoogle}
                sx={socialButtonStyles}
            >
                Google
            </Button>

            <Button
                variant="outlined"
                startIcon={loadingMicrosoft ? <CircularProgress size={18} sx={{ color: 'white' }} /> : <MicrosoftIcon />}
                onClick={handleMicrosoftLogin}
                disabled={loadingMicrosoft}
                sx={socialButtonStyles}
            >
                Microsoft
            </Button>
        </Box>
    );
}
