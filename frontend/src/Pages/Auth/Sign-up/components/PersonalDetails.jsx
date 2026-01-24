// File: components/fields/PersonalDetails.jsx
import React from 'react';
import { FormControl, TextField, Typography, Box } from '@mui/material';

const fields = [
    { name: 'first_name', label: 'First Name' },
    { name: 'last_name', label: 'Last Name' }
];

export default function PersonalDetails({ form, setForm, errors, touched, setTouched, inputStyles }) {
    return (
        <>
            {fields.map(({ name, label }) => (
                <Box key={name}>
                    <Typography
                        variant="body2"
                        sx={{
                            color: 'rgba(255,255,255,0.7)',
                            mb: 1,
                            fontSize: '0.85rem',
                        }}
                    >
                        {label}
                    </Typography>
                    <TextField
                        id={name}
                        value={form[name]}
                        onChange={e => setForm(prev => ({ ...prev, [name]: e.target.value }))}
                        onBlur={() => setTouched(prev => ({ ...prev, [name]: true }))}
                        error={touched[name] && !!errors[name]}
                        helperText={touched[name] ? errors[name] : ''}
                        fullWidth
                        variant="outlined"
                        size="small"
                        sx={inputStyles}
                    />
                </Box>
            ))}
        </>
    );
}
