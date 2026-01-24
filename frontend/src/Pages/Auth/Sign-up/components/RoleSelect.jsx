// File: components/fields/RoleSelect.jsx
import React from 'react';
import {
    FormControl,
    Select,
    MenuItem,
    FormHelperText,
    Box,
    Typography,
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';

const roles = [
    {
        value: 'student',
        label: 'Student',
        icon: <SchoolIcon sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#2196f3' }} />,
    },
    {
        value: 'initiator',
        label: 'Initiator',
        icon: <RocketLaunchIcon sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#ff5722' }} />,
    },
];

export default function RoleSelect({ form, setForm, errors, touched, setTouched, inputStyles, menuProps }) {
    const hasError = touched.role && !!errors.role;
    const selectedRole = roles.find(r => r.value === form.role);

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
                Role
            </Typography>
            <FormControl fullWidth error={hasError}>
                <Select
                    id="role"
                    value={form.role}
                    onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value }))}
                    onBlur={() => setTouched(prev => ({ ...prev, role: true }))}
                    displayEmpty
                    size="small"
                    IconComponent={KeyboardArrowDownIcon}
                    MenuProps={menuProps}
                    sx={{
                        backgroundColor: "rgba(30, 50, 75, 0.6)",
                        borderRadius: "12px",
                        "& .MuiOutlinedInput-notchedOutline": {
                            border: "none",
                        },
                        "&:hover .MuiOutlinedInput-notchedOutline": {
                            border: "none",
                        },
                        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                            border: "1px solid rgba(100, 150, 255, 0.5)",
                        },
                        "& .MuiSelect-icon": {
                            color: "rgba(255,255,255,0.6)",
                        },
                    }}
                    renderValue={(selected) =>
                        selectedRole ? (
                            <Box sx={{ display: 'flex', alignItems: 'center', color: 'rgba(255,255,255,0.9)' }}>
                                {selectedRole.icon}
                                {selectedRole.label}
                            </Box>
                        ) : (
                            <Box sx={{ color: 'rgba(255,255,255,0.4)' }}>Select your role</Box>
                        )
                    }
                >
                    <MenuItem value="" disabled>
                        <em style={{ color: 'rgba(255,255,255,0.4)' }}>Select your role</em>
                    </MenuItem>
                    {roles.map((role) => (
                        <MenuItem key={role.value} value={role.value}>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                {role.icon}
                                {role.label}
                            </Box>
                        </MenuItem>
                    ))}
                </Select>
                {hasError && <FormHelperText sx={{ color: '#f44336', mt: 0.5 }}>{errors.role}</FormHelperText>}
            </FormControl>
        </Box>
    );
}
