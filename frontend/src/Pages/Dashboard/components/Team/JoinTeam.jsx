import React, { useState } from "react";
import { Alert, Button, Box, TextField } from "@mui/material";
import { useNavigate } from "react-router-dom";

const TEAM_CODE_LENGTH = 6;

export default function JoinTeam({ disabled = false }) {
    const [code, setCode] = useState("");
    const [feedback, setFeedback] = useState(null);
    const navigate = useNavigate();

    const isCodeValid = code.trim().length === TEAM_CODE_LENGTH;

    return (
        <Box>
            <TextField
                label="Team Code"
                fullWidth
                margin="normal"
                value={code}
                onChange={(e) => {
                    const newValue = e.target.value.toUpperCase(); // optional: uppercase input
                    if (newValue.length <= TEAM_CODE_LENGTH) {
                        setCode(newValue);
                    }
                }}
                inputProps={{ maxLength: TEAM_CODE_LENGTH }}
                disabled={disabled}
            />

            <Button
                onClick={() => {
                    if (isCodeValid) {
                        navigate(`/team/join/${code.trim()}`);
                    } else {
                        setFeedback({ type: "error", message: "Please enter a valid 6-character team code." });
                    }
                }}
                disabled={disabled || !isCodeValid}
                sx={{
                    backgroundColor: (theme) => theme.palette.mode === 'dark' ? '#fff' : '#000',
                    color: (theme) => theme.palette.mode === 'dark' ? '#000' : '#fff',
                    '&:hover': {
                        backgroundColor: (theme) => theme.palette.mode === 'dark' ? '#e0e0e0' : '#222',
                    },
                    '&.Mui-disabled': {
                        backgroundColor: (theme) => theme.palette.mode === 'dark' ? '#ccc' : '#aaa',
                        color: (theme) => theme.palette.mode === 'dark' ? '#666' : '#eee',
                    },
                    textTransform: 'none',
                    fontWeight: 600,
                }}
            >
                Join Team
            </Button>

            {disabled && (
                <Alert severity="info" sx={{ mt: 2 }}>
                    You must leave your current team to join a new one.
                </Alert>
            )}

            {feedback && (
                <Alert severity={feedback.type} sx={{ mt: 2 }}>
                    {feedback.message}
                </Alert>
            )}
        </Box>
    );
}
