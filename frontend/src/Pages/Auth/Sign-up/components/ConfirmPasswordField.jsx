// File: components/fields/ConfirmPasswordField.jsx
import React, { useState } from 'react';
import { OutlinedInput, InputAdornment, IconButton, Typography, Box } from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

export default function ConfirmPasswordField({ form, setForm, errors, touched, setTouched, inputStyles }) {
    const [showConfirm, setShowConfirm] = useState(false);
    const shouldValidate =
        form.confirm_password.length > 0 &&
        form.confirm_password.length === form.password.length;

    const showSuccess =
        shouldValidate &&
        form.password === form.confirm_password;

    const showError =
        shouldValidate &&
        touched.confirm_password &&
        form.confirm_password !== form.password;

    return (
        <Box>
            <Typography
                variant="body2"
                sx={{
                    color: 'rgba(255,255,255,0.7)',
                    mb: 1,
                    fontSize: '0.85rem',
                }}
            >
                Confirm Password
            </Typography>
            <OutlinedInput
                id="confirm_password"
                type={showConfirm ? 'text' : 'password'}
                value={form.confirm_password}
                onChange={e => setForm(prev => ({ ...prev, confirm_password: e.target.value }))}
                onBlur={() => setTouched(prev => ({ ...prev, confirm_password: true }))}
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
                            onClick={() => setShowConfirm(prev => !prev)}
                            edge="end"
                            sx={{ color: 'rgba(255,255,255,0.6)' }}
                        >
                            {showConfirm ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                    </InputAdornment>
                }
            />
            {shouldValidate && touched.confirm_password && (
                <Typography
                    variant="caption"
                    sx={{ mt: 0.5, display: 'block', color: showSuccess ? '#4caf50' : '#f44336' }}
                >
                    {showSuccess ? 'Passwords match' : 'Passwords do not match'}
                </Typography>
            )}
        </Box>
    );
}