import React, { useState } from "react";
import { Box, Button, TextField, Alert } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { authFetch } from "../../../Auth/Utilities/authFetch";

export default function CreateTeam({ onCreated, disabled = false, disabledMessage = "You must leave your current team to create a new one." }) {
    const theme = useTheme();
    const [teamName, setTeamName] = useState("");
    const [feedback, setFeedback] = useState(null);

    const handleCreate = async () => {
        const res = await authFetch("/posts/team/create/", {
            method: "POST",
            body: JSON.stringify({ name: teamName }),
        });

        const data = await res.json();
        if (res.ok) {
            setFeedback({ type: "success", message: data.message });
            setTeamName(""); // clear form
            onCreated?.(); // trigger refresh
        } else {
            setFeedback({ type: "error", message: data.error || "Error creating team." });
        }
    };

    return (
        <Box>
            <TextField
                label="Team Name"
                fullWidth
                margin="normal"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                disabled={disabled}
            />
            <Button
                variant="contained"
                color="primary"
                onClick={handleCreate}
                disabled={disabled || !teamName.trim()}
                sx={{
                    textTransform: 'none',
                    fontWeight: 600,
                    '&.Mui-disabled': {
                        color: `${theme.palette.mode === 'dark' ? '#9e9e9e' : '#616161'} !important`,
                        backgroundColor: `${theme.palette.mode === 'dark' ? '#424242' : '#e0e0e0'} !important`,
                    },
                }}
            >
                Create
            </Button>

            {disabled && (
                <Alert severity="info" sx={{ mt: 2 }}>
                    {disabledMessage}
                </Alert>
            )}

            {/*{feedback && (*/}
            {/*    <Alert severity={feedback.type} sx={{ mt: 2 }}>*/}
            {/*        {feedback.message}*/}
            {/*    </Alert>*/}
            {/*)}*/}
        </Box>
    );
}
