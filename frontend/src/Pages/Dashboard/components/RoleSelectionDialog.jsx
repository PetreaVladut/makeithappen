import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    Radio,
    RadioGroup,
    FormControlLabel,
    FormControl,
    FormLabel,
    Stack,
    Alert,
} from '@mui/material';
import { School as SchoolIcon, RocketLaunch as RocketLaunchIcon, Warning as WarningIcon } from '@mui/icons-material';
import { authFetch } from '../../Auth/Utilities/authFetch';

export default function RoleSelectionDialog({ open, userData, onRoleSelected, onClose }) {
    const [selectedRole, setSelectedRole] = useState('');
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Reset when dialog opens
    useEffect(() => {
        if (open) {
            setSelectedRole('');
            setShowConfirmDialog(false);
            setError('');
        }
    }, [open]);

    const handleRoleSelect = () => {
        if (!selectedRole) {
            setError('Please select a role');
            return;
        }
        setShowConfirmDialog(true);
    };

    const handleConfirm = async () => {
        setLoading(true);
        setError('');

        try {
            const res = await authFetch('/auth/set-role/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role: selectedRole }),
            });

            if (res.ok) {
                const updatedUser = await res.json();
                onRoleSelected(updatedUser);
                setShowConfirmDialog(false);
            } else {
                const data = await res.json();
                setError(data.detail || 'Failed to set role');
                setShowConfirmDialog(false);
            }
        } catch (err) {
            setError('An error occurred. Please try again.');
            setShowConfirmDialog(false);
        } finally {
            setLoading(false);
        }
    };

    const handleCancelConfirm = () => {
        setShowConfirmDialog(false);
    };

    const glassStyle = {
        background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
        borderRadius: '16px',
        color: '#fff',
    };

    return (
        <>
            {/* Main Role Selection Dialog */}
            <Dialog
                open={open && !showConfirmDialog}
                onClose={() => {}} // Prevent closing
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        ...glassStyle,
                        p: 3,
                    }
                }}
                disableEscapeKeyDown
            >
                <DialogTitle sx={{ color: '#90caf9', fontWeight: 'bold', textAlign: 'center', pb: 2 }}>
                    <WarningIcon sx={{ fontSize: 32, color: '#ff9800', mb: 1, display: 'block', mx: 'auto' }} />
                    <Typography variant="h5" component="div">
                        Select Your Role
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    <Alert severity="info" sx={{ mb: 3, bgcolor: 'rgba(33, 150, 243, 0.1)', color: '#90caf9' }}>
                        <Typography variant="body2">
                            Please select your role in the platform. You can change this later by contacting our support team via email.
                        </Typography>
                    </Alert>

                    {error && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {error}
                        </Alert>
                    )}

                    <FormControl component="fieldset" fullWidth>
                        <FormLabel component="legend" sx={{ color: '#90caf9', mb: 2, fontWeight: 'bold' }}>
                            Choose your role:
                        </FormLabel>
                        <RadioGroup
                            value={selectedRole}
                            onChange={(e) => {
                                setSelectedRole(e.target.value);
                                setError('');
                            }}
                        >
                            <FormControlLabel
                                value="student"
                                control={<Radio sx={{ color: '#2196f3', '&.Mui-checked': { color: '#2196f3' } }} />}
                                label={
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <SchoolIcon sx={{ color: '#2196f3' }} />
                                        <Box>
                                            <Typography variant="body1" sx={{ fontWeight: 'bold', color: '#fff' }}>
                                                Student
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                                                Browse and apply to project ideas
                                            </Typography>
                                        </Box>
                                    </Box>
                                }
                                sx={{
                                    mb: 2,
                                    p: 2,
                                    borderRadius: 2,
                                    border: selectedRole === 'student' ? '2px solid #2196f3' : '1px solid rgba(255,255,255,0.1)',
                                    bgcolor: selectedRole === 'student' ? 'rgba(33, 150, 243, 0.1)' : 'transparent',
                                    '&:hover': {
                                        bgcolor: 'rgba(255,255,255,0.05)',
                                    },
                                }}
                            />
                            <FormControlLabel
                                value="initiator"
                                control={<Radio sx={{ color: '#ff5722', '&.Mui-checked': { color: '#ff5722' } }} />}
                                label={
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <RocketLaunchIcon sx={{ color: '#ff5722' }} />
                                        <Box>
                                            <Typography variant="body1" sx={{ fontWeight: 'bold', color: '#fff' }}>
                                                Initiator
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                                                Create and manage project ideas
                                            </Typography>
                                        </Box>
                                    </Box>
                                }
                                sx={{
                                    p: 2,
                                    borderRadius: 2,
                                    border: selectedRole === 'initiator' ? '2px solid #ff5722' : '1px solid rgba(255,255,255,0.1)',
                                    bgcolor: selectedRole === 'initiator' ? 'rgba(255, 87, 34, 0.1)' : 'transparent',
                                    '&:hover': {
                                        bgcolor: 'rgba(255,255,255,0.05)',
                                    },
                                }}
                            />
                        </RadioGroup>
                    </FormControl>

                    <Alert severity="warning" sx={{ mt: 3, bgcolor: 'rgba(255, 152, 0, 0.1)', color: '#ffb74d' }}>
                        <Typography variant="body2">
                            <strong>Note:</strong> You can change your role later by contacting our support team via email.
                        </Typography>
                    </Alert>
                </DialogContent>
                <DialogActions sx={{ p: 2, justifyContent: 'center' }}>
                    <Button
                        onClick={handleRoleSelect}
                        variant="contained"
                        disabled={!selectedRole || loading}
                        sx={{
                            minWidth: 150,
                            bgcolor: '#2196f3',
                            '&:hover': { bgcolor: '#1976d2' },
                        }}
                    >
                        Continue
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Confirmation Dialog */}
            <Dialog
                open={showConfirmDialog}
                onClose={handleCancelConfirm}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: {
                        ...glassStyle,
                        p: 3,
                    }
                }}
            >
                <DialogTitle sx={{ color: '#90caf9', fontWeight: 'bold', textAlign: 'center' }}>
                    <WarningIcon sx={{ fontSize: 32, color: '#ff9800', mb: 1, display: 'block', mx: 'auto' }} />
                    Confirm Your Choice
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body1" sx={{ color: '#fff', textAlign: 'center', mb: 2 }}>
                        Are you sure you want to choose the role of <strong>{selectedRole === 'student' ? 'Student' : 'Initiator'}</strong>?
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>
                        You can change this later by contacting our support team.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2, justifyContent: 'center', gap: 1 }}>
                    <Button
                        onClick={handleCancelConfirm}
                        variant="outlined"
                        sx={{
                            color: '#fff',
                            borderColor: 'rgba(255,255,255,0.3)',
                            '&:hover': { borderColor: '#fff' },
                        }}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleConfirm}
                        variant="contained"
                        disabled={loading}
                        sx={{
                            bgcolor: '#4caf50',
                            '&:hover': { bgcolor: '#45a049' },
                        }}
                    >
                        {loading ? 'Setting...' : 'Confirm'}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
