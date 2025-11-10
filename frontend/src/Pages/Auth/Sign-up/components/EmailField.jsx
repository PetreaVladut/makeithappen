// File: components/fields/EmailField.jsx
import React from 'react';
import { FormControl, FormLabel, TextField } from '@mui/material';
import { validateEmail } from '../passwordUtils';

export default function EmailField({ form, setForm, errors, setErrors, touched, setTouched }) {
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
        <FormControl error={touched.email && !!errors.email} fullWidth>
            <FormLabel htmlFor="email">Email</FormLabel>
            <TextField
                id="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                onBlur={() => setTouched(prev => ({ ...prev, email: true }))}
                helperText={touched.email && errors.email ? errors.email : ' '}
                required
                fullWidth
                variant="outlined"
            />
        </FormControl>
    );
}
