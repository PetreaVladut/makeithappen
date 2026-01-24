// File: components/fields/PositionField.jsx
import React from 'react';
import { TextField, Typography, Box } from '@mui/material';

export default function PositionField({ form, setForm, errors, touched, setTouched, inputStyles }) {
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
                Position
            </Typography>
            <TextField
                id="position"
                value={form.position || ''}
                onChange={e => setForm(prev => ({ ...prev, position: e.target.value }))}
                onBlur={() => setTouched(prev => ({ ...prev, position: true }))}
                error={touched.position && !!errors.position}
                helperText={touched.position ? errors.position : ''}
                fullWidth
                variant="outlined"
                size="small"
                sx={inputStyles}
            />
        </Box>
    );
}
