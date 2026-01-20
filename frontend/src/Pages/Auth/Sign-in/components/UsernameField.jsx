// 📁 src/auth/Sign-in/components/UsernameField.jsx
import React, { useState } from 'react';
import { FormControl, FormLabel, TextField, Typography } from '@mui/material';

export default function UsernameField({ username, onChange, error }) {
    const [focused, setFocused] = useState(false);
    const [touched, setTouched] = useState(false);

    const handleChange = (e) => {
        const value = e.target.value;
        const isValid = /^[a-zA-Z0-9._]*$/.test(value);
        if (isValid && value.length <= 64) {
            onChange(e);
        }
    };

    const handleFocus = () => {
        setFocused(true);
        setTouched(true);
    };

    const handleBlur = () => {
        setFocused(false);
    };

    const handleKeyDown = (e) => {
        // Only block Space and Enter, allow Tab for navigation
        if ([' ', 'Enter'].includes(e.key)) {
            e.preventDefault();
        }
    };

    const blockClipboardEvents = (e) => e.preventDefault();

    return (
        <FormControl error={touched && !!error} fullWidth>
            <FormLabel htmlFor="username">Username</FormLabel>
            <TextField
                id="username"
                name="username"
                value={username}
                onChange={handleChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                onCopy={blockClipboardEvents}
                onPaste={blockClipboardEvents}
                onCut={blockClipboardEvents}
                required
                variant="outlined"
                autoComplete="username"
                inputProps={{
                    maxLength: 64,
                    pattern: '[a-zA-Z0-9._]*',
                    inputMode: 'text',
                }}
                helperText={
                    touched && focused && !error
                        ? (
                            <Typography variant="caption" color="text.secondary">
                                Only letters, numbers, dots (.), and underscores (_). Max 64 characters.
                            </Typography>
                        )
                        : touched && error
                            ? error
                            : ' '
                }
            />
        </FormControl>
    );
}
