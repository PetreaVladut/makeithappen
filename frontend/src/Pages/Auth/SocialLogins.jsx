import React from 'react';
import {
    Box, Button, CircularProgress, Divider
} from '@mui/material';
import { GoogleIcon, MicrosoftIcon, SiglaUVT } from './Sign-in/components/CustomIcons.jsx';
import useGooglePopup from "./Utilities/useGooglePopup.js";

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
        <>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Button
                    fullWidth
                    variant="outlined"
                    startIcon={loadingUVT ? <CircularProgress size={20} /> : <SiglaUVT />}
                    onClick={loginWithUVT}
                    disabled={loadingUVT}
                >
                    e-uvt.ro
                </Button>

                <Button
                    type="button"
                    fullWidth
                    variant="outlined"
                    startIcon={<GoogleIcon />}
                    onClick={signInWithGoogle}
                >
                    Google
                </Button>


                <Button
                    fullWidth
                    variant="outlined"
                    startIcon={loadingMicrosoft ? <CircularProgress size={20} /> : <MicrosoftIcon />}
                    onClick={handleMicrosoftLogin}
                    disabled={loadingMicrosoft}
                >
                    Microsoft
                </Button>
            </Box>
        </>
    );
}
