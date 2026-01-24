// File: components/fields/UsernameField.jsx
import React, { useState, useEffect } from 'react';
import { TextField, Typography, Box, Button } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { AnimatePresence, motion } from 'framer-motion';
import { generateUsername } from '../passwordUtils';

export default function UsernameField({ form, setForm, errors, touched, setTouched, inputStyles }) {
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
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography
                    variant="body2"
                    sx={{
                        color: 'rgba(255,255,255,0.7)',
                        fontSize: '0.85rem',
                    }}
                >
                    Username
                </Typography>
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
                        p: 0,
                        minWidth: 0,
                        color: 'rgba(255,255,255,0.5)',
                        backgroundColor: 'transparent',
                        '&:hover': {
                            backgroundColor: 'transparent',
                            color: 'rgba(100, 150, 255, 0.8)',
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
                variant="outlined"
                size="small"
                sx={inputStyles}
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
                            <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#4caf50' }}>
                                <CheckCircleIcon sx={{ fontSize: 14, color: '#4caf50' }} />
                                Username is valid!
                            </Typography>
                        ) : (
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                                At least 3 characters. Letters, numbers, underscores only.
                            </Typography>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </Box>
    );
}
