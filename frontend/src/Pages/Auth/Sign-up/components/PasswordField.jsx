// File: components/fields/PasswordField.jsx
import React, { useState, useRef } from 'react';
import {
    OutlinedInput,
    InputAdornment,
    IconButton,
    Typography,
    Box,
    Button
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import zxcvbn from 'zxcvbn';
import { passwordRules, generatePassword } from '../passwordUtils';

export default function PasswordField({ form, setForm, errors, setErrors, touched, setTouched, inputStyles }) {
    const [showPassword, setShowPassword] = useState(false);
    const passwordInputRef = useRef(null);

    const handlePasswordChange = (e) => {
        const password = e.target.value;
        setForm(prev => ({ ...prev, password }));

        const allRulesPassed = passwordRules.every(rule => rule.test(password));
        if (!allRulesPassed && password.length > 0) {
            setErrors(prev => ({ ...prev, password: 'Min 6 chars with uppercase, lowercase, and number.' }));
        } else {
            setErrors(prev => ({ ...prev, password: undefined }));
        }
    };

    const handleGeneratePassword = () => {
        const newPassword = generatePassword();
        setForm(prev => ({ ...prev, password: newPassword }));
        setErrors(prev => ({ ...prev, password: undefined }));
    };

    const hasError = touched.password && !!errors.password;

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
                    Password
                </Typography>
                <Button
                    variant="text"
                    size="small"
                    disableRipple
                    tabIndex={-1}
                    onClick={handleGeneratePassword}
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
                    Generate password
                </Button>
            </Box>

            <OutlinedInput
                inputRef={passwordInputRef}
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handlePasswordChange}
                onBlur={() => setTouched(prev => ({ ...prev, password: true }))}
                error={hasError}
                fullWidth
                size="small"
                sx={{
                    backgroundColor: "rgba(30, 50, 75, 0.6)",
                    borderRadius: "12px",
                    "& .MuiOutlinedInput-notchedOutline": {
                        border: "none",
                    },
                    "&:hover .MuiOutlinedInput-notchedOutline": {
                        border: "none",
                    },
                    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                        border: "1px solid rgba(100, 150, 255, 0.5)",
                    },
                    "& .MuiInputBase-input": {
                        color: "rgba(255, 255, 255, 0.9)",
                    },
                }}
                endAdornment={
                    <InputAdornment position="end">
                        <IconButton
                            onClick={() => setShowPassword(v => !v)}
                            edge="end"
                            sx={{ color: 'rgba(255,255,255,0.6)' }}
                        >
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                    </InputAdornment>
                }
            />

            {hasError && (
                <Typography variant="caption" sx={{ color: '#f44336', mt: 0.5, display: 'block' }}>
                    {errors.password}
                </Typography>
            )}
        </Box>
    );
}