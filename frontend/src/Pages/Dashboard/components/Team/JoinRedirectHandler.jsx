import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Box, CircularProgress, Typography, useTheme } from "@mui/material";
import { authFetch } from "../../../Auth/Utilities/authFetch";

export default function JoinRedirectHandler() {
    const { code } = useParams();
    const navigate = useNavigate();
    const theme = useTheme();
    const [error, setError] = useState(null);

    useEffect(() => {
        const joinTeam = async () => {
            try {
                const delay = new Promise(resolve => setTimeout(resolve, 1000));
                const joinRes = authFetch("/posts/team/join/", {
                    method: "POST",
                    body: JSON.stringify({ code }),
                });

                const [res] = await Promise.all([joinRes, delay]);

                if (res.ok) {
                    navigate("/team", { replace: true });
                } else {
                    const errData = await res.json();
                    setError(errData.error || "Failed to join team.");
                }
            } catch (e) {
                setError("Unexpected error during auto-join.");
            }
        };

        joinTeam();
    }, [code, navigate]);

    return (
        <Box
            sx={{
                height: "100vh",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                bgcolor: theme.palette.background.default,
                px: 3,
            }}
        >
            <CircularProgress
                size={70}
                thickness={4.5}
                sx={{
                    color: theme.palette.primary.main,
                    mb: 3,
                    animationDuration: "800ms",
                }}
            />
            <Typography variant="h5" fontWeight="bold" color="primary" sx={{ mb: 1 }}>
                Joining your team...
            </Typography>
            <Typography variant="body2" color="text.secondary" maxWidth="sm">
                Please wait while we connect you with your teammates.
            </Typography>

            {error && (
                <Typography color="error" sx={{ mt: 3 }}>
                    {error}
                </Typography>
            )}
        </Box>
    );
}
