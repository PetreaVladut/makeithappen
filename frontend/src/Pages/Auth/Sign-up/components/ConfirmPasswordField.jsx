// File: components/fields/ConfirmPasswordField.jsx
import React, { useState, useEffect } from 'react';
import { FormControl, FormLabel, OutlinedInput, InputAdornment, IconButton, Typography } from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

export default function ConfirmPasswordField({ form, setForm, errors, touched, setTouched }) {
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
        <FormControl error={showError} fullWidth>
            <FormLabel htmlFor="confirm_password">Confirm Password</FormLabel>
            <OutlinedInput
                id="confirm_password"
                type={showConfirm ? 'text' : 'password'}
                value={form.confirm_password}
                onChange={e => setForm(prev => ({ ...prev, confirm_password: e.target.value }))}
                onBlur={() => setTouched(prev => ({ ...prev, confirm_password: true }))}
                endAdornment={
                    <InputAdornment position="end">
                        <IconButton onClick={() => setShowConfirm(prev => !prev)} edge="end">
                            {showConfirm ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                    </InputAdornment>
                }
            />
            {shouldValidate && touched.confirm_password && (
                <Typography
                    variant="caption"
                    sx={{ mt: 0.5, color: showSuccess ? 'success.main' : 'error.main' }}
                >
                    {showSuccess ? 'Passwords match' : 'Passwords do not match'}
                </Typography>
            )}
        </FormControl>
    );
}