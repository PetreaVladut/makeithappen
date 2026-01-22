import React, { useState } from "react";
import { Alert, Button, Box, TextField } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";

const TEAM_CODE_LENGTH = 6;

export default function JoinTeam({ disabled = false }) {
    const theme = useTheme();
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
                    const newValue = e.target.value; // optional: uppercase input
                    if (newValue.length <= TEAM_CODE_LENGTH) {
                        setCode(newValue);
                    }
                }}
                inputProps={{ maxLength: TEAM_CODE_LENGTH }}
                disabled={disabled}
            />

            <Button
                variant="contained"
                color="primary"
                onClick={() => {
                    if (isCodeValid) {
                        navigate(`/team/join/${code.trim()}`);
                    } else {
                        setFeedback({ type: "error", message: "Please enter a valid 6-character team code." });
                    }
                }}
                disabled={disabled || !isCodeValid}
                sx={{
                    textTransform: 'none',
                    fontWeight: 600,
                    '&.Mui-disabled': {
                        color: `${theme.palette.mode === 'dark' ? '#9e9e9e' : '#616161'} !important`,
                        backgroundColor: `${theme.palette.mode === 'dark' ? '#424242' : '#e0e0e0'} !important`,
                    },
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
