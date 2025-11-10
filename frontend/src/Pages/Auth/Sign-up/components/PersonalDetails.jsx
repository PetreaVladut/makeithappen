// File: components/fields/PersonalDetails.jsx
import React from 'react';
import { FormControl, FormLabel, TextField } from '@mui/material';

const fields = [
    { name: 'first_name', label: 'First Name' },
    { name: 'last_name', label: 'Last Name' }
];

export default function PersonalDetails({ form, setForm, errors, touched, setTouched }) {
    return (
        <>
            {fields.map(({ name, label }) => (
                <FormControl key={name} error={touched[name] && !!errors[name]} fullWidth>
                    <FormLabel htmlFor={name}>{label}</FormLabel>
                    <TextField
                        id={name}
                        value={form[name]}
                        onChange={e => setForm(prev => ({ ...prev, [name]: e.target.value }))}
                        onBlur={() => setTouched(prev => ({ ...prev, [name]: true }))}
                        helperText={touched[name] ? errors[name] : ''}
                        fullWidth
                        required
                        variant="outlined"
                    />
                </FormControl>
            ))}
        </>
    );
}
