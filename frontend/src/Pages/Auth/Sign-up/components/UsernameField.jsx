// File: components/fields/UsernameField.jsx
import React, { useState, useEffect } from 'react';
import { FormControl, FormLabel, TextField, Typography, Box, Button } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { AnimatePresence, motion } from 'framer-motion';
import { generateUsername } from '../passwordUtils';

export default function UsernameField({ form, setForm, errors, touched, setTouched }) {
    const [usernameFocused, setUsernameFocused] = useState(false);
    const [showUsernameHelper, setShowUsernameHelper] = useState(false);

    useEffect(() => {
        if (showUsernameHelper) {
            const timer = setTimeout(() => setShowUsernameHelper(false), 5000);
            return () => clearTimeout(timer);
        }
    }, [showUsernameHelper]);

    const isValid = form.username.length >= 3 && /^[a-zA-Z0-9_]+$/.test(form.username);

    return (
        <FormControl error={touched.username && !!errors.username} fullWidth>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <FormLabel htmlFor="username">Username</FormLabel>
                <Button
                    variant="text"
                    size="small"
                    disableRipple
                    tabIndex={-1}
                    onClick={() => {
                        const newUsername = generateUsername();
                        setForm(prev => ({ ...prev, username: newUsername }));
                    }}
                    sx={{
                        fontSize: '0.75rem',
                        textTransform: 'none',
                        px: 0,
                        minWidth: 0,
                        color: 'text.secondary',
                        backgroundColor: 'transparent',
                        '&:hover': {
                            backgroundColor: 'transparent',
                            color: 'text.secondary',
                        }
                    }}
                >
                    Generate username
                </Button>
            </Box>

            <TextField
                id="username"
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
                onFocus={() => setUsernameFocused(true)}
                onBlur={() => {
                    setUsernameFocused(false);
                    setTouched(prev => ({ ...prev, username: true }));
                }}
                fullWidth
                required
                variant="outlined"
            />

            <AnimatePresence>
                {(usernameFocused || showUsernameHelper) && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        style={{ marginTop: '4px' }}
                    >
                        {isValid ? (
                            <Typography variant="caption" color="success.main" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <CheckCircleIcon sx={{ fontSize: 16, color: '#4caf50' }} />
                                Username is valid!
                            </Typography>
                        ) : (
                            <Typography variant="caption" color="error">
                                Must be at least 3 characters. Only letters, numbers, and underscores are allowed.
                            </Typography>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </FormControl>
    );
}
