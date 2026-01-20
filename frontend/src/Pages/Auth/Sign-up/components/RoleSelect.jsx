// File: components/fields/RoleSelect.jsx
import React from 'react';
import {
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    FormHelperText,
    Box,
    Typography,
    Paper
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import { motion, AnimatePresence } from 'framer-motion';

const roles = [
    { 
        value: 'student', 
        label: 'Student',
        icon: <SchoolIcon sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#2196f3' }} />,
        description: 'As a Student, you can join teams, apply to projects, and collaborate on innovative ideas. You\'ll have access to view and participate in various initiatives posted by Initiators.',
        features: [
            'Join teams and collaborate on projects',
            'Apply to innovative ideas',
            'Build your portfolio',
            'Connect with other students and initiators'
        ]
    },
    { 
        value: 'initiator', 
        label: 'Initiator',
        icon: <RocketLaunchIcon sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#ff5722' }} />,
        description: 'As an Initiator, you can post your innovative ideas, form teams, and manage projects. You\'ll be able to review applications and build teams to bring your ideas to life.',
        features: [
            'Post and manage your innovative ideas',
            'Form and lead teams',
            'Review and accept applications',
            'Collaborate with students to realize your vision'
        ]
    },
];

export default function RoleSelect({ form, setForm, errors, touched, setTouched }) {
    const hasError = touched.role && !!errors.role;

    const selectedRole = roles.find(r => r.value === form.role);

    return (
        <Box>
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
                        selectedRole ? (
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                {selectedRole.icon}
                                {selectedRole.label}
                            </Box>
                        ) : (
                            <Box sx={{ color: 'text.disabled' }}>Select your role</Box>
                        )
                    }
                >
                    <MenuItem value="" disabled>
                        <em>Select your role</em>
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
                {hasError && <FormHelperText>{errors.role}</FormHelperText>}
            </FormControl>
            
            <AnimatePresence>
                {selectedRole && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <Paper
                            elevation={2}
                            sx={{
                                mt: 2,
                                p: 2,
                                bgcolor: 'background.paper',
                                border: '1px solid',
                                borderColor: 'divider',
                                borderRadius: 2,
                            }}
                        >
                            <Typography variant="h6" sx={{ mb: 1, fontWeight: 600, display: 'flex', alignItems: 'center' }}>
                                {selectedRole.icon}
                                {selectedRole.label}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                {selectedRole.description}
                            </Typography>
                            <Box>
                                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                                    What you can do:
                                </Typography>
                                <Box component="ul" sx={{ m: 0, pl: 2 }}>
                                    {selectedRole.features.map((feature, index) => (
                                        <Typography
                                            key={index}
                                            component="li"
                                            variant="body2"
                                            color="text.secondary"
                                            sx={{ mb: 0.5 }}
                                        >
                                            {feature}
                                        </Typography>
                                    ))}
                                </Box>
                            </Box>
                        </Paper>
                    </motion.div>
                )}
            </AnimatePresence>
        </Box>
    );
}
