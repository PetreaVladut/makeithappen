// File: components/fields/InstitutionField.jsx
import React from 'react';
import { FormControl, FormLabel, TextField } from '@mui/material';

export default function InstitutionField({ form, setForm, errors, touched, setTouched }) {
    return (
        <FormControl error={touched.university && !!errors.university} fullWidth>
            <FormLabel htmlFor="university">Institution/Company</FormLabel>
            <TextField
                id="university"
                value={form.university || ''}
                onChange={e => setForm(prev => ({ ...prev, university: e.target.value }))}
                onBlur={() => setTouched(prev => ({ ...prev, university: true }))}
                helperText={touched.university ? errors.university : ''}
                fullWidth
                required
                variant="outlined"
                placeholder="Enter your institution or company name"
            />
        </FormControl>
    );
}
