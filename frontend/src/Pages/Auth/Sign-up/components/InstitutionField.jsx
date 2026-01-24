// File: components/fields/InstitutionField.jsx
import React from 'react';
import { TextField, Typography, Box } from '@mui/material';

export default function InstitutionField({ form, setForm, errors, touched, setTouched, inputStyles }) {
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
                Institution/Company
            </Typography>
            <TextField
                id="university"
                value={form.university || ''}
                onChange={e => setForm(prev => ({ ...prev, university: e.target.value }))}
                onBlur={() => setTouched(prev => ({ ...prev, university: true }))}
                error={touched.university && !!errors.university}
                helperText={touched.university ? errors.university : ''}
                fullWidth
                variant="outlined"
                size="small"
                sx={inputStyles}
            />
        </Box>
    );
}
