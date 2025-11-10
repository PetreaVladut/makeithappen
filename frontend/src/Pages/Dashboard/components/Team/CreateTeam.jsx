import React, { useState } from "react";
import { Box, Button, TextField, Alert } from "@mui/material";
import { authFetch } from "../../../Auth/Utilities/authFetch";

export default function CreateTeam({ onCreated, disabled = false }) {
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
                onClick={handleCreate}
                disabled={disabled || !teamName.trim()}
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
                Create
            </Button>

            {disabled && (
                <Alert severity="info" sx={{ mt: 2 }}>
                    You must leave your current team to create a new one.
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
