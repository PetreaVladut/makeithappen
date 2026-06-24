import React, { useEffect, useState } from 'react';
import {
    Box,
    Paper,
    Stack,
    Typography,
    CircularProgress,
    Button,
    Fade,
    Divider,
    Chip,
} from '@mui/material';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import CustomDatePicker from './CustomDatePicker.jsx';
import { useNotifications } from './NotificationContext.jsx';

const panelGradient = 'linear-gradient(160deg, rgba(28, 40, 58, 0.98) 0%, rgba(22, 32, 48, 0.98) 100%)';
const panelBorder = '1px solid rgba(255,255,255,0.08)';
const panelShadow = '0 24px 64px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.06)';
const textPrimary = '#fff';
const textSecondary = 'rgba(255,255,255,0.68)';

export default function ActionCenterSidePanel({ calendarMilestones = [] }) {
    const { notifications, loading, markAsRead, markAllAsRead } = useNotifications();
    const [localNotifications, setLocalNotifications] = useState([]);

    useEffect(() => {
        setLocalNotifications(notifications);
    }, [notifications]);

    const handleFadeOutAndMarkAsRead = (id) => {
        setLocalNotifications((prev) => prev.map((item) => (
            item.id === id ? { ...item, fadingOut: true } : item
        )));

        setTimeout(async () => {
            await markAsRead(id);
        }, 300);
    };

    const handleFadeOutAll = () => {
        setLocalNotifications((prev) => prev.map((item) => ({ ...item, fadingOut: true })));

        setTimeout(async () => {
            await markAllAsRead();
        }, 300);
    };

    return (
        <Box
            sx={{
                width: '100%',
                maxWidth: { xs: '100%', lg: 360 },
                position: { lg: 'sticky' },
                top: { lg: 84 },
                alignSelf: 'flex-start',
            }}
        >
            <Paper
                elevation={0}
                sx={{
                    p: 2,
                    borderRadius: 3,
                    background: panelGradient,
                    boxShadow: panelShadow,
                    border: panelBorder,
                }}
            >
                <Stack spacing={2}>
                    <Box>
                        <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1 }}>
                            <EventNoteOutlinedIcon sx={{ color: '#90caf9' }} />
                            <Typography variant="subtitle1" fontWeight={700} sx={{ color: textPrimary }}>
                                Calendar
                            </Typography>
                        </Stack>
                        <CustomDatePicker milestones={calendarMilestones} inline />
                    </Box>

                    <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />

                    <Box>
                        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                            <Stack direction="row" alignItems="center" gap={1}>
                                <NotificationsRoundedIcon sx={{ color: '#90caf9' }} />
                                <Typography variant="subtitle1" fontWeight={700} sx={{ color: textPrimary }}>
                                    Notifications
                                </Typography>
                                <Chip
                                    size="small"
                                    label={notifications.length}
                                    sx={{ bgcolor: 'rgba(33,150,243,0.24)', color: '#bbdefb', fontWeight: 700 }}
                                />
                            </Stack>
                            {notifications.length > 0 && (
                                <Button
                                    size="small"
                                    startIcon={<DoneAllIcon fontSize="small" />}
                                    onClick={handleFadeOutAll}
                                    sx={{ textTransform: 'none', color: '#90caf9' }}
                                >
                                    Mark all
                                </Button>
                            )}
                        </Stack>

                        <Box
                            sx={{
                                maxHeight: { xs: 280, lg: 420 },
                                overflowY: 'auto',
                                pr: 0.5,
                            }}
                        >
                            {loading ? (
                                <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                                    <CircularProgress size={24} sx={{ color: '#90caf9' }} />
                                </Box>
                            ) : localNotifications.length === 0 ? (
                                <Typography variant="body2" sx={{ color: textSecondary, py: 2 }}>
                                    No unread notifications.
                                </Typography>
                            ) : (
                                <Stack spacing={1}>
                                    {localNotifications.map((item) => (
                                        <Fade in={!item.fadingOut} timeout={300} key={item.id} unmountOnExit>
                                            <Box
                                                role="button"
                                                onClick={() => handleFadeOutAndMarkAsRead(item.id)}
                                                sx={{
                                                    p: 1.2,
                                                    borderRadius: 2,
                                                    cursor: 'pointer',
                                                    bgcolor: 'rgba(33,150,243,0.15)',
                                                    border: '1px solid rgba(255,255,255,0.1)',
                                                    transition: 'all 0.25s ease',
                                                    '&:hover': {
                                                        bgcolor: 'rgba(33,150,243,0.24)',
                                                        transform: 'translateY(-1px)',
                                                    },
                                                }}
                                            >
                                                <Typography variant="body2" sx={{ color: textPrimary, fontWeight: 500 }}>
                                                    {item.message}
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.52)' }}>
                                                    {new Date(item.created_at).toLocaleString()}
                                                </Typography>
                                            </Box>
                                        </Fade>
                                    ))}
                                </Stack>
                            )}
                        </Box>
                    </Box>
                </Stack>
            </Paper>
        </Box>
    );
}
