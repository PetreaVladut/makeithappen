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
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
} from '@mui/material';
import { Refresh, InfoOutlined } from '@mui/icons-material';
import { authFetch } from '../../../Auth/Utilities/authFetch';

const ACTION_COLORS = {
    'register': '#673ab7',
    'profile_update': '#2196f3',
    'profile_cv_upload': '#4caf50',
    'post_created': '#ff9800',
    'post_updated': '#ff5722',
    'post_deleted': '#f44336',
    'post_review_approved': '#2e7d32',
    'post_review_rejected': '#c62828',
    'post_revision_requested': '#ef6c00',
    'call_created': '#1565c0',
    'call_updated': '#0277bd',
    'call_deleted': '#ad1457',
    'call_reordered': '#00838f',
    'application_submitted': '#9c27b0',
    'application_withdrawn': '#607d8b',
    'application_accepted': '#4caf50',
    'application_rejected': '#f44336',
    'application_confirmed': '#2e7d32',
    'application_refused': '#c62828',
    'team_created': '#00bcd4',
    'team_joined': '#009688',
    'team_left': '#795548',
    'export_projects_csv': '#455a64',
    'export_calls_csv': '#455a64',
    'export_users_csv': '#455a64',
    'export_logs_csv': '#455a64',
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
    'post_review_approved': 'Post Review Approved',
    'post_review_rejected': 'Post Review Rejected',
    'post_revision_requested': 'Post Revision Requested',
    'call_created': 'Call Created',
    'call_updated': 'Call Updated',
    'call_deleted': 'Call Deleted',
    'call_reordered': 'Call Reordered',
    'application_submitted': 'Application Submitted',
    'application_withdrawn': 'Application Withdrawn',
    'application_accepted': 'Application Accepted',
    'application_rejected': 'Application Rejected',
    'application_confirmed': 'Application Confirmed',
    'application_refused': 'Application Refused',
    'team_created': 'Team Created',
    'team_joined': 'Team Joined',
    'team_left': 'Team Left',
    'export_projects_csv': 'Projects CSV Export',
    'export_calls_csv': 'Calls CSV Export',
    'export_users_csv': 'Users CSV Export',
    'export_logs_csv': 'Logs CSV Export',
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
    const [detailLog, setDetailLog] = useState(null);
    const [exportLoading, setExportLoading] = useState(false);
    const autoRefreshIntervalRef = useRef(null);

    const downloadLogsCsv = async () => {
        setExportLoading(true);
        try {
            const params = new URLSearchParams();
            if (filter !== 'all') params.append('action', filter);
            if (days) params.append('days', String(days));
            const res = await authFetch(`/auth/exports/logs.csv?${params.toString()}`, { method: 'GET' });
            if (!res.ok) throw new Error('Failed to export logs CSV');
            const blob = await res.blob();
            const contentDisposition = res.headers.get('content-disposition') || '';
            const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
            const filename = filenameMatch?.[1] || `activity_logs_${Date.now()}.csv`;
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error(error);
        } finally {
            setExportLoading(false);
        }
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
                // Backend returns newest first (order_by -created_at)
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

    // Include request_data/response_data in search so "post_deleted" details are findable
    const filteredLogs = logs.filter(log => {
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        const jsonStr = JSON.stringify(log.request_data || {}) + JSON.stringify(log.response_data || {});
        return (
            log.description?.toLowerCase().includes(query) ||
            log.user?.username?.toLowerCase().includes(query) ||
            log.path?.toLowerCase().includes(query) ||
            log.method?.toLowerCase().includes(query) ||
            jsonStr.toLowerCase().includes(query)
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
                    <Button
                        variant="outlined"
                        size="small"
                        onClick={downloadLogsCsv}
                        disabled={exportLoading}
                    >
                        {exportLoading ? 'Exporting...' : 'Export CSV'}
                    </Button>
                </Stack>
            </Paper>

            {/* Console-style logs display (newest first) */}
            <Paper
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
                                {(log.request_data != null || log.response_data != null) && (
                                    <Button
                                        size="small"
                                        startIcon={<InfoOutlined />}
                                        onClick={() => setDetailLog(log)}
                                        sx={{ mt: 0.5, color: '#4fc3f7', fontSize: '0.7rem', textTransform: 'none' }}
                                    >
                                        View details (JSON)
                                    </Button>
                                )}
                            </Box>
                        ))}
                    </Box>
                )}
            </Paper>

            {/* Footer with stats */}
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Showing {filteredLogs.length} of {logs.length} logs (newest first)
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Auto-refresh: {autoRefresh ? 'ON (5s)' : 'OFF'}
                </Typography>
            </Box>

            {/* Detail dialog: request_data / response_data (e.g. post snapshot, application payload) */}
            <Dialog
                open={Boolean(detailLog)}
                onClose={() => setDetailLog(null)}
                maxWidth="md"
                fullWidth
                PaperProps={{ sx: { bgcolor: '#1e1e1e' } }}
                sx={{ '& .MuiDialogTitle-root': { color: '#e0e0e0' }, '& .MuiDialogContent-root': { color: '#e0e0e0' } }}
            >
                <DialogTitle sx={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#e0e0e0' }}>
                    {detailLog?.action_display || detailLog?.action} — {detailLog?.created_at && new Date(detailLog.created_at).toLocaleString()}
                </DialogTitle>
                <DialogContent sx={{ pt: 2, color: '#e0e0e0' }}>
                    {detailLog?.description && (
                        <Typography sx={{ color: '#e0e0e0', mb: 2 }}>{detailLog.description}</Typography>
                    )}
                    {detailLog?.request_data != null && (
                        <Box sx={{ mb: 2 }}>
                            <Typography variant="subtitle2" sx={{ color: '#4fc3f7', mb: 0.5 }}>Request / event data</Typography>
                            <Paper variant="outlined" sx={{ p: 1.5, bgcolor: '#252526', overflow: 'auto', maxHeight: 400 }}>
                                <Box component="pre" sx={{ fontFamily: 'monospace', fontSize: '0.75rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word', m: 0, color: '#e0e0e0' }}>
                                    {JSON.stringify(detailLog.request_data, null, 2)}
                                </Box>
                            </Paper>
                        </Box>
                    )}
                    {detailLog?.response_data != null && (
                        <Box>
                            <Typography variant="subtitle2" sx={{ color: '#81c784', mb: 0.5 }}>Response data</Typography>
                            <Paper variant="outlined" sx={{ p: 1.5, bgcolor: '#252526', overflow: 'auto', maxHeight: 300 }}>
                                <Box component="pre" sx={{ fontFamily: 'monospace', fontSize: '0.75rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word', m: 0, color: '#e0e0e0' }}>
                                    {JSON.stringify(detailLog.response_data, null, 2)}
                                </Box>
                            </Paper>
                        </Box>
                    )}
                    {detailLog != null && detailLog.request_data == null && detailLog.response_data == null && (
                        <Typography sx={{ color: '#b0b0b0' }}>No extra data for this log entry.</Typography>
                    )}
                </DialogContent>
                <DialogActions sx={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                    <Button onClick={() => setDetailLog(null)} sx={{ color: '#e0e0e0' }}>Close</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
