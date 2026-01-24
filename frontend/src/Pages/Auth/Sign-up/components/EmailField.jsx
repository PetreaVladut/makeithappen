// File: components/fields/EmailField.jsx
import React from 'react';
import { TextField, Typography, Box } from '@mui/material';
import { validateEmail } from '../passwordUtils';

export default function EmailField({ form, setForm, errors, setErrors, touched, setTouched, inputStyles }) {
    const handleChange = (e) => {
        const val = e.target.value;
        setForm(prev => ({ ...prev, email: val }));
        const err = validateEmail(val);
        setErrors(prev => ({ ...prev, email: err || undefined }));
        if (!touched.email) {
            setTouched(prev => ({ ...prev, email: true }));
        }
    };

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
                Email
            </Typography>
            <TextField
                id="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                onBlur={() => setTouched(prev => ({ ...prev, email: true }))}
                error={touched.email && !!errors.email}
                helperText={touched.email && errors.email ? errors.email : ''}
                fullWidth
                variant="outlined"
                size="small"
                sx={inputStyles}
            />
        </Box>
    );
}
