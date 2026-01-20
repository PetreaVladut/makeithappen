import React, { useState, useEffect, useRef } from 'react';
import {
    Box,
    Typography,
    Paper,
    TextField,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    CircularProgress,
    Chip,
    IconButton,
    Button,
    Stack,
} from '@mui/material';
import { Refresh, Clear, FilterList } from '@mui/icons-material';
import { authFetch } from '../../../Auth/Utilities/authFetch';

const ACTION_COLORS = {
    'register': '#673ab7',
    'profile_update': '#2196f3',
    'profile_cv_upload': '#4caf50',
    'post_created': '#ff9800',
    'post_updated': '#ff5722',
    'post_deleted': '#f44336',
    'application_submitted': '#9c27b0',
    'application_withdrawn': '#607d8b',
    'application_accepted': '#4caf50',
    'application_rejected': '#f44336',
    'team_created': '#00bcd4',
    'team_joined': '#009688',
    'team_left': '#795548',
    'login': '#2196f3',
    'google_login': '#4285f4',
    'microsoft_login': '#00a1f1',
    'uvt_login': '#1976d2',
    'logout': '#757575',
    'other': '#9e9e9e',
};

const ACTION_LABELS = {
    'register': 'User Registration',
    'profile_update': 'Profile Update',
    'profile_cv_upload': 'CV Upload',
    'post_created': 'Post Created',
    'post_updated': 'Post Updated',
    'post_deleted': 'Post Deleted',
    'application_submitted': 'Application Submitted',
    'application_withdrawn': 'Application Withdrawn',
    'application_accepted': 'Application Accepted',
    'application_rejected': 'Application Rejected',
    'team_created': 'Team Created',
    'team_joined': 'Team Joined',
    'team_left': 'Team Left',
    'login': 'Login',
    'google_login': 'Google Login',
    'microsoft_login': 'Microsoft Login',
    'uvt_login': 'e-UVT Login',
    'logout': 'Logout',
    'other': 'Other',
};

const STATUS_COLORS = {
    200: '#4caf50',
    201: '#4caf50',
    204: '#4caf50',
    400: '#ff9800',
    401: '#f44336',
    403: '#f44336',
    404: '#f44336',
    500: '#f44336',
};

export default function LogsView() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [days, setDays] = useState(30);
    const [autoRefresh, setAutoRefresh] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const logsEndRef = useRef(null);
    const autoRefreshIntervalRef = useRef(null);

    const scrollToBottom = () => {
        logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const fetchLogs = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                limit: '200',
                offset: '0',
                days: days.toString(),
            });
            if (filter !== 'all') {
                params.append('action', filter);
            }
            const res = await authFetch(`/auth/activity-logs/?${params}`, { method: 'GET' });
            if (res.ok) {
                const data = await res.json();
                // Logs come from backend ordered oldest first, so newest are at the end
                // This way they're visible immediately without scrolling
                setLogs(data.results || []);
            }
        } catch (error) {
            console.error('Error fetching logs:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatTimestamp = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleString('en-US', {
            month: '2-digit',
            day: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
    };

    // Calculate filtered logs (must be defined before useEffect that uses it)
    const filteredLogs = logs.filter(log => {
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        return (
            log.description?.toLowerCase().includes(query) ||
            log.user?.username?.toLowerCase().includes(query) ||
            log.path?.toLowerCase().includes(query) ||
            log.method?.toLowerCase().includes(query)
        );
    });

    useEffect(() => {
        fetchLogs();
    }, [filter, days]);

    useEffect(() => {
        if (autoRefresh) {
            autoRefreshIntervalRef.current = setInterval(() => {
                fetchLogs();
            }, 5000); // Refresh every 5 seconds
        } else {
            if (autoRefreshIntervalRef.current) {
                clearInterval(autoRefreshIntervalRef.current);
            }
        }
        return () => {
            if (autoRefreshIntervalRef.current) {
                clearInterval(autoRefreshIntervalRef.current);
            }
        };
    }, [autoRefresh, filter, days]);

    useEffect(() => {
        // Scroll to bottom when logs are loaded or updated (newest logs are at bottom)
        if (filteredLogs.length > 0) {
            setTimeout(() => {
                scrollToBottom();
            }, 100);
        }
    }, [filteredLogs]);

    return (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Header with filters */}
            <Paper sx={{ p: 2, mb: 2 }}>
                <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
                    <FormControl sx={{ minWidth: 150 }}>
                        <InputLabel>Action Filter</InputLabel>
                        <Select
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            label="Action Filter"
                        >
                            <MenuItem value="all">All Actions</MenuItem>
                            {Object.entries(ACTION_LABELS).map(([key, label]) => (
                                <MenuItem key={key} value={key}>{label}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    <FormControl sx={{ minWidth: 120 }}>
                        <InputLabel>Days</InputLabel>
                        <Select
                            value={days}
                            onChange={(e) => setDays(e.target.value)}
                            label="Days"
                        >
                            <MenuItem value={1}>Last 24h</MenuItem>
                            <MenuItem value={7}>Last 7 days</MenuItem>
                            <MenuItem value={30}>Last 30 days</MenuItem>
                            <MenuItem value={60}>Last 60 days</MenuItem>
                        </Select>
                    </FormControl>
                    <TextField
                        placeholder="Search logs..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        size="small"
                        sx={{ flexGrow: 1, maxWidth: 300 }}
                    />
                    <Button
                        variant={autoRefresh ? "contained" : "outlined"}
                        onClick={() => setAutoRefresh(!autoRefresh)}
                        startIcon={<Refresh />}
                        size="small"
                    >
                        {autoRefresh ? 'Auto-Refresh ON' : 'Auto-Refresh OFF'}
                    </Button>
                    <IconButton onClick={fetchLogs} disabled={loading}>
                        <Refresh />
                    </IconButton>
                </Stack>
            </Paper>

            {/* Console-style logs display */}
            <Paper
                ref={(el) => {
                    if (el && !loading && filteredLogs.length > 0) {
                        // Scroll to bottom on mount and when new logs arrive
                        setTimeout(() => {
                            el.scrollTop = el.scrollHeight;
                        }, 100);
                    }
                }}
                sx={{
                    flexGrow: 1,
                    p: 2,
                    bgcolor: '#1e1e1e',
                    color: '#d4d4d4',
                    fontFamily: 'monospace',
                    fontSize: '0.875rem',
                    overflowY: 'auto',
                    maxHeight: 'calc(100vh - 300px)',
                    borderRadius: 2,
                    border: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {loading && logs.length === 0 ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                        <CircularProgress />
                    </Box>
                ) : filteredLogs.length === 0 ? (
                    <Typography sx={{ color: '#888', textAlign: 'center', p: 4 }}>
                        No logs found
                    </Typography>
                ) : (
                    <Box>
                        {filteredLogs.map((log) => (
                            <Box
                                key={log.id}
                                sx={{
                                    mb: 1,
                                    pb: 1,
                                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                                    '&:hover': {
                                        bgcolor: 'rgba(255,255,255,0.05)',
                                    },
                                }}
                            >
                                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                    <Typography
                                        component="span"
                                        sx={{
                                            color: '#888',
                                            fontSize: '0.75rem',
                                            minWidth: 150,
                                        }}
                                    >
                                        {formatTimestamp(log.created_at)}
                                    </Typography>
                                    <Chip
                                        label={log.action_display || ACTION_LABELS[log.action] || log.action}
                                        size="small"
                                        sx={{
                                            bgcolor: ACTION_COLORS[log.action] || '#9e9e9e',
                                            color: '#fff',
                                            fontSize: '0.7rem',
                                            height: 20,
                                        }}
                                    />
                                    {log.status_code && (
                                        <Chip
                                            label={log.method || 'N/A'}
                                            size="small"
                                            sx={{
                                                bgcolor: STATUS_COLORS[log.status_code] || '#9e9e9e',
                                                color: '#fff',
                                                fontSize: '0.7rem',
                                                height: 20,
                                            }}
                                        />
                                    )}
                                    {log.method && (
                                        <Typography
                                            component="span"
                                            sx={{
                                                color: '#4fc3f7',
                                                fontWeight: 'bold',
                                                fontSize: '0.75rem',
                                            }}
                                        >
                                            {log.method}
                                        </Typography>
                                    )}
                                    {log.path && (
                                        <Typography
                                            component="span"
                                            sx={{
                                                color: '#81c784',
                                                fontSize: '0.75rem',
                                            }}
                                        >
                                            {log.path}
                                        </Typography>
                                    )}
                                    {log.user && (
                                        <Typography
                                            component="span"
                                            sx={{
                                                color: '#ffb74d',
                                                fontSize: '0.75rem',
                                            }}
                                        >
                                            {log.user.username}
                                        </Typography>
                                    )}
                                </Stack>
                                <Typography
                                    sx={{
                                        mt: 0.5,
                                        color: '#d4d4d4',
                                        fontSize: '0.8rem',
                                    }}
                                >
                                    {log.description}
                                </Typography>
                                {log.ip_address && (
                                    <Typography
                                        sx={{
                                            mt: 0.5,
                                            color: '#888',
                                            fontSize: '0.7rem',
                                        }}
                                    >
                                        IP: {log.ip_address}
                                    </Typography>
                                )}
                            </Box>
                        ))}
                        <div ref={logsEndRef} />
                    </Box>
                )}
            </Paper>

            {/* Footer with stats */}
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Showing {filteredLogs.length} of {logs.length} logs
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Auto-refresh: {autoRefresh ? 'ON (5s)' : 'OFF'}
                </Typography>
            </Box>
        </Box>
    );
}
