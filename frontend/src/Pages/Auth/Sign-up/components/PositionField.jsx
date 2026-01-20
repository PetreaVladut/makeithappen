// File: components/fields/PositionField.jsx
import React from 'react';
import { FormControl, FormLabel, TextField } from '@mui/material';

export default function PositionField({ form, setForm, errors, touched, setTouched }) {
    return (
        <FormControl error={touched.position && !!errors.position} fullWidth>
            <FormLabel htmlFor="position">Position</FormLabel>
            <TextField
                id="position"
                value={form.position || ''}
                onChange={e => setForm(prev => ({ ...prev, position: e.target.value }))}
                onBlur={() => setTouched(prev => ({ ...prev, position: true }))}
                helperText={touched.position ? errors.position : ''}
                fullWidth
                required
                variant="outlined"
                placeholder="e.g., Software Engineer, Student, Manager, etc."
            />
        </FormControl>
    );
}
