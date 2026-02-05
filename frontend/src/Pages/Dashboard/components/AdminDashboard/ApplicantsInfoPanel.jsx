import React, { useEffect, useState } from 'react';
import { Box, Typography, Chip, Avatar, Stack, CircularProgress, Divider, Paper, Accordion, AccordionSummary, AccordionDetails, IconButton, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import DeleteIcon from '@mui/icons-material/Delete';
import DescriptionIcon from '@mui/icons-material/Description';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import PersonIcon from '@mui/icons-material/Person';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { authFetch } from '../../../Auth/Utilities/authFetch';

export default function ApplicantsInfoPanel({ projectId, readOnly = false }) {
    const [individualApplicants, setIndividualApplicants] = useState([]);
    const [teamApplicants, setTeamApplicants] = useState([]);
    const [loading, setLoading] = useState(true);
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

    const hasIndividuals = individualApplicants.length > 0;
    const hasTeams = teamApplicants.length > 0;

    if (!hasIndividuals && !hasTeams) {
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
            case 'accepted': return 'success';
            case 'rejected': return 'error';
            default: return 'warning';
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case 'accepted': return 'Accepted';
            case 'rejected': return 'Rejected';
            default: return 'Pending';
        }
    };

    const handleDownloadExport = async () => {
        try {
            const res = await authFetch(`/applications/posts/${projectId}/accepted-participants-export/`, { method: 'GET' });
            if (!res.ok) return;
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `participants_project_${projectId}.xlsx`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (e) {
            console.error('Export failed', e);
        }
    };

    return (
        <Box mt={2}>
            {readOnly && (
                <Button
                    variant="outlined"
                    startIcon={<FileDownloadIcon />}
                    onClick={handleDownloadExport}
                    size="small"
                    sx={{ mb: 2, color: '#4caf50', borderColor: '#4caf50', '&:hover': { borderColor: '#66bb6a', bgcolor: 'rgba(76, 175, 80, 0.08)' } }}
                >
                    Download participants Excel
                </Button>
            )}
            {/* Individual Applicants */}
            {hasIndividuals && (
                <Accordion defaultExpanded>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography variant="subtitle2" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <PersonIcon sx={{ fontSize: 18 }} />
                            Individual Applicants ({individualApplicants.length})
                        </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                        <Stack spacing={1}>
                            {individualApplicants.map((applicant) => (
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
                                                <Tooltip title={applicant.status === 'accepted' ? 'Already accepted' : 'Accept'}>
                                                    <span>
                                                        <IconButton
                                                            size="small"
                                                            color="success"
                                                            onClick={() => handleAcceptIndividual(applicant.user_id)}
                                                            disabled={applicant.status === 'accepted'}
                                                            sx={{
                                                                opacity: applicant.status === 'accepted' ? 0.5 : 1,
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
                                                <Tooltip title={applicant.status === 'rejected' ? 'Already rejected' : 'Reject'}>
                                                    <span>
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            onClick={() => handleRejectIndividual(applicant.user_id)}
                                                            disabled={applicant.status === 'rejected'}
                                                            sx={{
                                                                opacity: applicant.status === 'rejected' ? 0.5 : 1,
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
            {hasTeams && (
                <Accordion defaultExpanded>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Typography variant="subtitle2" fontWeight={600}>
                            <EmojiEvents sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#ffd700' }} />
                            Team Applicants ({teamApplicants.length})
                        </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                        <Stack spacing={2}>
                            {teamApplicants.map((teamApp) => (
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
                                                    <Tooltip title={teamApp.status === 'accepted' ? 'Already accepted' : 'Accept Team'}>
                                                        <span>
                                                            <IconButton
                                                                size="small"
                                                                color="success"
                                                                onClick={() => handleAcceptTeam(teamApp.team)}
                                                                disabled={teamApp.status === 'accepted'}
                                                                sx={{
                                                                    opacity: teamApp.status === 'accepted' ? 0.5 : 1,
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
                                                    <Tooltip title={teamApp.status === 'rejected' ? 'Already rejected' : 'Reject Team'}>
                                                        <span>
                                                            <IconButton
                                                                size="small"
                                                                color="error"
                                                                onClick={() => handleRejectTeam(teamApp.team)}
                                                                disabled={teamApp.status === 'rejected'}
                                                                sx={{
                                                                    opacity: teamApp.status === 'rejected' ? 0.5 : 1,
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
                    <strong>Total Applicants:</strong> {individualApplicants.length} individual + {teamApplicants.length} team(s)
                </Typography>
                <br />
                <Typography variant="caption" color="text.secondary">
                    <strong>Total Members:</strong> {
                        individualApplicants.filter(a => a.status === 'accepted').length +
                        teamApplicants.reduce((sum, team) =>
                            team.status === 'accepted' ? sum + (team.team_members?.length || 0) : sum, 0
                        )
                    } accepted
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

