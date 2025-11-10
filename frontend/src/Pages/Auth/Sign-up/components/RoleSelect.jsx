// File: components/fields/RoleSelect.jsx
import React from 'react';
import {
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    FormHelperText,
    Box
} from '@mui/material';

const roles = [
    { value: 'student', label: '🎓 Student' },
    { value: 'initiator', label: '🚀 Initiator' },
];

export default function RoleSelect({ form, setForm, errors, touched, setTouched }) {
    const hasError = touched.role && !!errors.role;

    const selectedRole = roles.find(r => r.value === form.role);

    return (
        <FormControl fullWidth error={hasError} variant="outlined">
            <InputLabel id="role-label" required={false}></InputLabel>
            <Select
                labelId="role-label"
                id="role"
                value={form.role}
                label="Role"
                variant="outlined"
                onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value }))}
                onBlur={() => setTouched(prev => ({ ...prev, role: true }))}
                displayEmpty
                renderValue={(selected) =>
                    selectedRole ? selectedRole.label : (
                        <Box sx={{ color: 'text.disabled' }}>Select your role</Box>
                    )
                }
            >
                <MenuItem value="" disabled>
                    <em>Select your role</em>
                </MenuItem>
                {roles.map((role) => (
                    <MenuItem key={role.value} value={role.value}>
                        {role.label}
                    </MenuItem>
                ))}
            </Select>
            {hasError && <FormHelperText>{errors.role}</FormHelperText>}
        </FormControl>
    );
}
