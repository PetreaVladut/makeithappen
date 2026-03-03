import React, { useEffect, useState } from 'react';
import { Box, Typography, Chip, Avatar, Stack, CircularProgress, Divider, Paper, Accordion, AccordionSummary, AccordionDetails, IconButton, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, Button, ToggleButtonGroup, ToggleButton, FormControlLabel, Checkbox, Radio, RadioGroup, FormControl, FormLabel, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import DescriptionIcon from '@mui/icons-material/Description';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import PersonIcon from '@mui/icons-material/Person';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import EmojiEvents from '@mui/icons-material/EmojiEvents';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import HistoryIcon from '@mui/icons-material/History';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { authFetch } from '../../../Auth/Utilities/authFetch';
import UserProfileDialog from '../UserProfileDialog';

const STATUS_OPTIONS = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'accepted', label: 'Accepted' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'withdrawn', label: 'Withdrawn' },
];
const EXPORT_STATUSES = ['pending', 'accepted', 'confirmed', 'rejected', 'withdrawn'];

const glassPanelGradient = 'linear-gradient(160deg, rgba(28, 40, 58, 0.98) 0%, rgba(22, 32, 48, 0.98) 100%)';
const glassPanelBorder = '1px solid rgba(255,255,255,0.08)';
const glassPanelShadow = '0 24px 64px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.06)';
const glassAccentBlue = 'rgba(33, 150, 243, 0.9)';
const glassTextPrimary = '#fff';
const glassTextSecondary = 'rgba(255,255,255,0.65)';

export default function ApplicantsInfoPanel({ projectId, readOnly = false, onParticipantsChange, glassDesign = false }) {
    const [individualApplicants, setIndividualApplicants] = useState([]);
    const [teamApplicants, setTeamApplicants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusListFilter, setStatusListFilter] = useState('all');
    const [exportDialogOpen, setExportDialogOpen] = useState(false);
    const [exportApplicationType, setExportApplicationType] = useState('all');
    const [exportStatuses, setExportStatuses] = useState([...EXPORT_STATUSES]);
    const [exportLoading, setExportLoading] = useState(false);
    const [answersDialog, setAnswersDialog] = useState({ open: false, answers: [], applicantName: '' });
    const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
    const [applicationHistory, setApplicationHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [selectedHistoryApplicant, setSelectedHistoryApplicant] = useState(null);
    const [actionLoadingKey, setActionLoadingKey] = useState(null);
    const [profileDialog, setProfileDialog] = useState({ open: false, userId: null });
    const [snackbarMessage, setSnackbarMessage] = useState('');

    const fetchApplicants = () => {
        if (!projectId) return;
        setLoading(true);

        Promise.all([
            authFetch(`/applications/posts/applicants/${projectId}/`, { method: 'GET' })
                .then(res => res.ok ? res.json() : [])
                .catch(() => []),
            authFetch(`/applications/posts/team-applicants/${projectId}/`, { method: 'GET' })
                .then(res => res.ok ? res.json() : [])
                .catch(() => [])
        ]).then(([individuals, teams]) => {
            setIndividualApplicants(individuals);
            setTeamApplicants(teams);
        }).finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchApplicants();
    }, [projectId]);

    const handleAcceptIndividual = async (userId) => {
        try {
            setActionLoadingKey(`ind-accept-${userId}`);
            const res = await authFetch(`/applications/posts/${projectId}/accept/${userId}/`, {
                method: 'POST'
            });
            if (res.ok) {
                const previous = individualApplicants.find(a => a.user_id === userId);
                setSnackbarMessage('Applicant accepted!');
                setTimeout(() => setSnackbarMessage(''), 3000);
                // Update local state so UI changes live without full refetch
                setIndividualApplicants(prev =>
                    prev.map(a =>
                        a.user_id === userId ? { ...a, status: 'accepted' } : a
                    )
                );
                if (previous && previous.status !== 'accepted') {
                    onParticipantsChange?.({
                        projectId,
                        applicationType: 'individual',
                        accountId: userId,
                        oldStatus: previous.status,
                        newStatus: 'accepted',
                    });
                }
            }
        } catch (err) {
            console.error('Error accepting applicant:', err);
        } finally {
            setActionLoadingKey(null);
        }
    };

    const handleRejectIndividual = async (userId) => {
        try {
            setActionLoadingKey(`ind-reject-${userId}`);
            const res = await authFetch(`/applications/posts/${projectId}/reject/${userId}/`, {
                method: 'POST'
            });
            if (res.ok) {
                const previous = individualApplicants.find(a => a.user_id === userId);
                setSnackbarMessage('Applicant rejected!');
                setTimeout(() => setSnackbarMessage(''), 3000);
                setIndividualApplicants(prev =>
                    prev.map(a =>
                        a.user_id === userId ? { ...a, status: 'rejected' } : a
                    )
                );
                if (previous && previous.status !== 'rejected') {
                    onParticipantsChange?.({
                        projectId,
                        applicationType: 'individual',
                        accountId: userId,
                        oldStatus: previous.status,
                        newStatus: 'rejected',
                    });
                }
            }
        } catch (err) {
            console.error('Error rejecting applicant:', err);
        } finally {
            setActionLoadingKey(null);
        }
    };

    const handleAcceptTeam = async (teamId) => {
        try {
            setActionLoadingKey(`team-accept-${teamId}`);
            const res = await authFetch(`/applications/posts/${projectId}/accept-team/${teamId}/`, {
                method: 'POST'
            });
            if (res.ok) {
                const previous = teamApplicants.find(t => t.team === teamId);
                setSnackbarMessage('Team accepted!');
                setTimeout(() => setSnackbarMessage(''), 3000);
                setTeamApplicants(prev =>
                    prev.map(t =>
                        t.team === teamId ? { ...t, status: 'accepted' } : t
                    )
                );
                if (previous && previous.status !== 'accepted') {
                    onParticipantsChange?.({
                        projectId,
                        applicationType: 'team',
                        accountId: teamId,
                        oldStatus: previous.status,
                        newStatus: 'accepted',
                    });
                }
            }
        } catch (err) {
            console.error('Error accepting team:', err);
        } finally {
            setActionLoadingKey(null);
        }
    };

    const handleRejectTeam = async (teamId) => {
        try {
            setActionLoadingKey(`team-reject-${teamId}`);
            const res = await authFetch(`/applications/posts/${projectId}/reject-team/${teamId}/`, {
                method: 'POST'
            });
            if (res.ok) {
                const previous = teamApplicants.find(t => t.team === teamId);
                setSnackbarMessage('Team rejected!');
                setTimeout(() => setSnackbarMessage(''), 3000);
                setTeamApplicants(prev =>
                    prev.map(t =>
                        t.team === teamId ? { ...t, status: 'rejected' } : t
                    )
                );
                if (previous && previous.status !== 'rejected') {
                    onParticipantsChange?.({
                        projectId,
                        applicationType: 'team',
                        accountId: teamId,
                        oldStatus: previous.status,
                        newStatus: 'rejected',
                    });
                }
            }
        } catch (err) {
            console.error('Error rejecting team:', err);
        } finally {
            setActionLoadingKey(null);
        }
    };

    const handleViewCV = (cvUrl) => {
        if (cvUrl) {
            const baseUrl = import.meta.env.VITE_BACKEND_URL || '';
            window.open(`${baseUrl}${cvUrl}`, '_blank');
        }
    };

    const handleOpenHistory = async (applicationType, accountId, accountLabel) => {
        if (!projectId || !applicationType || !accountId) return;
        setSelectedHistoryApplicant({ application_type: applicationType, account_id: accountId, account_label: accountLabel });
        setHistoryDialogOpen(true);
        setHistoryLoading(true);
        try {
            const res = await authFetch(`/applications/posts/${projectId}/application-history/`, { method: 'GET' });
            const data = await res.json().catch(() => []);
            setApplicationHistory(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error('Error loading application history:', err);
            setApplicationHistory([]);
        } finally {
            setHistoryLoading(false);
        }
    };

    if (loading) return <CircularProgress size={20} />;

    if (individualApplicants.length === 0 && teamApplicants.length === 0) {
        return (
            <Box mt={2}>
                <Typography variant="body2" color="text.secondary">
                    No applicants yet.
                </Typography>
            </Box>
        );
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'accepted': return 'info';
            case 'confirmed': return 'success';
            case 'rejected': return 'error';
            case 'withdrawn': return 'default';
            default: return 'warning';
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case 'accepted': return 'Accepted (awaiting confirm)';
            case 'confirmed': return 'Confirmed';
            case 'rejected': return 'Rejected';
            case 'withdrawn': return 'Withdrawn';
            default: return 'Pending';
        }
    };

    const filteredIndividuals = statusListFilter === 'all'
        ? individualApplicants
        : individualApplicants.filter(a => a.status === statusListFilter);
    const filteredTeams = statusListFilter === 'all'
        ? teamApplicants
        : teamApplicants.filter(t => t.status === statusListFilter);
    const hasIndividuals = filteredIndividuals.length > 0;
    const hasTeams = filteredTeams.length > 0;
    const hasAnyIndividuals = individualApplicants.length > 0;
    const hasAnyTeams = teamApplicants.length > 0;

    const handleDownloadExport = async (applicationType = 'all', statuses = null) => {
        setExportLoading(true);
        try {
            const params = new URLSearchParams();
            if (applicationType !== 'all') params.set('application_type', applicationType);
            if (statuses && statuses.length) params.set('status', statuses.join(','));
            const query = params.toString();
            const url = `/applications/posts/${projectId}/accepted-participants-export/${query ? '?' + query : ''}`;
            const res = await authFetch(url, { method: 'GET' });
            if (!res.ok) return;
            const blob = await res.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = `participants_project_${projectId}.xlsx`;
            a.click();
            window.URL.revokeObjectURL(blobUrl);
            setExportDialogOpen(false);
        } catch (e) {
            console.error('Export failed', e);
        } finally {
            setExportLoading(false);
        }
    };

    const handleExportFromDialog = () => {
        handleDownloadExport(exportApplicationType, exportStatuses.length === EXPORT_STATUSES.length ? null : exportStatuses);
    };

    const toggleExportStatus = (status) => {
        setExportStatuses(prev =>
            prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
        );
    };

    return (
        <Box mt={2} sx={glassDesign ? {
            '& .MuiTypography-root': { color: glassTextPrimary },
            '& .MuiFormLabel-root': { color: glassTextSecondary },
            '& .MuiTypography-body2': { fontSize: { xs: '0.875rem', md: '0.95rem' } },
            '& .MuiTypography-caption': { fontSize: { xs: '0.75rem', md: '0.82rem' } },
            '& .MuiTypography-subtitle2': { fontSize: { xs: '0.875rem', md: '0.95rem' } },
        } : {}}>
            <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1} sx={{ mb: 2, ...(glassDesign ? { '& .MuiTypography-body2': { color: glassTextSecondary } } : {}) }}>
                <Typography variant="body2" color="text.secondary" sx={{ mr: 0.5, ...(glassDesign ? { color: glassTextSecondary } : {}) }}>Show:</Typography>
                <Box sx={{ overflowX: 'auto', maxWidth: '100%', WebkitOverflowScrolling: 'touch' }}>
                    <ToggleButtonGroup
                        value={statusListFilter}
                        exclusive
                        onChange={(e, v) => v != null && setStatusListFilter(v)}
                        size="small"
                        sx={{
                            flexWrap: 'nowrap',
                            '& .MuiToggleButton-root': {
                                px: { xs: 0.7, sm: 1.5 },
                                py: { xs: 0.3, sm: 0.5 },
                                fontSize: { xs: '0.6rem', sm: '0.8125rem' },
                                minWidth: 0,
                                whiteSpace: 'nowrap',
                                ...(glassDesign ? { color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.2)', '&.Mui-selected': { bgcolor: 'rgba(33,150,243,0.25)', color: glassTextPrimary, '&:hover': { bgcolor: 'rgba(33,150,243,0.35)' } } } : {}),
                            },
                        }}
                    >
                        {STATUS_OPTIONS.map(opt => (
                            <ToggleButton key={opt.value} value={opt.value} aria-label={opt.label}>
                                {opt.label}
                            </ToggleButton>
                        ))}
                    </ToggleButtonGroup>
                </Box>
                <Button
                    variant="outlined"
                    startIcon={<FileDownloadIcon />}
                    onClick={() => setExportDialogOpen(true)}
                    size="small"
                    disabled={exportLoading}
                    sx={{
                        ml: { xs: 0, sm: 1 },
                        fontSize: { xs: '0.7rem', sm: '0.8125rem' },
                        ...(glassDesign
                            ? { color: glassAccentBlue, borderColor: 'rgba(33,150,243,0.5)', '&:hover': { borderColor: glassAccentBlue, bgcolor: 'rgba(33,150,243,0.12)' } }
                            : { color: '#4caf50', borderColor: '#4caf50', '&:hover': { borderColor: '#66bb6a', bgcolor: 'rgba(76, 175, 80, 0.08)' } }
                        ),
                    }}
                >
                    {exportLoading ? 'Exporting...' : 'Export Excel'}
                </Button>
            </Stack>

            {glassDesign ? (
                <Dialog
                    open={exportDialogOpen}
                    onClose={() => setExportDialogOpen(false)}
                    maxWidth="sm"
                    fullWidth
                    PaperProps={{
                        sx: {
                            borderRadius: 3,
                            overflow: 'hidden',
                            background: glassPanelGradient,
                            backdropFilter: 'blur(20px)',
                            boxShadow: glassPanelShadow,
                            border: glassPanelBorder,
                        },
                    }}
                    slotProps={{ backdrop: { sx: { backdropFilter: 'blur(6px)', bgcolor: 'rgba(0,0,0,0.4)' } } }}
                >
                    <DialogTitle sx={{ color: glassTextPrimary, fontWeight: 600, fontSize: '1.25rem', pt: 2.5, pb: 1.5, px: 3, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <FileDownloadIcon sx={{ color: glassAccentBlue, fontSize: 28 }} />
                            Export participants to Excel
                        </Box>
                    </DialogTitle>
                    <DialogContent sx={{ px: 3, pt: 2.5, pb: 1 }}>
                        <FormControl component="fieldset" sx={{ mt: 0.5, display: 'block' }}>
                            <FormLabel component="legend" sx={{ color: glassTextSecondary }}>Application type</FormLabel>
                            <RadioGroup row value={exportApplicationType} onChange={(e) => setExportApplicationType(e.target.value)} sx={{ mt: 0.5 }}>
                                {['all', 'individual', 'team'].map((val) => (
                                    <FormControlLabel key={val} value={val} control={<Radio sx={{ color: 'rgba(255,255,255,0.6)', '&.Mui-checked': { color: glassAccentBlue } }} />} label={<Typography sx={{ color: glassTextSecondary }}>{val === 'all' ? 'All' : val === 'individual' ? 'Individual' : 'Team'}</Typography>} />
                                ))}
                            </RadioGroup>
                        </FormControl>
                        <FormControl component="fieldset" sx={{ mt: 2, display: 'block' }}>
                            <FormLabel component="legend" sx={{ color: glassTextSecondary }}>Include statuses</FormLabel>
                            <Stack direction="row" flexWrap="wrap" sx={{ mt: 0.5 }}>
                                {EXPORT_STATUSES.map(s => (
                                    <FormControlLabel
                                        key={s}
                                        control={<Checkbox checked={exportStatuses.includes(s)} onChange={() => toggleExportStatus(s)} sx={{ color: 'rgba(255,255,255,0.7)', '&.Mui-checked': { color: glassAccentBlue } }} />}
                                        label={<Typography sx={{ color: glassTextSecondary }}>{s.charAt(0).toUpperCase() + s.slice(1)}</Typography>}
                                    />
                                ))}
                            </Stack>
                        </FormControl>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                        <Button onClick={() => setExportDialogOpen(false)} sx={{ color: 'rgba(255,255,255,0.7)', textTransform: 'none', borderRadius: 2, '&:hover': { bgcolor: 'rgba(255,255,255,0.06)', color: glassTextPrimary } }}>Cancel</Button>
                        {exportLoading ? (
                            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, px: 2.5, py: 0.75, borderRadius: 2, bgcolor: 'rgba(33,150,243,0.3)', border: '1px solid rgba(33,150,243,0.5)' }}>
                                <CircularProgress size={16} style={{ color: '#90caf9' }} />
                                <span style={{ color: '#90caf9', fontSize: '0.875rem', fontWeight: 500 }}>Exporting...</span>
                            </Box>
                        ) : (
                            <Button variant="contained" onClick={handleExportFromDialog} startIcon={<FileDownloadIcon />} sx={{ textTransform: 'none', borderRadius: 2, px: 2.5, boxShadow: '0 4px 14px rgba(33, 150, 243, 0.35)', '&:hover': { boxShadow: '0 6px 20px rgba(33, 150, 243, 0.4)' } }}>Export</Button>
                        )}
                    </DialogActions>
                </Dialog>
            ) : (
                <Dialog open={exportDialogOpen} onClose={() => setExportDialogOpen(false)} maxWidth="xs" fullWidth>
                    <DialogTitle>Export participants to Excel</DialogTitle>
                    <DialogContent>
                        <FormControl component="fieldset" sx={{ mt: 1, display: 'block' }}>
                            <FormLabel component="legend">Application type</FormLabel>
                            <RadioGroup row value={exportApplicationType} onChange={(e) => setExportApplicationType(e.target.value)}>
                                <FormControlLabel value="all" control={<Radio />} label="All" />
                                <FormControlLabel value="individual" control={<Radio />} label="Individual" />
                                <FormControlLabel value="team" control={<Radio />} label="Team" />
                            </RadioGroup>
                        </FormControl>
                        <FormControl component="fieldset" sx={{ mt: 2, display: 'block' }}>
                            <FormLabel component="legend">Include statuses</FormLabel>
                            <Stack direction="row" flexWrap="wrap" sx={{ mt: 0.5 }}>
                                {EXPORT_STATUSES.map(s => (
                                    <FormControlLabel
                                        key={s}
                                        control={<Checkbox checked={exportStatuses.includes(s)} onChange={() => toggleExportStatus(s)} />}
                                        label={s.charAt(0).toUpperCase() + s.slice(1)}
                                    />
                                ))}
                            </Stack>
                        </FormControl>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setExportDialogOpen(false)}>Cancel</Button>
                        {exportLoading ? (
                            <Button variant="text" disabled sx={{ color: '#000 !important' }}>
                                <CircularProgress size={16} sx={{ color: '#000 !important', mr: 1 }} />
                                <span style={{ color: '#000' }}>Exporting...</span>
                            </Button>
                        ) : (
                            <Button variant="contained" onClick={handleExportFromDialog} startIcon={<FileDownloadIcon />}>Export</Button>
                        )}
                    </DialogActions>
                </Dialog>
            )}
            {/* Individual Applicants */}
            {hasAnyIndividuals && (
                <Accordion defaultExpanded sx={glassDesign ? { bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.08)', '&:before': { display: 'none' }, mb: 1 } : {}}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon sx={glassDesign ? { color: glassTextSecondary } : {}} />}>
                        <Typography variant="subtitle2" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ...(glassDesign ? { color: glassTextPrimary } : {}) }}>
                            <PersonIcon sx={{ fontSize: 18, ...(glassDesign ? { color: glassAccentBlue } : {}) }} />
                            Individual Applicants ({filteredIndividuals.length})
                        </Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={glassDesign ? { bgcolor: 'rgba(0,0,0,0.15)' } : {}}>
                        <Stack spacing={1}>
                            {filteredIndividuals.length === 0 ? (
                                <Typography variant="body2" color="text.secondary" sx={glassDesign ? { color: glassTextSecondary } : {}}>No applicants match the selected status.</Typography>
                            ) : filteredIndividuals.map((applicant) => (
                                <Paper
                                    key={applicant.id}
                                    variant="outlined"
                                    sx={{
                                        p: { xs: 1, sm: 1.5 },
                                        ...(glassDesign ? { bgcolor: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)' } : {}),
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" gap={1} sx={{ mb: { xs: 0.75, sm: 0 } }}>
                                        <Avatar sx={{ width: 32, height: 32 }}>
                                            {(applicant.numePrenume || applicant.username)?.charAt(0).toUpperCase()}
                                        </Avatar>
                                        <Box flex={1} sx={{ minWidth: 0 }}>
                                            <Typography variant="body2" fontWeight={500} noWrap sx={glassDesign ? { color: glassTextPrimary } : {}}>
                                                {applicant.numePrenume || applicant.username}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', ...(glassDesign ? { color: glassTextSecondary } : {}) }}>
                                                @{applicant.username}
                                            </Typography>
                                        </Box>
                                    </Stack>
                                    <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap" sx={{ mt: { xs: 0.5, sm: 0 } }}>
                                        {applicant.cv && (
                                            <Tooltip title="View CV">
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={() => handleViewCV(applicant.cv)}
                                                >
                                                    <DescriptionIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        <Tooltip title="History">
                                            <IconButton
                                                size="small"
                                                color="default"
                                                onClick={() => handleOpenHistory('individual', applicant.user_id, applicant.numePrenume || applicant.username)}
                                            >
                                                <HistoryIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Profile">
                                            <IconButton
                                                size="small"
                                                color="primary"
                                                onClick={() => setProfileDialog({ open: true, userId: applicant.user_id })}
                                            >
                                                <PersonOutlineIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                        {Array.isArray(applicant.answers) && applicant.answers.length > 0 && (
                                            <Tooltip title="View Answers">
                                                <IconButton
                                                    size="small"
                                                    color="info"
                                                    onClick={() => setAnswersDialog({
                                                        open: true,
                                                        answers: applicant.answers,
                                                        applicantName: applicant.numePrenume || applicant.username
                                                    })}
                                                >
                                                    <QuestionAnswerIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        {!readOnly && (
                                            <>
                                                {applicant.status !== 'withdrawn' && (
                                                    <>
                                                        <Tooltip title={applicant.status === 'accepted' ? 'Awaiting applicant confirm' : applicant.status === 'confirmed' ? 'Confirmed' : 'Accept'}>
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    color="success"
                                                                    onClick={() => handleAcceptIndividual(applicant.user_id)}
                                                                    disabled={applicant.status === 'accepted' || applicant.status === 'confirmed' || actionLoadingKey === `ind-accept-${applicant.user_id}`}
                                                                    sx={{
                                                                        opacity: (applicant.status === 'accepted' || applicant.status === 'confirmed' || actionLoadingKey === `ind-accept-${applicant.user_id}`) ? 0.5 : 1,
                                                                        '&.Mui-disabled': {
                                                                            color: 'success.main',
                                                                            opacity: 0.5
                                                                        }
                                                                    }}
                                                                >
                                                                    {actionLoadingKey === `ind-accept-${applicant.user_id}` ? (
                                                                        <CircularProgress size={16} />
                                                                    ) : (
                                                                        <CheckCircleIcon fontSize="small" />
                                                                    )}
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>
                                                        <Tooltip title={applicant.status === 'confirmed' ? 'Confirmed – cannot change' : applicant.status === 'rejected' ? 'Already rejected' : 'Reject'}>
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    color="error"
                                                                    onClick={() => handleRejectIndividual(applicant.user_id)}
                                                                    disabled={applicant.status === 'rejected' || applicant.status === 'confirmed' || actionLoadingKey === `ind-reject-${applicant.user_id}`}
                                                                    sx={{
                                                                        opacity: (applicant.status === 'rejected' || applicant.status === 'confirmed' || actionLoadingKey === `ind-reject-${applicant.user_id}`) ? 0.5 : 1,
                                                                        '&.Mui-disabled': {
                                                                            color: 'error.main',
                                                                            opacity: 0.5
                                                                        }
                                                                    }}
                                                                >
                                                                    {actionLoadingKey === `ind-reject-${applicant.user_id}` ? (
                                                                        <CircularProgress size={16} />
                                                                    ) : (
                                                                        <CancelIcon fontSize="small" />
                                                                    )}
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>
                                                    </>
                                                )}
                                            </>
                                        )}
                                        <Chip
                                            label={getStatusLabel(applicant.status)}
                                            color={getStatusColor(applicant.status)}
                                            size="small"
                                        />
                                    </Stack>
                                </Paper>
                            ))}
                        </Stack>
                    </AccordionDetails>
                </Accordion>
            )}

            {/* Team Applicants */}
            {hasAnyTeams && (
                <Accordion defaultExpanded sx={glassDesign ? { bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.08)', '&:before': { display: 'none' }, mb: 1 } : {}}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon sx={glassDesign ? { color: glassTextSecondary } : {}} />}>
                        <Typography variant="subtitle2" fontWeight={600} sx={glassDesign ? { color: glassTextPrimary } : {}}>
                            <EmojiEvents sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: glassDesign ? '#ffb74d' : '#ffd700' }} />
                            Team Applicants ({filteredTeams.length})
                        </Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={glassDesign ? { bgcolor: 'rgba(0,0,0,0.15)' } : {}}>
                        <Stack spacing={2}>
                            {filteredTeams.length === 0 ? (
                                <Typography variant="body2" color="text.secondary" sx={glassDesign ? { color: glassTextSecondary } : {}}>No team applicants match the selected status.</Typography>
                            ) : filteredTeams.map((teamApp) => (
                                <Paper
                                    key={teamApp.id}
                                    variant="outlined"
                                    sx={{
                                        p: { xs: 1.25, sm: 2 },
                                        bgcolor: glassDesign ? 'rgba(33, 150, 243, 0.08)' : 'rgba(25, 118, 210, 0.05)',
                                        ...(glassDesign ? { borderColor: 'rgba(255,255,255,0.12)' } : {}),
                                    }}
                                >
                                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={0.5} mb={1}>
                                        <Typography variant="subtitle2" fontWeight={600} color="primary" sx={glassDesign ? { color: glassAccentBlue } : {}}>
                                            {teamApp.team_name}
                                        </Typography>
                                        <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap">
                                            {Array.isArray(teamApp.answers) && teamApp.answers.length > 0 && (
                                                <Tooltip title="View Team Answers">
                                                    <IconButton
                                                        size="small"
                                                        color="info"
                                                        onClick={() => setAnswersDialog({
                                                            open: true,
                                                            answers: teamApp.answers,
                                                            applicantName: teamApp.team_name
                                                        })}
                                                    >
                                                        <QuestionAnswerIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            )}
                                            <Tooltip title="History">
                                                <IconButton
                                                    size="small"
                                                    color="default"
                                                    onClick={() => handleOpenHistory('team', teamApp.team, teamApp.team_name)}
                                                >
                                                    <HistoryIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                            {!readOnly && (
                                                <>
                                                    {teamApp.status !== 'withdrawn' && (
                                                        <>
                                                            <Tooltip title={teamApp.status === 'accepted' ? 'Awaiting team confirm' : teamApp.status === 'confirmed' ? 'Confirmed' : 'Accept Team'}>
                                                                <span>
                                                                    <IconButton
                                                                        size="small"
                                                                        color="success"
                                                                        onClick={() => handleAcceptTeam(teamApp.team)}
                                                                        disabled={teamApp.status === 'accepted' || teamApp.status === 'confirmed' || actionLoadingKey === `team-accept-${teamApp.team}`}
                                                                        sx={{
                                                                            opacity: (teamApp.status === 'accepted' || teamApp.status === 'confirmed' || actionLoadingKey === `team-accept-${teamApp.team}`) ? 0.5 : 1,
                                                                            '&.Mui-disabled': {
                                                                                color: 'success.main',
                                                                                opacity: 0.5
                                                                            }
                                                                        }}
                                                                    >
                                                                        {actionLoadingKey === `team-accept-${teamApp.team}` ? (
                                                                            <CircularProgress size={16} />
                                                                        ) : (
                                                                            <CheckCircleIcon fontSize="small" />
                                                                        )}
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                            <Tooltip title={teamApp.status === 'confirmed' ? 'Confirmed – cannot change' : teamApp.status === 'rejected' ? 'Already rejected' : 'Reject Team'}>
                                                                <span>
                                                                    <IconButton
                                                                        size="small"
                                                                        color="error"
                                                                        onClick={() => handleRejectTeam(teamApp.team)}
                                                                        disabled={teamApp.status === 'rejected' || teamApp.status === 'confirmed' || actionLoadingKey === `team-reject-${teamApp.team}`}
                                                                        sx={{
                                                                            opacity: (teamApp.status === 'rejected' || teamApp.status === 'confirmed' || actionLoadingKey === `team-reject-${teamApp.team}`) ? 0.5 : 1,
                                                                            '&.Mui-disabled': {
                                                                                color: 'error.main',
                                                                                opacity: 0.5
                                                                            }
                                                                        }}
                                                                    >
                                                                        {actionLoadingKey === `team-reject-${teamApp.team}` ? (
                                                                            <CircularProgress size={16} />
                                                                        ) : (
                                                                            <CancelIcon fontSize="small" />
                                                                        )}
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                        </>
                                                    )}
                                                </>
                                            )}
                                            <Chip
                                                label={getStatusLabel(teamApp.status)}
                                                color={getStatusColor(teamApp.status)}
                                                size="small"
                                            />
                                        </Stack>
                                    </Stack>

                                    <Typography variant="caption" color="text.secondary" display="block" mb={1} sx={glassDesign ? { color: glassTextSecondary } : {}}>
                                        <Box component="span" fontWeight={600}>Applied by:</Box> {teamApp.applied_by_name} (@{teamApp.applied_by_username})
                                    </Typography>

                                    <Divider sx={{ my: 1, ...(glassDesign ? { borderColor: 'rgba(255,255,255,0.08)' } : {}) }} />

                                    <Typography variant="caption" fontWeight={600} display="block" mb={1} sx={glassDesign ? { color: glassTextPrimary } : {}}>
                                        Team Members ({teamApp.team_members?.length || 0}):
                                    </Typography>

                                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 0.75, md: 1 }} flexWrap="wrap" useFlexGap>
                                        {teamApp.team_members?.map((member) => (
                                            <Stack key={member.user_id} direction="row" alignItems="center" spacing={0.5} sx={{ flexWrap: 'nowrap' }}>
                                                <Chip
                                                    avatar={<Avatar sx={{ width: 24, height: 24 }}>{(member.numePrenume || member.username)?.charAt(0).toUpperCase()}</Avatar>}
                                                    label={
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                            {member.numePrenume || member.username}
                                                            {member.is_leader && <WorkspacePremiumIcon sx={{ fontSize: 14, color: '#ffd700' }} />}
                                                        </Box>
                                                    }
                                                    size="small"
                                                    variant="outlined"
                                                    sx={{ maxWidth: { xs: 160, md: 'none' } }}
                                                />
                                                {member.cv && (
                                                    <Tooltip title="View CV">
                                                        <IconButton size="small" color="primary" onClick={() => handleViewCV(member.cv)}>
                                                            <DescriptionIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                                <Tooltip title="Profile">
                                                    <IconButton size="small" color="primary" onClick={() => setProfileDialog({ open: true, userId: member.user_id })}>
                                                        <PersonOutlineIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </Stack>
                                        ))}
                                    </Stack>
                                </Paper>
                            ))}
                        </Stack>
                    </AccordionDetails>
                </Accordion>
            )}

            {/* History Dialog */}
            <Dialog
                open={historyDialogOpen}
                onClose={() => { setHistoryDialogOpen(false); setSelectedHistoryApplicant(null); }}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle>
                    {selectedHistoryApplicant
                        ? `Application history – ${selectedHistoryApplicant.account_label || 'Applicant'}`
                        : 'Application history'}
                </DialogTitle>
                <DialogContent>
                    {historyLoading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                            <CircularProgress />
                        </Box>
                    ) : (() => {
                        const filtered = selectedHistoryApplicant
                            ? applicationHistory.filter(
                                (a) => a.application_type === selectedHistoryApplicant.application_type && a.account_id === selectedHistoryApplicant.account_id
                            )
                            : applicationHistory;
                        if (filtered.length === 0) {
                            return (
                                <Typography color="text.secondary">
                                    {selectedHistoryApplicant ? 'No history for this applicant yet.' : 'No history yet for this project.'}
                                </Typography>
                            );
                        }
                        return (
                            <Stack spacing={2} sx={{ mt: 1 }}>
                                {filtered.map((applicant, idx) => (
                                    <Paper key={`${applicant.application_type}-${applicant.account_id}-${idx}`} variant="outlined" sx={{ p: 2 }}>
                                        {!selectedHistoryApplicant && (
                                            <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
                                                {applicant.account_label || '—'}
                                                <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                                                    ({applicant.application_type === 'team' ? 'Team' : 'Individual'})
                                                </Typography>
                                            </Typography>
                                        )}
                                        <TableContainer>
                                            <Table size="small">
                                                <TableHead>
                                                    <TableRow>
                                                        <TableCell sx={{ fontWeight: 600 }}>Date &amp; time</TableCell>
                                                        <TableCell sx={{ fontWeight: 600 }}>Event</TableCell>
                                                    </TableRow>
                                                </TableHead>
                                                <TableBody>
                                                    {(applicant.events || []).map((ev, i) => (
                                                        <TableRow key={i}>
                                                            <TableCell>{ev.created_at ? new Date(ev.created_at).toLocaleString() : '—'}</TableCell>
                                                            <TableCell>{ev.event_display || ev.event}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </TableContainer>
                                    </Paper>
                                ))}
                            </Stack>
                        );
                    })()}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => { setHistoryDialogOpen(false); setSelectedHistoryApplicant(null); }}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Answers Dialog */}
            <Dialog
                open={answersDialog.open}
                onClose={() => setAnswersDialog({ open: false, answers: [], applicantName: '' })}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Application Answers ({answersDialog.applicantName})</DialogTitle>
                <DialogContent dividers>
                    <Stack spacing={2}>
                        {answersDialog.answers.map((item, idx) => (
                            <Box key={idx}>
                                <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                                    Q: {item.question}
                                </Typography>
                                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', bgcolor: 'rgba(0,0,0,0.03)', p: 1, borderRadius: 1 }}>
                                    {item.answer || "No answer provided."}
                                </Typography>
                            </Box>
                        ))}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setAnswersDialog({ open: false, answers: [], applicantName: '' })}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>

            <UserProfileDialog
                open={profileDialog.open}
                onClose={() => setProfileDialog({ open: false, userId: null })}
                userId={profileDialog.userId}
            />

            {/* Snackbar for success messages */}
            {snackbarMessage && (
                <Box
                    sx={{
                        position: 'fixed',
                        bottom: 16,
                        right: 16,
                        bgcolor: 'success.main',
                        color: 'white',
                        p: 2,
                        borderRadius: 1,
                        boxShadow: 3
                    }}
                >
                    {snackbarMessage}
                </Box>
            )}
        </Box>
    );
}

