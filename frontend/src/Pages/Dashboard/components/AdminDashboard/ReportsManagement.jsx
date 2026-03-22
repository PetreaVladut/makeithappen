import React, { useState, useEffect, useCallback } from 'react';
import {
    Box,
    Typography,
    CircularProgress,
    Button,
    List,
    ListItem,
    ListItemText,
    Chip,
    ToggleButtonGroup,
    ToggleButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Snackbar,
    Alert,
    Paper,
    Stack,
    Divider,
} from '@mui/material';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EmailIcon from '@mui/icons-material/Email';
import PersonIcon from '@mui/icons-material/Person';
import PhoneIcon from '@mui/icons-material/Phone';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { authFetch } from '../../../Auth/Utilities/authFetch';

const statusFilterToParam = { all: 'all', unresolved: 'unresolved', resolved: 'resolved' };

const ROLE_LABELS = {
    admin: 'Administrator',
    sub_admin: 'Sub-Administrator',
    initiator: 'Initiator de Idei',
    delegate: 'Delegate',
    call_owner: 'Call Owner',
    student: 'Student',
};

export default function ReportsManagement({ isReadOnlyAdmin }) {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('unresolved'); // default UNRESOLVED when entering
    const [selectedReport, setSelectedReport] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailReport, setDetailReport] = useState(null);
    const [sendEmailOpen, setSendEmailOpen] = useState(false);
    const [emailMessage, setEmailMessage] = useState('');
    const [emailSending, setEmailSending] = useState(false);
    const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
    const [resolveMessage, setResolveMessage] = useState('');
    const [resolveLoading, setResolveLoading] = useState(false);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

    const fetchReports = useCallback(async () => {
        setLoading(true);
        try {
            const param = statusFilterToParam[statusFilter] || 'unresolved';
            const res = await authFetch(`/auth/reports/?status=${param}`, { method: 'GET' });
            if (!res.ok) {
                setReports([]);
                return;
            }
            const data = await res.json();
            setReports(Array.isArray(data) ? data : []);
        } catch (e) {
            setReports([]);
        } finally {
            setLoading(false);
        }
    }, [statusFilter]);

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

    const openDetail = async (report) => {
        setSelectedReport(report);
        setDetailReport(null);
        setDetailLoading(true);
        try {
            const res = await authFetch(`/auth/reports/${report.id}/`, { method: 'GET' });
            if (res.ok) {
                const data = await res.json();
                setDetailReport(data);
            } else {
                setSnackbar({ open: true, message: 'Failed to load report details.', severity: 'error' });
            }
        } catch (e) {
            setSnackbar({ open: true, message: 'Failed to load report details.', severity: 'error' });
        } finally {
            setDetailLoading(false);
        }
    };

    const handleCloseDetail = () => {
        setSelectedReport(null);
        setDetailReport(null);
        setSendEmailOpen(false);
        setEmailMessage('');
        setResolveDialogOpen(false);
        setResolveMessage('');
        fetchReports();
    };

    const handleMarkResolved = async () => {
        if (!selectedReport || isReadOnlyAdmin || !resolveMessage.trim()) return;
        setResolveLoading(true);
        try {
            const res = await authFetch(`/auth/reports/${selectedReport.id}/status/`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'resolved', message: resolveMessage.trim() }),
            });
            if (res.ok) {
                const data = await res.json().catch(() => ({}));
                setSnackbar({ open: true, message: 'Marked as resolved. Reporter will receive email and notification.', severity: 'success' });
                if (detailReport) setDetailReport({ ...detailReport, status: 'resolved', resolution_message: data.resolution_message || resolveMessage.trim(), attachments: [] });
                setResolveDialogOpen(false);
                setResolveMessage('');
                fetchReports();
            } else {
                const d = await res.json().catch(() => ({}));
                setSnackbar({ open: true, message: d.error || 'Failed to update.', severity: 'error' });
            }
        } catch (e) {
            setSnackbar({ open: true, message: 'Failed to update.', severity: 'error' });
        } finally {
            setResolveLoading(false);
        }
    };

    const handleSendEmail = async () => {
        if (!selectedReport || !emailMessage.trim()) return;
        setEmailSending(true);
        try {
            const res = await authFetch(`/auth/reports/${selectedReport.id}/send-message/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: emailMessage.trim() }),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                setSnackbar({ open: true, message: 'Email sent successfully.', severity: 'success' });
                setSendEmailOpen(false);
                setEmailMessage('');
            } else {
                setSnackbar({ open: true, message: data.error || 'Failed to send email.', severity: 'error' });
            }
        } catch (e) {
            setSnackbar({ open: true, message: 'Failed to send email.', severity: 'error' });
        } finally {
            setEmailSending(false);
        }
    };

    return (
        <Box>
            <Typography variant="h5" fontWeight={600} sx={{ mb: 2 }}>Problem reports</Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
                Bugs and issues reported by users. Default view: Unresolved.
            </Typography>
            <ToggleButtonGroup
                value={statusFilter}
                exclusive
                onChange={(e, v) => v != null && setStatusFilter(v)}
                size="small"
                sx={{ mb: 2, '& .MuiToggleButton-root': { textTransform: 'none' } }}
            >
                <ToggleButton value="all">ALL</ToggleButton>
                <ToggleButton value="unresolved">UNRESOLVED</ToggleButton>
                <ToggleButton value="resolved">RESOLVED</ToggleButton>
            </ToggleButtonGroup>

            {loading ? (
                <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
            ) : reports.length === 0 ? (
                <Typography color="text.secondary">No reports in this category.</Typography>
            ) : (
                <List component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                    {reports.map((r) => (
                        <ListItem
                            key={r.id}
                            button
                            onClick={() => openDetail(r)}
                            sx={{
                                borderBottom: '1px solid',
                                borderColor: 'divider',
                                '&:last-child': { borderBottom: 'none' },
                            }}
                        >
                            <ListItemText
                                primary={r.subject}
                                secondary={
                                    <Box sx={{ mt: 0.5 }}>
                                        <Typography variant="caption" display="block" color="text.secondary">
                                            {r.reporter?.first_name} {r.reporter?.last_name} ({r.reporter?.email}) · {new Date(r.created_at).toLocaleString()}
                                        </Typography>
                                    </Box>
                                }
                            />
                            <Chip
                                label={r.status === 'resolved' ? 'Resolved' : 'Unresolved'}
                                size="small"
                                color={r.status === 'resolved' ? 'success' : 'warning'}
                            />
                        </ListItem>
                    ))}
                </List>
            )}

            {/* Detail dialog */}
            <Dialog open={!!selectedReport} onClose={handleCloseDetail} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 2 } }}>
                <DialogTitle>Report details</DialogTitle>
                <DialogContent dividers>
                    {detailLoading ? (
                        <Box display="flex" justifyContent="center" py={2}><CircularProgress /></Box>
                    ) : detailReport ? (
                        <Stack spacing={2}>
                            <Box>
                                <Typography variant="subtitle2" color="text.secondary">Subject</Typography>
                                <Typography variant="body1">{detailReport.subject}</Typography>
                            </Box>
                            <Box>
                                <Typography variant="subtitle2" color="text.secondary">Description</Typography>
                                <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>{detailReport.description}</Typography>
                            </Box>
                            <Box>
                                <Typography variant="subtitle2" color="text.secondary">Status</Typography>
                                <Chip label={detailReport.status === 'resolved' ? 'Resolved' : 'Unresolved'} size="small" color={detailReport.status === 'resolved' ? 'success' : 'warning'} />
                                {detailReport.resolved_at && (
                                    <Typography variant="caption" display="block" color="text.secondary">
                                        Resolved at {new Date(detailReport.resolved_at).toLocaleString()}
                                    </Typography>
                                )}
                            </Box>
                            {detailReport.status === 'resolved' && detailReport.resolution_message && (
                                <Box>
                                    <Typography variant="subtitle2" color="text.secondary">Resolution</Typography>
                                    <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>{detailReport.resolution_message}</Typography>
                                </Box>
                            )}
                            {detailReport.attachments && detailReport.attachments.length > 0 && (
                                <Box>
                                    <Typography variant="subtitle2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                                        <AttachFileIcon fontSize="small" /> Attachments
                                    </Typography>
                                    <Stack direction="row" flexWrap="wrap" gap={1}>
                                        {detailReport.attachments.map((att) => (
                                            <Button
                                                key={att.id}
                                                size="small"
                                                variant="outlined"
                                                startIcon={<AttachFileIcon />}
                                                onClick={async () => {
                                                    try {
                                                        const res = await authFetch(att.url);
                                                        if (!res.ok) return;
                                                        const blob = await res.blob();
                                                        const u = URL.createObjectURL(blob);
                                                        window.open(u, '_blank');
                                                        setTimeout(() => URL.revokeObjectURL(u), 60000);
                                                    } catch (e) {
                                                        console.error(e);
                                                    }
                                                }}
                                            >
                                                {att.original_name || `File ${att.id}`}
                                            </Button>
                                        ))}
                                    </Stack>
                                </Box>
                            )}
                            <Divider />
                            <Typography variant="subtitle2" color="text.secondary">Reporter</Typography>
                            <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
                                <Stack spacing={0.5}>
                                    {detailReport.reporter?.role != null && detailReport.reporter?.role !== '' && (
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Chip
                                                size="small"
                                                label={ROLE_LABELS[detailReport.reporter.role] || detailReport.reporter.role}
                                                sx={{ fontWeight: 500 }}
                                            />
                                        </Box>
                                    )}
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <PersonIcon fontSize="small" />
                                        <Typography variant="body2">
                                            {detailReport.reporter?.first_name} {detailReport.reporter?.last_name} (@{detailReport.reporter?.username})
                                        </Typography>
                                    </Box>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <EmailIcon fontSize="small" />
                                        <Typography variant="body2" component="a" href={`mailto:${detailReport.reporter?.email}`} sx={{ color: 'primary.main' }}>
                                            {detailReport.reporter?.email}
                                        </Typography>
                                    </Box>
                                    {detailReport.reporter?.phone && (
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <PhoneIcon fontSize="small" />
                                            <Typography variant="body2" component="a" href={`tel:${detailReport.reporter?.phone}`} sx={{ color: 'primary.main' }}>
                                                {detailReport.reporter?.phone}
                                            </Typography>
                                        </Box>
                                    )}
                                    {detailReport.reporter?.university && (
                                        <Typography variant="caption" color="text.secondary">Institution: {detailReport.reporter.university}</Typography>
                                    )}
                                    {detailReport.reporter?.position && (
                                        <Typography variant="caption" color="text.secondary">Position: {detailReport.reporter.position}</Typography>
                                    )}
                                </Stack>
                            </Paper>
                            {!isReadOnlyAdmin && detailReport.status === 'unresolved' && (
                                <Stack direction="row" spacing={1} sx={{ pt: 1 }}>
                                    <Button variant="contained" color="success" startIcon={<CheckCircleIcon />} onClick={() => setResolveDialogOpen(true)}>
                                        Mark as resolved
                                    </Button>
                                    <Button variant="outlined" startIcon={<EmailIcon />} onClick={() => setSendEmailOpen(true)}>
                                        Send email to reporter
                                    </Button>
                                </Stack>
                            )}
                        </Stack>
                    ) : null}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDetail}>Close</Button>
                </DialogActions>
            </Dialog>

            {/* Resolve dialog: enter resolution message (sent to reporter by email + notification) */}
            <Dialog open={resolveDialogOpen} onClose={() => { setResolveDialogOpen(false); setResolveMessage(''); }} maxWidth="sm" fullWidth>
                <DialogTitle>Mark as resolved</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Enter a resolution message. The reporter will receive it by email and in-app notification.
                    </Typography>
                    <TextField
                        autoFocus
                        margin="dense"
                        label="Resolution message"
                        fullWidth
                        multiline
                        rows={4}
                        value={resolveMessage}
                        onChange={(e) => setResolveMessage(e.target.value)}
                        placeholder="e.g. The issue has been fixed in the latest update."
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => { setResolveDialogOpen(false); setResolveMessage(''); }}>Cancel</Button>
                    <Button variant="contained" color="success" onClick={handleMarkResolved} disabled={!resolveMessage.trim() || resolveLoading}>
                        {resolveLoading ? 'Updating…' : 'Mark as resolved'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Send email dialog */}
            <Dialog open={sendEmailOpen} onClose={() => { setSendEmailOpen(false); setEmailMessage(''); }} maxWidth="sm" fullWidth>
                <DialogTitle>Send email to reporter</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        margin="dense"
                        label="Message"
                        fullWidth
                        multiline
                        rows={4}
                        value={emailMessage}
                        onChange={(e) => setEmailMessage(e.target.value)}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => { setSendEmailOpen(false); setEmailMessage(''); }}>Cancel</Button>
                    <Button variant="contained" onClick={handleSendEmail} disabled={!emailMessage.trim() || emailSending}>
                        {emailSending ? 'Sending…' : 'Send'}
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar({ ...snackbar, open: false })}>
                <Alert severity={snackbar.severity}>{snackbar.message}</Alert>
            </Snackbar>
        </Box>
    );
}
