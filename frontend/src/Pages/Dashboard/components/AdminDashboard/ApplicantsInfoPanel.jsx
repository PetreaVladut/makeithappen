import React, { useEffect, useState } from 'react';
import { Box, Typography, Chip, Avatar, Stack, CircularProgress, Divider, Paper, Accordion, AccordionSummary, AccordionDetails, IconButton, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, Button, ToggleButtonGroup, ToggleButton, FormControlLabel, Checkbox, Radio, RadioGroup, FormControl, FormLabel } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import DeleteIcon from '@mui/icons-material/Delete';
import DescriptionIcon from '@mui/icons-material/Description';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import PersonIcon from '@mui/icons-material/Person';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import EmojiEvents from '@mui/icons-material/EmojiEvents';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import { authFetch } from '../../../Auth/Utilities/authFetch';

const STATUS_OPTIONS = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'accepted', label: 'Accepted' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'withdrawn', label: 'Withdrawn' },
];
const EXPORT_STATUSES = ['pending', 'accepted', 'confirmed', 'rejected', 'withdrawn'];

export default function ApplicantsInfoPanel({ projectId, readOnly = false }) {
    const [individualApplicants, setIndividualApplicants] = useState([]);
    const [teamApplicants, setTeamApplicants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusListFilter, setStatusListFilter] = useState('all');
    const [exportDialogOpen, setExportDialogOpen] = useState(false);
    const [exportApplicationType, setExportApplicationType] = useState('all');
    const [exportStatuses, setExportStatuses] = useState([...EXPORT_STATUSES]);
    const [exportLoading, setExportLoading] = useState(false);
    const [deleteDialog, setDeleteDialog] = useState({ open: false, type: null, id: null, name: null });
    const [answersDialog, setAnswersDialog] = useState({ open: false, answers: [], applicantName: '' });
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
            const res = await authFetch(`/applications/posts/${projectId}/accept/${userId}/`, {
                method: 'POST'
            });
            if (res.ok) {
                setSnackbarMessage('Applicant accepted!');
                setTimeout(() => setSnackbarMessage(''), 3000);
                fetchApplicants();
            }
        } catch (err) {
            console.error('Error accepting applicant:', err);
        }
    };

    const handleRejectIndividual = async (userId) => {
        try {
            const res = await authFetch(`/applications/posts/${projectId}/reject/${userId}/`, {
                method: 'POST'
            });
            if (res.ok) {
                setSnackbarMessage('Applicant rejected!');
                setTimeout(() => setSnackbarMessage(''), 3000);
                fetchApplicants();
            }
        } catch (err) {
            console.error('Error rejecting applicant:', err);
        }
    };

    const handleAcceptTeam = async (teamId) => {
        try {
            const res = await authFetch(`/applications/posts/${projectId}/accept-team/${teamId}/`, {
                method: 'POST'
            });
            if (res.ok) {
                setSnackbarMessage('Team accepted!');
                setTimeout(() => setSnackbarMessage(''), 3000);
                fetchApplicants();
            }
        } catch (err) {
            console.error('Error accepting team:', err);
        }
    };

    const handleRejectTeam = async (teamId) => {
        try {
            const res = await authFetch(`/applications/posts/${projectId}/reject-team/${teamId}/`, {
                method: 'POST'
            });
            if (res.ok) {
                setSnackbarMessage('Team rejected!');
                setTimeout(() => setSnackbarMessage(''), 3000);
                fetchApplicants();
            }
        } catch (err) {
            console.error('Error rejecting team:', err);
        }
    };

    const handleDeleteApplication = async () => {
        // Note: You'll need to add a delete endpoint in the backend
        const { type, id } = deleteDialog;
        try {
            const endpoint = type === 'individual'
                ? `/applications/posts/${projectId}/delete-application/${id}/`
                : `/applications/posts/${projectId}/delete-team-application/${id}/`;

            const res = await authFetch(endpoint, { method: 'DELETE' });
            if (res.ok) {
                setSnackbarMessage('Application deleted!');
                setTimeout(() => setSnackbarMessage(''), 3000);
                fetchApplicants();
            }
        } catch (err) {
            console.error('Error deleting application:', err);
        }
        setDeleteDialog({ open: false, type: null, id: null, name: null });
    };

    const handleViewCV = (cvUrl) => {
        if (cvUrl) {
            const baseUrl = import.meta.env.VITE_BACKEND_URL || '';
            window.open(`${baseUrl}${cvUrl}`, '_blank');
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
        <Box mt={2}>
            <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1} sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary" sx={{ mr: 0.5 }}>Show:</Typography>
                <ToggleButtonGroup
                    value={statusListFilter}
                    exclusive
                    onChange={(e, v) => v != null && setStatusListFilter(v)}
                    size="small"
                >
                    {STATUS_OPTIONS.map(opt => (
                        <ToggleButton key={opt.value} value={opt.value} aria-label={opt.label}>
                            {opt.label}
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>
                <Button
                    variant="outlined"
                    startIcon={<FileDownloadIcon />}
                    onClick={() => setExportDialogOpen(true)}
                    size="small"
                    disabled={exportLoading}
                    sx={{ ml: 1, color: '#4caf50', borderColor: '#4caf50', '&:hover': { borderColor: '#66bb6a', bgcolor: 'rgba(76, 175, 80, 0.08)' } }}
                >
                    {exportLoading ? 'Exporting...' : 'Export Excel'}
                </Button>
            </Stack>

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
                    <Button variant="contained" onClick={handleExportFromDialog} disabled={exportLoading} startIcon={<FileDownloadIcon />}>
                        {exportLoading ? 'Exporting...' : 'Export'}
                    </Button>
                </DialogActions>
            </Dialog>
            {/* Individual Applicants */}
            {(hasIndividuals || statusListFilter !== 'all') && (
                <Accordion defaultExpanded>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography variant="subtitle2" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <PersonIcon sx={{ fontSize: 18 }} />
                            Individual Applicants ({filteredIndividuals.length})
                        </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                        <Stack spacing={1}>
                            {filteredIndividuals.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">No applicants match the selected status.</Typography>
                            ) : filteredIndividuals.map((applicant) => (
                                <Paper
                                    key={applicant.id}
                                    variant="outlined"
                                    sx={{ p: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}
                                >
                                    <Avatar sx={{ width: 32, height: 32 }}>
                                        {applicant.username?.charAt(0).toUpperCase()}
                                    </Avatar>
                                    <Box flex={1}>
                                        <Typography variant="body2" fontWeight={500}>
                                            {applicant.numePrenume || applicant.username}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            @{applicant.username} • {applicant.email}
                                        </Typography>
                                    </Box>
                                    <Stack direction="row" spacing={0.5} alignItems="center">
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
                                                                    disabled={applicant.status === 'accepted' || applicant.status === 'confirmed'}
                                                                    sx={{
                                                                        opacity: (applicant.status === 'accepted' || applicant.status === 'confirmed') ? 0.5 : 1,
                                                                        '&.Mui-disabled': {
                                                                            color: 'success.main',
                                                                            opacity: 0.5
                                                                        }
                                                                    }}
                                                                >
                                                                    <CheckCircleIcon fontSize="small" />
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>
                                                        <Tooltip title={applicant.status === 'confirmed' ? 'Confirmed – cannot change' : applicant.status === 'rejected' ? 'Already rejected' : 'Reject'}>
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    color="error"
                                                                    onClick={() => handleRejectIndividual(applicant.user_id)}
                                                                    disabled={applicant.status === 'rejected' || applicant.status === 'confirmed'}
                                                                    sx={{
                                                                        opacity: (applicant.status === 'rejected' || applicant.status === 'confirmed') ? 0.5 : 1,
                                                                        '&.Mui-disabled': {
                                                                            color: 'error.main',
                                                                            opacity: 0.5
                                                                        }
                                                                    }}
                                                                >
                                                                    <CancelIcon fontSize="small" />
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>
                                                    </>
                                                )}
                                                <Tooltip title="Delete Application">
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={() => setDeleteDialog({
                                                            open: true,
                                                            type: 'individual',
                                                            id: applicant.user_id,
                                                            name: applicant.username
                                                        })}
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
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
            {(hasTeams || statusListFilter !== 'all') && (
                <Accordion defaultExpanded>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography variant="subtitle2" fontWeight={600}>
                            <EmojiEvents sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#ffd700' }} />
                            Team Applicants ({filteredTeams.length})
                        </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                        <Stack spacing={2}>
                            {filteredTeams.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">No team applicants match the selected status.</Typography>
                            ) : filteredTeams.map((teamApp) => (
                                <Paper
                                    key={teamApp.id}
                                    variant="outlined"
                                    sx={{ p: 2, bgcolor: 'rgba(25, 118, 210, 0.05)' }}
                                >
                                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                                        <Typography variant="subtitle2" fontWeight={600} color="primary">
                                            {teamApp.team_name}
                                        </Typography>
                                        <Stack direction="row" spacing={0.5} alignItems="center">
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
                                                                        disabled={teamApp.status === 'accepted' || teamApp.status === 'confirmed'}
                                                                        sx={{
                                                                            opacity: (teamApp.status === 'accepted' || teamApp.status === 'confirmed') ? 0.5 : 1,
                                                                            '&.Mui-disabled': {
                                                                                color: 'success.main',
                                                                                opacity: 0.5
                                                                            }
                                                                        }}
                                                                    >
                                                                        <CheckCircleIcon fontSize="small" />
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                            <Tooltip title={teamApp.status === 'confirmed' ? 'Confirmed – cannot change' : teamApp.status === 'rejected' ? 'Already rejected' : 'Reject Team'}>
                                                                <span>
                                                                    <IconButton
                                                                        size="small"
                                                                        color="error"
                                                                        onClick={() => handleRejectTeam(teamApp.team)}
                                                                        disabled={teamApp.status === 'rejected' || teamApp.status === 'confirmed'}
                                                                        sx={{
                                                                            opacity: (teamApp.status === 'rejected' || teamApp.status === 'confirmed') ? 0.5 : 1,
                                                                            '&.Mui-disabled': {
                                                                                color: 'error.main',
                                                                                opacity: 0.5
                                                                            }
                                                                        }}
                                                                    >
                                                                        <CancelIcon fontSize="small" />
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                        </>
                                                    )}
                                                    <Tooltip title="Delete Team Application">
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            onClick={() => setDeleteDialog({
                                                                open: true,
                                                                type: 'team',
                                                                id: teamApp.team,
                                                                name: teamApp.team_name
                                                            })}
                                                        >
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                </>
                                            )}
                                            <Chip
                                                label={getStatusLabel(teamApp.status)}
                                                color={getStatusColor(teamApp.status)}
                                                size="small"
                                            />
                                        </Stack>
                                    </Box>

                                    <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                                        Applied by: {teamApp.applied_by_name} (@{teamApp.applied_by_username})
                                    </Typography>

                                    <Divider sx={{ my: 1 }} />

                                    <Typography variant="caption" fontWeight={600} display="block" mb={1}>
                                        Team Members ({teamApp.team_members?.length || 0}):
                                    </Typography>

                                    <Stack direction="row" spacing={0.5} flexWrap="wrap" gap={0.5}>
                                        {teamApp.team_members?.map((member) => (
                                            <Box key={member.user_id} display="inline-flex" alignItems="center">
                                                <Chip
                                                    avatar={<Avatar sx={{ width: 24, height: 24 }}>{member.username.charAt(0).toUpperCase()}</Avatar>}
                                                    label={
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                            {member.username}
                                                            {member.is_leader && <WorkspacePremiumIcon sx={{ fontSize: 14, color: '#ffd700' }} />}
                                                        </Box>
                                                    }
                                                    size="small"
                                                    variant="outlined"
                                                />
                                                {member.cv && (
                                                    <Tooltip title="View CV">
                                                        <IconButton
                                                            size="small"
                                                            color="primary"
                                                            onClick={() => handleViewCV(member.cv)}
                                                            sx={{ ml: 0.5 }}
                                                        >
                                                            <DescriptionIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                            </Box>
                                        ))}
                                    </Stack>
                                </Paper>
                            ))}
                        </Stack>
                    </AccordionDetails>
                </Accordion>
            )}

            {/* Summary Stats */}
            <Box mt={2} p={1.5} bgcolor="rgba(0,0,0,0.02)" borderRadius={1}>
                <Typography variant="caption" color="text.secondary">
                    <strong>{statusListFilter === 'all' ? 'Total' : 'Filtered'} Applicants:</strong> {filteredIndividuals.length} individual + {filteredTeams.length} team(s)
                </Typography>
                <br />
                <Typography variant="caption" color="text.secondary">
                    <strong>Total (all statuses):</strong> {individualApplicants.length} individual + {teamApplicants.length} team(s)
                </Typography>
            </Box>

            {/* Delete Confirmation Dialog */}
            {!readOnly && (
            <Dialog
                open={deleteDialog.open}
                onClose={() => setDeleteDialog({ open: false, type: null, id: null, name: null })}
            >
                <DialogTitle>Confirm Delete</DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete the application from <strong>{deleteDialog.name}</strong>?
                    </Typography>
                    <Typography variant="caption" color="error" display="block" mt={1}>
                        This action cannot be undone.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialog({ open: false, type: null, id: null, name: null })}>
                        Cancel
                    </Button>
                    <Button onClick={handleDeleteApplication} color="error" variant="contained">
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>
            )}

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

