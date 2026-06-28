import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
    Box,
    Typography,
    CircularProgress,
    Card,
    CardContent,
    Grid,
    Button,
    FormControl,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    FormControlLabel,
    Checkbox,
    Radio,
    RadioGroup,
    Stack,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Chip,
    Paper,
    Autocomplete,
    TextField,
    Tooltip,
    Divider,
    IconButton,
    ToggleButton,
    ToggleButtonGroup,
} from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AssignmentIcon from '@mui/icons-material/Assignment';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import PersonIcon from '@mui/icons-material/Person';
import GroupsIcon from '@mui/icons-material/Groups';
import FolderIcon from '@mui/icons-material/Folder';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CloseIcon from '@mui/icons-material/Close';
import EditIcon from '@mui/icons-material/Edit';
import { authFetch } from '../../Auth/Utilities/authFetch';
import ApplicantsInfoPanel from './AdminDashboard/ApplicantsInfoPanel';
import EditProjectWizard from './postcard/postcardMUI/StepForm/EditProjectWizard.jsx';
import LeadershipResourcesSummary from './postcard/postcardMUI/StepForm/LeadershipResourcesSummary.jsx';
import CallFormsSection from './CallFormsSection.jsx';

const STATUS_OPTIONS = ['pending', 'accepted', 'confirmed', 'rejected', 'withdrawn'];
const CHALLENGE_STATUS_OPTIONS = ['all', 'published', 'pending', 'revision_requested', 'rejected'];

const panelGradient = 'linear-gradient(152deg, rgba(19, 31, 49, 0.98) 0%, rgba(14, 23, 37, 0.98) 58%, rgba(10, 18, 30, 0.98) 100%)';
const panelBorder = '1px solid rgba(255,255,255,0.08)';
const panelShadow = '0 22px 56px rgba(3,10,22,0.5), 0 0 0 1px rgba(255,255,255,0.05)';
const accentBlue = '#56c8ff';
const challengeHeaderBackground = '#0a1220';
const challengeActionButtonGradient = 'linear-gradient(90deg, #064b76 0%, #3daa4a 100%)';
const textPrimary = '#fff';
const textSecondary = 'rgba(255,255,255,0.65)';
const statCardSurface = 'rgba(255,255,255,0.04)';
const statusToggleSelectedBg = 'rgba(86,200,255,0.24)';
const statusRows = [
    { key: 'pending', label: 'Pending', dot: '#ff9800' },
    { key: 'accepted', label: 'Accepted', dot: '#2196f3' },
    { key: 'confirmed', label: 'Confirmed', dot: '#4caf50' },
    { key: 'rejected', label: 'Rejected', dot: '#f44336' },
    { key: 'withdrawn', label: 'Withdrawn', dot: '#78909c' },
];

const getCallProjectStatusMeta = (project) => {
    const status = (project?.status_label || '').toLowerCase();
    if (status === 'published') {
        return {
            key: 'published',
            label: 'Published',
            color: '#81c784',
            background: 'rgba(76,175,80,0.18)',
            border: 'rgba(76,175,80,0.35)',
        };
    }
    if (status === 'rejected') {
        return {
            key: 'rejected',
            label: 'Rejected',
            color: '#ef9a9a',
            background: 'rgba(244,67,54,0.16)',
            border: 'rgba(244,67,54,0.35)',
        };
    }
    if (status === 'revision_requested') {
        return {
            key: 'revision_requested',
            label: 'Revision required',
            color: '#fff3e0',
            background: 'linear-gradient(135deg, rgba(245,124,0,0.95), rgba(211,47,47,0.9))',
            border: 'rgba(255,183,77,0.9)',
        };
    }
    return {
        key: 'pending',
        label: 'Pending review',
        color: '#ffcc80',
        background: 'rgba(255,152,0,0.18)',
        border: 'rgba(255,152,0,0.35)',
    };
};

const getCallProjectOwnerLabel = (project) => {
    if (!project) return 'Unknown owner';
    if (project.posted_by_delegate) {
        const actualPoster = project.actual_poster_name || project.actual_poster_username || 'Unknown delegate';
        const representedOwner = project.posted_on_behalf_of_name || project.numePrenume || project.username || 'Unknown owner';
        return `${actualPoster} on behalf of ${representedOwner}`;
    }
    return project.numePrenume || project.username || 'Unknown owner';
};

const getViewAsRoleLabel = (role) => {
    if (role === 'call_owner') return 'Call owner';
    if (role === 'initiator') return 'Initiator';
    return 'Coordinator';
};

const parseRevisionNote = (note) => {
    const text = (note || '').trim();
    if (!text) return { field: '', suggestion: '' };
    const fieldMatch = text.match(/Field:\s*(.*?)(?:\n|\r|$)/i);
    const suggestionMatch = text.match(/Suggested change:\s*([\s\S]*)/i);
    return {
        field: (fieldMatch?.[1] || '').trim(),
        suggestion: (suggestionMatch?.[1] || text).trim(),
    };
};

const formatRevisionValue = (value) => {
    if (value === null || value === undefined || value === '') return 'Not set';
    if (typeof value === 'string') {
        const decoded = decodeHtmlEntities(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        return decoded || 'Not set';
    }
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (Array.isArray(value)) {
        if (!value.length) return 'Not set';
        return value.map((item) => {
            if (typeof item === 'string') return item;
            if (item && typeof item === 'object') return Object.values(item).filter(Boolean).join(' | ');
            return String(item ?? '');
        }).filter(Boolean).join(' ; ');
    }
    if (typeof value === 'object') {
        return Object.entries(value).map(([key, item]) => `${key}: ${formatRevisionValue(item)}`).join(' | ');
    }
    return String(value);
};

const normalizeRevisionFeedback = (revisionMetadata, note) => {
    const metadata = revisionMetadata && typeof revisionMetadata === 'object' ? revisionMetadata : null;
    const changes = Array.isArray(metadata?.changes) ? metadata.changes.filter((entry) => entry && entry.field) : [];
    const mentions = Array.isArray(metadata?.mentions) ? metadata.mentions.filter(Boolean) : [];
    const comment = typeof metadata?.comment === 'string' ? metadata.comment.trim() : '';
    if (changes.length || mentions.length || comment) {
        return { changes, mentions, comment };
    }
    const legacy = parseRevisionNote(note);
    if (!legacy.field && !legacy.suggestion) return { changes: [], mentions: [], comment: '' };
    return {
        changes: [{ field: 'legacy_note', label: legacy.field || 'Suggested change', before: null, after: legacy.suggestion || note || '' }],
        mentions: [],
        comment: '',
    };
};

const decodeHtmlEntities = (value) => {
    if (!value) return '';
    if (typeof document === 'undefined') return String(value);
    const textarea = document.createElement('textarea');
    textarea.innerHTML = String(value);
    return textarea.value;
};

const normalizeDescriptionHtml = (value) => {
    const decoded = decodeHtmlEntities(value);
    return decoded && decoded.trim() ? decoded : '<em>No description provided.</em>';
};

const getDescriptionPreview = (value) => {
    const decoded = decodeHtmlEntities(value);
    if (!decoded) return '';
    return decoded.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
};

const getChallengeStatusKey = (project) => {
    if (!project) return 'published';

    const normalizedStatus = (project.status_label || project.status || '').toLowerCase().trim();
    if (normalizedStatus.includes('revision') || project.revision_requested) {
        return 'revision_requested';
    }

    if (normalizedStatus === 'rejected' || (!project.enable_disable && !project.isPending)) {
        return 'rejected';
    }

    if (normalizedStatus === 'pending' || normalizedStatus === 'pending review' || project.isPending) {
        return 'pending';
    }

    if (normalizedStatus === 'published' || (project.enable_disable && !project.isPending)) {
        return 'published';
    }

    return 'published';
};

const getChallengeAttentionMeta = (project) => {
    const key = getChallengeStatusKey(project);
    if (key === 'revision_requested') {
        return {
            label: 'REVISION NEEDED',
            dot: '#ffb74d',
            border: 'rgba(255,183,77,0.9)',
            glow: '0 0 0 1px rgba(255,255,255,0.07), 0 12px 30px rgba(245,124,0,0.32)',
            background: 'linear-gradient(135deg, rgba(245,124,0,0.95), rgba(211,47,47,0.9))',
        };
    }
    if (key === 'pending') {
        return {
            label: 'PENDING REVIEW',
            dot: '#ffcc80',
            border: 'rgba(255,152,0,0.6)',
            glow: '0 0 0 1px rgba(255,255,255,0.06), 0 10px 24px rgba(255,152,0,0.2)',
            background: 'rgba(255,152,0,0.24)',
        };
    }
    return null;
};

function RegistrationsProjectPanel({ projectId, projectName, onRefresh, glassDesign }) {
    return (
        <Box sx={{ py: 0.5 }}>
            <ApplicantsInfoPanel projectId={projectId} readOnly={false} onParticipantsChange={onRefresh} glassDesign={glassDesign} />
        </Box>
    );
}

export default function RegistrationsView({ permissions = [] }) {
    const canViewAnyRegistrations = permissions.includes('view_any_registrations');
    const canViewInitiatorDirectory = permissions.includes('view_initiator_directory');
    const canUseViewAs = canViewAnyRegistrations && canViewInitiatorDirectory;

    const [data, setData] = useState({ projects: [], registrations: [], owned_calls: [] });
    const [loading, setLoading] = useState(true);
    const [refreshLoading, setRefreshLoading] = useState(false);
    const [exportDialogOpen, setExportDialogOpen] = useState(false);
    const [exportStatuses, setExportStatuses] = useState([...STATUS_OPTIONS]);
    const [exportType, setExportType] = useState('all');
    const [exportLoading, setExportLoading] = useState(false);
    const [moderationLoadingKey, setModerationLoadingKey] = useState(null);
    const [detailsProject, setDetailsProject] = useState(null);
    const [editProject, setEditProject] = useState(null);
    const [editProjectRevisionMode, setEditProjectRevisionMode] = useState(false);
    const [challengeStatusFilter, setChallengeStatusFilter] = useState('all');

    const [initiators, setInitiators] = useState([]);
    const [viewAsUser, setViewAsUser] = useState(null);
    const [initiatorsLoading, setInitiatorsLoading] = useState(false);

    useEffect(() => {
        if (!canUseViewAs) return;
        setInitiatorsLoading(true);
        authFetch('/applications/initiators-list/', { method: 'GET' })
            .then((res) => res.ok ? res.json() : { initiators: [] })
            .then((json) => setInitiators(json.initiators || []))
            .catch(() => {})
            .finally(() => setInitiatorsLoading(false));
    }, [canUseViewAs]);

    const viewAsParam = viewAsUser ? `?view_as=${viewAsUser.id}` : '';

    const fetchRegistrations = useCallback((setLoadingFn) => {
        setLoadingFn(true);
        const url = `/applications/initiator-registrations/${viewAsParam}`;
        return authFetch(url, { method: 'GET' })
            .then((res) => {
                if (!res.ok) throw new Error('Failed to load');
                return res.json();
            })
            .then((json) => {
                setData({
                    projects: json.projects || [],
                    registrations: json.registrations || [],
                    owned_calls: json.owned_calls || [],
                    total_individual_applications: json.total_individual_applications ?? 0,
                    total_team_applications: json.total_team_applications ?? 0,
                });
            })
            .catch(() => setData({ projects: [], registrations: [], owned_calls: [] }))
            .finally(() => setLoadingFn(false));
    }, [viewAsParam]);

    const openEditDialog = useCallback((project) => {
        if (!project) return;
        setEditProject(project);
        setEditProjectRevisionMode(Boolean(project.can_moderate_post));
    }, []);

    useEffect(() => {
        fetchRegistrations(setLoading);
    }, [fetchRegistrations]);

    const onProjectParticipantsChange = (change) => {
        if (!change || !change.projectId) {
            fetchRegistrations(setRefreshLoading);
            return;
        }

        const { projectId, applicationType, accountId, oldStatus, newStatus } = change;
        setData((prev) => {
            const updatedProjects = (prev.projects || []).map((p) => {
                if (p.id !== projectId) return p;
                const prefix = applicationType === 'individual' ? 'individual_' : 'team_';
                const next = { ...p };
                if (oldStatus) {
                    const fromKey = `${prefix}${oldStatus}`;
                    if (fromKey in next && typeof next[fromKey] === 'number' && next[fromKey] > 0) {
                        next[fromKey] -= 1;
                    }
                }
                const toKey = `${prefix}${newStatus}`;
                if (toKey in next) {
                    next[toKey] = (next[toKey] || 0) + 1;
                }
                return next;
            });

            const updatedRegistrations = (prev.registrations || []).map((r) => {
                if (r.project_id !== projectId) return r;
                if (applicationType === 'individual' && r.user_id === accountId) {
                    return { ...r, Status: newStatus };
                }
                if (applicationType === 'team' && r.team_id === accountId) {
                    return { ...r, Status: newStatus };
                }
                return r;
            });

            return {
                ...prev,
                projects: updatedProjects,
                registrations: updatedRegistrations,
            };
        });
    };

    const stats = useMemo(() => {
        const projs = data.projects || [];
        const regs = data.registrations || [];
        const pendingIndividuals = projs.reduce((s, p) => s + (p.individual_pending || 0), 0);
        const pendingTeams = projs.reduce((s, p) => s + (p.team_pending || 0), 0);
        const acceptedIndividuals = projs.reduce((s, p) => s + (p.individual_accepted || 0), 0);
        const acceptedTeams = projs.reduce((s, p) => s + (p.team_accepted || 0), 0);
        const confirmedIndividuals = projs.reduce((s, p) => s + (p.individual_confirmed || 0), 0);
        const confirmedTeams = projs.reduce((s, p) => s + (p.team_confirmed || 0), 0);
        const rejectedIndividuals = projs.reduce((s, p) => s + (p.individual_rejected || 0), 0);
        const rejectedTeams = projs.reduce((s, p) => s + (p.team_rejected || 0), 0);
        const withdrawnIndividuals = projs.reduce((s, p) => s + (p.individual_withdrawn || 0), 0);
        const withdrawnTeams = projs.reduce((s, p) => s + (p.team_withdrawn || 0), 0);
        return {
            projects: projs.length,
            pending: regs.filter((r) => (r.Status || '').toLowerCase() === 'pending').length,
            accepted: regs.filter((r) => (r.Status || '').toLowerCase() === 'accepted').length,
            confirmed: regs.filter((r) => (r.Status || '').toLowerCase() === 'confirmed').length,
            rejected: regs.filter((r) => (r.Status || '').toLowerCase() === 'rejected').length,
            withdrawn: regs.filter((r) => (r.Status || '').toLowerCase() === 'withdrawn').length,
            pendingIndividuals,
            pendingTeams,
            acceptedIndividuals,
            acceptedTeams,
            confirmedIndividuals,
            confirmedTeams,
            rejectedIndividuals,
            rejectedTeams,
            withdrawnIndividuals,
            withdrawnTeams,
            individual: regs.filter((r) => (r['Application type'] || '').toLowerCase() === 'individual').length,
            team: regs.filter((r) => (r['Application type'] || '').toLowerCase() === 'team').length,
            uniqueTeamPeople: new Set(regs.filter((r) => (r['Application type'] || '').toLowerCase() === 'team').map((r) => r.user_id)).size,
            uniqueTotalPeople: new Set(regs.map((r) => r.user_id).filter(Boolean)).size,
            uniqueConfirmedPeople: new Set(regs.filter((r) => (r.Status || '').toLowerCase() === 'confirmed').map((r) => r.user_id).filter(Boolean)).size,
        };
    }, [data.projects, data.registrations]);

    const handleExport = () => {
        setExportLoading(true);
        const params = new URLSearchParams();
        if (exportType !== 'all') params.set('application_type', exportType);
        if (exportStatuses.length && exportStatuses.length < STATUS_OPTIONS.length) params.set('status', exportStatuses.join(','));
        if (viewAsUser) params.set('view_as', viewAsUser.id);
        const query = params.toString();
        const url = `/applications/initiator-registrations-export/${query ? '?' + query : ''}`;
        authFetch(url, { method: 'GET' })
            .then((res) => {
                if (!res.ok) return res.json().then((err) => Promise.reject(err));
                return res.blob();
            })
            .then((blob) => {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'registrations_all_projects.xlsx';
                a.click();
                URL.revokeObjectURL(a.href);
                setExportDialogOpen(false);
            })
            .catch(() => {})
            .finally(() => setExportLoading(false));
    };

    const handleChallengeModeration = useCallback(async (projectId, action) => {
        const key = `${projectId}:${action}`;
        setModerationLoadingKey(key);
        try {
            const response = await authFetch(`/posts/${projectId}/${action}/`, { method: 'POST' });
            if (!response.ok) {
                throw new Error(`Failed to ${action} project ${projectId}`);
            }
            await fetchRegistrations(setRefreshLoading);
        } catch (error) {
            console.error('Challenge moderation failed:', error);
        } finally {
            setModerationLoadingKey(null);
        }
    }, [fetchRegistrations]);

    const totalTeams = data.total_team_applications ?? 0;
    const totalIndividuals = data.total_individual_applications ?? 0;
    const totalPeopleInTeams = stats.uniqueTeamPeople;
    const ownedCalls = data.owned_calls || [];

    const challengeStatusShowcase = useMemo(() => {
        const allChallenges = [
            ...ownedCalls.flatMap((call) => Array.isArray(call.projects) ? call.projects : []),
            ...(data.projects || []),
        ];

        return allChallenges.reduce((acc, project) => {
            const key = getChallengeStatusKey(project);
            acc[key] = (acc[key] || 0) + 1;
            acc.total += 1;
            return acc;
        }, {
            total: 0,
            published: 0,
            pending: 0,
            revision_requested: 0,
            rejected: 0,
        });
    }, [ownedCalls, data.projects]);

    const sortedFilteredOwnedCalls = useMemo(() => {
        const challengeOrder = { revision_requested: 4, pending: 3, published: 2, rejected: 1 };

        return ownedCalls
            .map((call) => {
                const projects = Array.isArray(call.projects) ? [...call.projects] : [];

                const filtered = challengeStatusFilter === 'all'
                    ? projects
                    : projects.filter((project) => getChallengeStatusKey(project) === challengeStatusFilter);

                filtered.sort((left, right) => {
                    const leftStatus = getChallengeStatusKey(left);
                    const rightStatus = getChallengeStatusKey(right);
                    const statusDelta = (challengeOrder[rightStatus] || 0) - (challengeOrder[leftStatus] || 0);
                    if (statusDelta !== 0) return statusDelta;

                    const leftDate = left?.created_at ? new Date(left.created_at).getTime() : 0;
                    const rightDate = right?.created_at ? new Date(right.created_at).getTime() : 0;
                    return rightDate - leftDate;
                });

                return {
                    ...call,
                    projects: filtered,
                };
            })
            .filter((call) => challengeStatusFilter === 'all' || (call.projects && call.projects.length > 0));
    }, [ownedCalls, challengeStatusFilter]);

    const sortedFilteredManagedProjects = useMemo(() => {
        const challengeOrder = { revision_requested: 4, pending: 3, published: 2, rejected: 1 };
        const source = Array.isArray(data.projects) ? [...data.projects] : [];

        const filtered = challengeStatusFilter === 'all'
            ? source
            : source.filter((project) => getChallengeStatusKey(project) === challengeStatusFilter);

        filtered.sort((left, right) => {
            const leftStatus = getChallengeStatusKey(left);
            const rightStatus = getChallengeStatusKey(right);
            const statusDelta = (challengeOrder[rightStatus] || 0) - (challengeOrder[leftStatus] || 0);
            if (statusDelta !== 0) return statusDelta;

            const leftDate = left?.created_at ? new Date(left.created_at).getTime() : 0;
            const rightDate = right?.created_at ? new Date(right.created_at).getTime() : 0;
            return rightDate - leftDate;
        });

        return filtered;
    }, [data.projects, challengeStatusFilter]);

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={320}>
                <CircularProgress sx={{ color: accentBlue }} />
            </Box>
        );
    }

    return (
        <Box sx={{ width: '100%', px: { xs: 1.5, sm: 2 }, py: 2 }}>
            {/* Header + stats panel — Report a problem style */}
            <Paper
                elevation={0}
                sx={{
                    p: { xs: 1.5, sm: 2.5 },
                    mb: 3,
                    borderRadius: 3,
                    background: panelGradient,
                    backdropFilter: 'blur(20px)',
                    boxShadow: panelShadow,
                    border: panelBorder,
                    position: 'relative',
                    overflow: 'hidden',
                    '&::before': {
                        content: '""',
                        position: 'absolute',
                        inset: 0,
                        pointerEvents: 'none',
                        background: 'radial-gradient(100% 80% at 100% 0%, rgba(86,200,255,0.15) 0%, rgba(86,200,255,0) 65%)',
                    },
                }}
            >
                <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" gap={2} sx={{ mb: 2 }}>
                    <Stack direction="row" alignItems="center" gap={1.5}     sx={{
      flex: 1,
      minWidth: 0,
    }}>
                        <AssignmentIcon sx={{ color: accentBlue, fontSize: 32 }} />
                        <Box>
                            <Typography variant="h6" fontWeight={600} sx={{ color: textPrimary }}>
                                Registrations
                            </Typography>
                            <Typography variant="body2" sx={{ color: textSecondary }}>
                                Review published projects you manage, plus the calls you own and the challenges submitted under them.
                            </Typography>
                        </Box>
                    </Stack>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
                        <Button
                            variant="contained"
                            startIcon={<FileDownloadIcon />}
                            onClick={() => setExportDialogOpen(true)}
                            sx={{
                                width: { xs: '100%', sm: 'auto' },
                                flexShrink: 0,
                                textTransform: 'none',
                                borderRadius: 2,
                                px: 2.5,
                                boxShadow: '0 4px 14px rgba(33, 150, 243, 0.35)',
                                '&:hover': { boxShadow: '0 6px 20px rgba(33, 150, 243, 0.4)' },
                            }}
                        >
                            Export all (Excel)
                        </Button>
                    </Stack>
                </Stack>

                {canUseViewAs && (
                    <Box sx={{ mb: 2, p: { xs: 1, sm: 1.5 }, borderRadius: 2, border: '1px solid rgba(33,150,243,0.2)', bgcolor: 'rgba(33,150,243,0.05)' }}>
                        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} gap={1}>
                            <Stack direction="row" alignItems="center" gap={1}>
                                <VisibilityIcon sx={{ color: accentBlue, fontSize: 20 }} />
                                <Typography variant="body2" fontWeight={500} sx={{ color: textSecondary, whiteSpace: 'nowrap' }}>
                                    View as:
                                </Typography>
                            </Stack>
                            <Autocomplete
                                size="small"
                                options={initiators}
                                getOptionLabel={(opt) => `${opt.name} (${opt.email})`}
                                value={viewAsUser}
                                onChange={(_, newVal) => setViewAsUser(newVal)}
                                loading={initiatorsLoading}
                                isOptionEqualToValue={(opt, val) => opt.id === val.id}
                                sx={{
                                    flex: 1, minWidth: 0, maxWidth: { sm: 450 },
                                    '& .MuiAutocomplete-endAdornment': { right: 10, top: '50%', transform: 'translateY(-50%)' },
                                    '& .MuiAutocomplete-popupIndicator': { color: textSecondary, bgcolor: 'transparent !important', border: 'none', boxShadow: 'none', p: 0.25, '&:hover': { color: textPrimary } },
                                    '& .MuiAutocomplete-clearIndicator': { color: textSecondary, bgcolor: 'transparent !important', border: 'none', boxShadow: 'none', p: 0.25, '&:hover': { color: textPrimary } },
                                    '& .MuiIconButton-root': { bgcolor: 'transparent !important', border: 'none !important', boxShadow: 'none !important' },
                                }}
                                renderInput={(params) => (
                                    <TextField
                                        {...params}
                                        placeholder="Select an initiator or call owner…"
                                        variant="outlined"
                                        sx={{
                                            '& .MuiOutlinedInput-root': {
                                                color: textPrimary,
                                                pr: '36px !important',
                                                '& fieldset': { borderColor: 'rgba(255,255,255,0.15)' },
                                                '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                                                '&.Mui-focused fieldset': { borderColor: accentBlue },
                                            },
                                            '& .MuiInputBase-input::placeholder': { color: textSecondary, opacity: 1 },
                                        }}
                                    />
                                )}
                                renderOption={(props, opt) => (
                                    <li {...props} key={opt.id}>
                                        <Box>
                                            <Typography variant="body2" fontWeight={500}>{opt.name}</Typography>
                                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                {opt.email} • {getViewAsRoleLabel(opt.role)}
                                            </Typography>
                                        </Box>
                                    </li>
                                )}
                            />
                            {viewAsUser && (
                                <Chip
                                    label={`Viewing as: ${viewAsUser.name}`}
                                    size="small"
                                    onDelete={() => setViewAsUser(null)}
                                    sx={{ bgcolor: 'rgba(33,150,243,0.15)', color: '#90caf9', '& .MuiChip-deleteIcon': { color: 'rgba(144,202,249,0.6)', '&:hover': { color: '#90caf9' } } }}
                                />
                            )}
                        </Stack>
                    </Box>
                )}

                <Box
                    sx={{
                        mb: 2,
                        p: { xs: 1, sm: 1.5 },
                        borderRadius: 2,
                        border: '1px solid rgba(255,255,255,0.12)',
                        bgcolor: 'rgba(255,255,255,0.03)',
                    }}
                >
                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
                        <Stack spacing={0.5}>
                            <Typography variant="body2" sx={{ color: textPrimary, fontWeight: 600 }}>
                                Challenge status
                            </Typography>
                            <Typography variant="caption" sx={{ color: textSecondary }}>
                                Sort challenges by moderation status.
                            </Typography>
                        </Stack>

                        <ToggleButtonGroup
                            value={challengeStatusFilter}
                            exclusive
                            onChange={(_, value) => value && setChallengeStatusFilter(value)}
                            size="small"
                            sx={{
                                '& .MuiToggleButton-root': {
                                    textTransform: 'none',
                                    color: textSecondary,
                                    borderColor: 'rgba(255,255,255,0.18)',
                                    fontWeight: 600,
                                    px: { xs: 1, sm: 1.3 },
                                },
                                '& .MuiToggleButton-root.Mui-selected': {
                                    color: textPrimary,
                                    bgcolor: statusToggleSelectedBg,
                                    borderColor: 'rgba(86,200,255,0.55)',
                                },
                            }}
                        >
                            {CHALLENGE_STATUS_OPTIONS.map((option) => {
                                const countsByStatus = {
                                    all: challengeStatusShowcase.total,
                                    published: challengeStatusShowcase.published,
                                    pending: challengeStatusShowcase.pending,
                                    revision_requested: challengeStatusShowcase.revision_requested,
                                    rejected: challengeStatusShowcase.rejected,
                                };
                                const optionLabel = option === 'all'
                                    ? 'All'
                                    : option === 'revision_requested'
                                        ? 'Revision'
                                        : option.charAt(0).toUpperCase() + option.slice(1);
                                return (
                                <ToggleButton key={option} value={option}>
                                    <Stack direction="row" spacing={0.75} alignItems="center">
                                        <Box component="span">{optionLabel}</Box>
                                        <Box
                                            component="span"
                                            sx={{
                                                minWidth: 22,
                                                height: 20,
                                                px: 0.6,
                                                borderRadius: 999,
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '0.72rem',
                                                fontWeight: 700,
                                                bgcolor: 'rgba(255,255,255,0.14)',
                                                color: textPrimary,
                                            }}
                                        >
                                            {countsByStatus[option] || 0}
                                        </Box>
                                    </Stack>
                                </ToggleButton>
                                );
                            })}
                        </ToggleButtonGroup>
                    </Stack>
                </Box>

                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                    {/* Individual applicants */}
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box
                            sx={{
                                borderRadius: 2,
                                border: '1px solid rgba(86,200,255,0.28)',
                                bgcolor: statCardSurface,
                                p: 2,
                                height: '100%',
                                transition: 'transform 0.2s ease, border-color 0.2s ease',
                                '&:hover': {
                                    transform: 'translateY(-2px)',
                                    borderColor: 'rgba(86,200,255,0.45)',
                                },
                            }}
                        >
                            <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}>
                                <PersonIcon sx={{ color: '#8fe9ff', fontSize: 22 }} />
                                <Typography variant="subtitle2" fontWeight={600} sx={{ color: textPrimary }}>Individual applicants</Typography>
                                <Typography variant="h5" fontWeight={700} sx={{ color: '#8fe9ff', ml: 'auto' }}>{totalIndividuals}</Typography>
                            </Stack>
                            <Stack spacing={0.5}>
                                {statusRows.map(({ key, label, dot }) => (
                                    <Stack key={key} direction="row" alignItems="center" sx={{ px: 0.5 }}>
                                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: dot, mr: 1, flexShrink: 0 }} />
                                        <Typography variant="caption" sx={{ color: textSecondary, flex: 1 }}>{label}</Typography>
                                        <Typography variant="body2" fontWeight={600} sx={{ color: textPrimary }}>{stats[`${key}Individuals`]}</Typography>
                                    </Stack>
                                ))}
                            </Stack>
                        </Box>
                    </Box>

                    {/* Team applicants */}
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box
                            sx={{
                                borderRadius: 2,
                                border: '1px solid rgba(129,199,132,0.28)',
                                bgcolor: statCardSurface,
                                p: 2,
                                height: '100%',
                                transition: 'transform 0.2s ease, border-color 0.2s ease',
                                '&:hover': {
                                    transform: 'translateY(-2px)',
                                    borderColor: 'rgba(129,199,132,0.45)',
                                },
                            }}
                        >
                            <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 0.5 }}>
                                <GroupsIcon sx={{ color: '#9be7a2', fontSize: 22 }} />
                                <Typography variant="subtitle2" fontWeight={600} sx={{ color: textPrimary }}>Team applicants</Typography>
                                <Typography variant="h5" fontWeight={700} sx={{ color: '#9be7a2', ml: 'auto' }}>{totalTeams}</Typography>
                            </Stack>
                            <Typography variant="caption" sx={{ color: textSecondary, display: 'block', mb: 1.5 }}>
                                {totalPeopleInTeams} {totalPeopleInTeams === 1 ? 'person' : 'people'} total across all teams
                            </Typography>
                            <Stack spacing={0.5}>
                                {statusRows.map(({ key, label, dot }) => (
                                    <Stack key={key} direction="row" alignItems="center" sx={{ px: 0.5 }}>
                                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: dot, mr: 1, flexShrink: 0 }} />
                                        <Typography variant="caption" sx={{ color: textSecondary, flex: 1 }}>{label}</Typography>
                                        <Typography variant="body2" fontWeight={600} sx={{ color: textPrimary }}>{stats[`${key}Teams`]}</Typography>
                                    </Stack>
                                ))}
                            </Stack>
                        </Box>
                    </Box>

                    {/* Combined overview */}
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box
                            sx={{
                                borderRadius: 2,
                                border: '1px solid rgba(255,255,255,0.16)',
                                bgcolor: statCardSurface,
                                p: 2,
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                transition: 'transform 0.2s ease, border-color 0.2s ease',
                                '&:hover': {
                                    transform: 'translateY(-2px)',
                                    borderColor: 'rgba(255,255,255,0.28)',
                                },
                            }}
                        >
                            <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}>
                                <FolderIcon sx={{ color: '#64b5f6', fontSize: 22 }} />
                                <Typography variant="subtitle2" fontWeight={600} sx={{ color: textPrimary }}>Overview</Typography>
                            </Stack>

                            <Stack spacing={1} sx={{ flex: 1 }}>
                                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 0.5 }}>
                                    <Typography variant="caption" sx={{ color: textSecondary }}>Projects</Typography>
                                    <Typography variant="body2" fontWeight={700} sx={{ color: '#64b5f6' }}>{stats.projects}</Typography>
                                </Stack>
                                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 0.5 }}>
                                    <Typography variant="caption" sx={{ color: textSecondary }}>Total registrations</Typography>
                                    <Typography variant="body2" fontWeight={700} sx={{ color: textPrimary }}>{totalIndividuals + totalTeams}</Typography>
                                </Stack>
                                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 0.5 }}>
                                    <Typography variant="caption" sx={{ color: textSecondary }}>Unique people</Typography>
                                    <Typography variant="body2" fontWeight={700} sx={{ color: textPrimary }}>{stats.uniqueTotalPeople}</Typography>
                                </Stack>

                                <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.08)', pt: 1, mt: 'auto' }}>
                                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 0.5, mb: 0.5 }}>
                                        <Typography variant="caption" sx={{ color: '#81c784' }}>Confirmed people</Typography>
                                        <Typography variant="body2" fontWeight={700} sx={{ color: '#81c784' }}>{stats.uniqueConfirmedPeople}</Typography>
                                    </Stack>
                                    {stats.uniqueTotalPeople > 0 && (
                                        <Box sx={{ mx: 0.5, height: 6, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                                            <Box sx={{ height: '100%', borderRadius: 3, bgcolor: '#4caf50', width: `${Math.round((stats.uniqueConfirmedPeople / stats.uniqueTotalPeople) * 100)}%`, transition: 'width 0.3s ease' }} />
                                        </Box>
                                    )}
                                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', mt: 0.5, px: 0.5, fontSize: '0.65rem' }}>
                                        Withdrawn includes auto-withdrawn (accepted elsewhere)
                                    </Typography>
                                </Box>
                            </Stack>
                        </Box>
                    </Box>
                </Stack>
            </Paper>

            {sortedFilteredOwnedCalls.length > 0 && (
                <>
                    <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5, display: 'block', color: textSecondary }}>
                        Calls you own
                    </Typography>
                    <Stack spacing={1.5} sx={{ mb: 3 }}>
                        {sortedFilteredOwnedCalls.map((call) => (
                            <Accordion
                                key={`call-${call.id}`}
                                disableGutters
                                sx={{
                                    borderRadius: 2,
                                    '&:before': { display: 'none' },
                                    overflow: 'hidden',
                                    background: panelGradient,
                                    border: panelBorder,
                                    boxShadow: '0 8px 32px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05)',
                                    '&.Mui-expanded': { my: 0, mt: 0 },
                                    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                                    '&:hover': {
                                        borderColor: 'rgba(86,200,255,0.35)',
                                        boxShadow: '0 10px 36px rgba(0,0,0,0.34), 0 0 0 1px rgba(86,200,255,0.22)',
                                    },
                                }}
                                TransitionProps={{ unmountOnExit: true }}
                            >
                                <AccordionSummary
                                    expandIcon={<ExpandMoreIcon sx={{ color: textSecondary }} />}
                                    sx={{
                                        minHeight: { xs: 'auto', md: 56 },
                                        bgcolor: 'rgba(255,255,255,0.04)',
                                        borderBottom: '1px solid rgba(255,255,255,0.06)',
                                        px: { xs: 1.5, md: 2 },
                                        '& .MuiAccordionSummary-content': {
                                            my: { xs: 1, md: 1.5 },
                                            flexDirection: { xs: 'column', md: 'row' },
                                            alignItems: { xs: 'flex-start', md: 'center' },
                                            justifyContent: 'space-between',
                                            width: '100%',
                                            minWidth: 0,
                                            gap: { xs: 1, md: 2 },
                                        },
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" gap={1} sx={{ minWidth: 0, flex: 1 }}>
                                        <FolderIcon sx={{ color: '#64b5f6', fontSize: 20 }} />
                                        <Box sx={{ minWidth: 0 }}>
                                            <Typography fontWeight={600} sx={{ color: textPrimary, lineHeight: 1.3 }} variant="subtitle1">
                                                {call.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: textSecondary }}>
                                                {call.project_count || 0} challenge{call.project_count === 1 ? '' : 's'} linked to this call
                                            </Typography>
                                        </Box>
                                    </Stack>
                                    <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                                        <Chip label={`Pending ${call.pending_project_count || 0}`} size="small" sx={{ bgcolor: 'rgba(255,152,0,0.18)', color: '#ffcc80', border: '1px solid rgba(255,152,0,0.35)' }} />
                                        <Chip label={`Published ${call.published_project_count || 0}`} size="small" sx={{ bgcolor: 'rgba(76,175,80,0.18)', color: '#81c784', border: '1px solid rgba(76,175,80,0.35)' }} />
                                        <Chip label={`Rejected ${call.rejected_project_count || 0}`} size="small" sx={{ bgcolor: 'rgba(244,67,54,0.16)', color: '#ef9a9a', border: '1px solid rgba(244,67,54,0.35)' }} />
                                    </Stack>
                                </AccordionSummary>
                                <AccordionDetails sx={{ pt: 2, pb: 2, px: { xs: 1, md: 2 }, bgcolor: 'rgba(0,0,0,0.2)' }}>
                                    {call.projects?.length ? (
                                        <Stack spacing={1.25}>
                                            {call.projects.map((project) => {
                                                const statusMeta = getCallProjectStatusMeta(project);
                                                const attentionMeta = getChallengeAttentionMeta(project);
                                                const revisionFeedback = normalizeRevisionFeedback(project.revision_metadata, project.revision_note);
                                                const canEditProject = Boolean(project.can_edit_post || project.can_moderate_post);
                                                const publishBusy = moderationLoadingKey === `${project.id}:accept`;
                                                const rejectBusy = moderationLoadingKey === `${project.id}:reject`;
                                                return (
                                                    <Card
                                                        key={project.id}
                                                        elevation={0}
                                                        sx={{
                                                            borderRadius: 2,
                                                            background: 'rgba(255,255,255,0.04)',
                                                            border: attentionMeta ? `1px solid ${attentionMeta.border}` : '1px solid rgba(255,255,255,0.08)',
                                                            boxShadow: 'none',
                                                            transition: 'transform 0.18s ease, border-color 0.18s ease',
                                                            '&:hover': {
                                                                transform: 'translateY(-1px)',
                                                                borderColor: attentionMeta ? attentionMeta.border : 'rgba(255,255,255,0.2)',
                                                            },
                                                        }}
                                                    >
                                                        <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                                                            <Box
                                                                sx={{
                                                                    px: { xs: 1.5, md: 2 },
                                                                    py: { xs: 1.25, md: 1.5 },
                                                                    background: challengeHeaderBackground,
                                                                    borderBottom: '1px solid rgba(255,255,255,0.08)',
                                                                }}
                                                            >
                                                                <Stack
                                                                    direction={{ xs: 'column', lg: 'row' }}
                                                                    alignItems={{ xs: 'flex-start', lg: 'center' }}
                                                                    justifyContent="space-between"
                                                                    gap={1.25}
                                                                >
                                                                    <Box sx={{ minWidth: 0, flex: 1 }}>
                                                                        <Typography variant="subtitle1" fontWeight={700} sx={{ color: textPrimary, lineHeight: 1.25 }}>
                                                                            {project.nume || `Project #${project.id}`}
                                                                        </Typography>
                                                                        <Typography variant="caption" sx={{ color: textSecondary, display: 'block', mt: 0.35 }}>
                                                                            Submitted by {getCallProjectOwnerLabel(project)}
                                                                        </Typography>
                                                                    </Box>
                                                                    <Stack
                                                                        direction="row"
                                                                        spacing={1}
                                                                        alignItems="center"
                                                                        justifyContent="flex-end"
                                                                        flexWrap="wrap"
                                                                        useFlexGap
                                                                        sx={{ width: { xs: '100%', lg: 'auto' } }}
                                                                    >
                                                                        {attentionMeta && (
                                                                            <Chip
                                                                                size="small"
                                                                                label={attentionMeta.label}
                                                                                sx={{
                                                                                    color: '#fff',
                                                                                    bgcolor: attentionMeta.background,
                                                                                    border: `1px solid ${attentionMeta.border}`,
                                                                                    fontWeight: 800,
                                                                                    letterSpacing: 0.35,
                                                                                    boxShadow: attentionMeta.glow,
                                                                                }}
                                                                            />
                                                                        )}
                                                                        <Chip
                                                                            label={statusMeta.label}
                                                                            size="small"
                                                                            sx={{
                                                                                color: statusMeta.color,
                                                                                bgcolor: statusMeta.background,
                                                                                border: `1px solid ${statusMeta.border}`,
                                                                                fontWeight: 800,
                                                                                textTransform: 'uppercase',
                                                                                letterSpacing: 0.4,
                                                                                boxShadow: statusMeta.key === 'revision_requested' ? '0 0 0 1px rgba(255,255,255,0.06), 0 6px 16px rgba(245,124,0,0.24)' : 'none',
                                                                            }}
                                                                        />
                                                                        <Stack direction="row" spacing={1} flexWrap="wrap" justifyContent="flex-end" useFlexGap>
                                                                            <Button
                                                                                size="small"
                                                                                variant="contained"
                                                                                disableElevation
                                                                                startIcon={<VisibilityIcon sx={{ fontSize: 18 }} />}
                                                                                onClick={() => setDetailsProject(project)}
                                                                                sx={{
                                                                                    textTransform: 'none',
                                                                                    color: '#fff',
                                                                                    backgroundImage: challengeActionButtonGradient,
                                                                                    boxShadow: '0 8px 20px rgba(6, 75, 118, 0.22)',
                                                                                    '&:hover': {
                                                                                        backgroundImage: challengeActionButtonGradient,
                                                                                        boxShadow: '0 10px 24px rgba(6, 75, 118, 0.28)',
                                                                                    },
                                                                                }}
                                                                            >
                                                                                Details
                                                                            </Button>
                                                                            {canEditProject ? (
                                                                                <>
                                                                                    <Button
                                                                                        size="small"
                                                                                        variant="contained"
                                                                                        disableElevation
                                                                                        startIcon={<EditIcon sx={{ fontSize: 18 }} />}
                                                                                        onClick={() => openEditDialog(project)}
                                                                                        disabled={moderationLoadingKey != null}
                                                                                        sx={{
                                                                                            textTransform: 'none',
                                                                                            color: '#fff',
                                                                                            backgroundImage: challengeActionButtonGradient,
                                                                                            boxShadow: '0 8px 20px rgba(6, 75, 118, 0.22)',
                                                                                            '&:hover': {
                                                                                                backgroundImage: challengeActionButtonGradient,
                                                                                                boxShadow: '0 10px 24px rgba(6, 75, 118, 0.28)',
                                                                                            },
                                                                                            '&.Mui-disabled': {
                                                                                                color: 'rgba(255,255,255,0.65)',
                                                                                            },
                                                                                        }}
                                                                                    >
                                                                                        {project.can_moderate_post ? 'Edit & send back' : 'Edit challenge'}
                                                                                    </Button>
                                                                                    {project.can_moderate_post && statusMeta.key !== 'published' && (
                                                                                        <Button
                                                                                            size="small"
                                                                                            variant="contained"
                                                                                            disableElevation
                                                                                            onClick={() => handleChallengeModeration(project.id, 'accept')}
                                                                                            disabled={publishBusy || moderationLoadingKey != null}
                                                                                            sx={{
                                                                                                textTransform: 'none',
                                                                                                color: '#fff',
                                                                                                backgroundImage: challengeActionButtonGradient,
                                                                                                boxShadow: '0 8px 20px rgba(6, 75, 118, 0.22)',
                                                                                                '&:hover': {
                                                                                                    backgroundImage: challengeActionButtonGradient,
                                                                                                    boxShadow: '0 10px 24px rgba(6, 75, 118, 0.28)',
                                                                                                },
                                                                                                '&.Mui-disabled': {
                                                                                                    color: 'rgba(255,255,255,0.65)',
                                                                                                },
                                                                                            }}
                                                                                        >
                                                                                            {publishBusy ? 'Publishing…' : 'Accept'}
                                                                                        </Button>
                                                                                    )}
                                                                                    {project.can_moderate_post && (
                                                                                        <Button
                                                                                            size="small"
                                                                                            variant="contained"
                                                                                            disableElevation
                                                                                            onClick={() => handleChallengeModeration(project.id, 'reject')}
                                                                                            disabled={statusMeta.key === 'rejected' || rejectBusy || moderationLoadingKey != null}
                                                                                            sx={{
                                                                                                textTransform: 'none',
                                                                                                color: '#fff',
                                                                                                backgroundImage: challengeActionButtonGradient,
                                                                                                boxShadow: '0 8px 20px rgba(6, 75, 118, 0.22)',
                                                                                                '&:hover': {
                                                                                                    backgroundImage: challengeActionButtonGradient,
                                                                                                    boxShadow: '0 10px 24px rgba(6, 75, 118, 0.28)',
                                                                                                },
                                                                                                '&.Mui-disabled': {
                                                                                                    color: 'rgba(255,255,255,0.65)',
                                                                                                },
                                                                                            }}
                                                                                        >
                                                                                            {rejectBusy ? 'Rejecting…' : 'Reject'}
                                                                                        </Button>
                                                                                    )}
                                                                                </>
                                                                            ) : (
                                                                                <Typography variant="caption" sx={{ color: textSecondary, alignSelf: 'center', ml: 0.5 }}>
                                                                                    Read-only
                                                                                </Typography>
                                                                            )}
                                                                        </Stack>
                                                                    </Stack>
                                                                </Stack>
                                                            </Box>

                                                            {project.revision_requested && (revisionFeedback.comment || revisionFeedback.mentions.length > 0 || revisionFeedback.changes.length > 0) && (
                                                                <Box sx={{ px: { xs: 1.5, md: 2 }, py: 1.25, borderBottom: '1px solid rgba(255,255,255,0.08)', bgcolor: 'rgba(255,183,77,0.1)' }}>
                                                                    <Typography variant="caption" sx={{ color: '#ffe0b2', fontWeight: 700, letterSpacing: 0.3, display: 'block', mb: 0.75 }}>
                                                                        Revision guidance sent to initiator
                                                                    </Typography>
                                                                    {revisionFeedback.mentions.length > 0 && (
                                                                        <Stack direction="row" spacing={0.6} useFlexGap flexWrap="wrap" sx={{ mb: 0.85 }}>
                                                                            {revisionFeedback.mentions.map((mention) => (
                                                                                <Chip key={mention} label={mention} size="small" sx={{ color: '#fff3e0', bgcolor: 'rgba(255,183,77,0.18)', border: '1px solid rgba(255,183,77,0.35)' }} />
                                                                            ))}
                                                                        </Stack>
                                                                    )}
                                                                    {revisionFeedback.comment && (
                                                                        <Typography variant="body2" sx={{ color: textPrimary, whiteSpace: 'pre-wrap', mb: revisionFeedback.changes.length ? 0.9 : 0 }}>
                                                                            {revisionFeedback.comment}
                                                                        </Typography>
                                                                    )}
                                                                    {revisionFeedback.changes.length > 0 && (
                                                                        <Stack spacing={0.6}>
                                                                            {revisionFeedback.changes.map((change, index) => (
                                                                                <Typography key={`${change.field}-${index}`} variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                                                                                    • <strong style={{ color: '#ffecb3' }}>{change.label || change.field}</strong>: {formatRevisionValue(change.before)} → {formatRevisionValue(change.after)}
                                                                                </Typography>
                                                                            ))}
                                                                        </Stack>
                                                                    )}
                                                                </Box>
                                                            )}

                                                            <Stack spacing={1.25} sx={{ px: { xs: 1.5, md: 2 }, py: { xs: 1.5, md: 2 }, bgcolor: 'rgba(0,0,0,0.2)' }}>
                                                                <Typography variant="body2" sx={{ color: textSecondary, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                                    {getDescriptionPreview(project.descriere) || 'No description available.'}
                                                                </Typography>

                                                                <Typography variant="caption" sx={{ color: textSecondary }}>
                                                                    {project.data_inceput} to {project.data_final} • Team {project.nr_de_utilizatori || 0}/{project.nr_max_de_utilizatori || 0}
                                                                </Typography>
                                                            </Stack>
                                                        </CardContent>
                                                    </Card>
                                                );
                                            })}
                                        </Stack>
                                    ) : (
                                        <Typography variant="body2" sx={{ color: textSecondary }}>
                                            No challenges have been submitted under this call yet.
                                        </Typography>
                                    )}
                                </AccordionDetails>
                            </Accordion>
                        ))}
                    </Stack>
                </>
            )}

            <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5, display: 'block', color: textSecondary }}>
                Published projects you manage
            </Typography>
            {sortedFilteredManagedProjects.length === 0 ? (
                <Paper
                    elevation={0}
                    sx={{
                        p: 3,
                        textAlign: 'center',
                        borderRadius: 3,
                        background: panelGradient,
                        border: panelBorder,
                        boxShadow: panelShadow,
                    }}
                >
                    <Typography variant="body2" sx={{ color: textSecondary }}>No published projects that you manage directly.</Typography>
                </Paper>
            ) : (
                <Stack spacing={1.5}>
                    {sortedFilteredManagedProjects.map((p) => (
                        (() => {
                            const attentionMeta = getChallengeAttentionMeta(p);
                            const statusMeta = getCallProjectStatusMeta(p);
                            const revisionFeedback = normalizeRevisionFeedback(p.revision_metadata, p.revision_note);
                            const showInitiatorRevisionFeedback = !p.can_moderate_post && p.revision_requested && (revisionFeedback.comment || revisionFeedback.mentions.length > 0 || revisionFeedback.changes.length > 0);
                            return (
                        <Accordion
                            key={p.id}
                            disableGutters
                            sx={{
                                borderRadius: 2,
                                '&:before': { display: 'none' },
                                overflow: 'hidden',
                                background: panelGradient,
                                border: attentionMeta ? `1px solid ${attentionMeta.border}` : panelBorder,
                                boxShadow: attentionMeta ? attentionMeta.glow : '0 8px 32px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05)',
                                '&.Mui-expanded': { my: 0, mt: 0 },
                                transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                                '&:hover': {
                                    borderColor: attentionMeta ? attentionMeta.border : 'rgba(86,200,255,0.35)',
                                    boxShadow: attentionMeta ? attentionMeta.glow : '0 10px 36px rgba(0,0,0,0.34), 0 0 0 1px rgba(86,200,255,0.22)',
                                },
                            }}
                            TransitionProps={{ unmountOnExit: true }}
                        >
                            <AccordionSummary
                                expandIcon={<ExpandMoreIcon sx={{ color: textSecondary }} />}
                                sx={{
                                    minHeight: { xs: 'auto', md: 56 },
                                    bgcolor: 'rgba(255,255,255,0.04)',
                                    borderBottom: '1px solid rgba(255,255,255,0.06)',
                                    px: { xs: 1.5, md: 2 },
                                    '& .MuiAccordionSummary-content': {
                                        my: { xs: 1, md: 1.5 },
                                        flexDirection: 'column',
                                        alignItems: 'stretch',
                                        justifyContent: 'flex-start',
                                        width: '100%',
                                        minWidth: 0,
                                        gap: 0.75,
                                    },
                                }}
                            >
                                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1} sx={{ minWidth: 0, width: '100%' }}>
                                    <Typography
                                        fontWeight={600}
                                        sx={{
                                            color: textPrimary,
                                            minWidth: 0,
                                            lineHeight: 1.3,
                                            fontSize: { xs: '0.85rem', md: '1rem' },
                                            wordBreak: 'break-word',
                                            overflowWrap: 'anywhere',
                                        }}
                                        variant="subtitle1"
                                    >
                                        {p.name || `Project #${p.id}`}
                                    </Typography>
                                    {p.max_people > 0 && (
                                        <Tooltip title="Confirmed participants" arrow placement="top">
                                            <Chip
                                                size="small"
                                                label={`${p.confirmed_people || 0} / ${p.max_people}`}
                                                sx={{
                                                    flexShrink: 0,
                                                    height: 22,
                                                    fontSize: '0.72rem',
                                                    fontWeight: 600,
                                                    bgcolor: (p.confirmed_people || 0) >= p.max_people ? 'rgba(76,175,80,0.25)' : 'rgba(255,255,255,0.08)',
                                                    color: (p.confirmed_people || 0) >= p.max_people ? '#81c784' : textSecondary,
                                                    border: (p.confirmed_people || 0) >= p.max_people ? '1px solid rgba(76,175,80,0.4)' : '1px solid rgba(255,255,255,0.12)',
                                                }}
                                            />
                                        </Tooltip>
                                    )}
                                </Stack>
                                <Stack direction="row" spacing={0.6} alignItems="center" flexWrap="wrap" useFlexGap sx={{ width: '100%' }}>
                                    {attentionMeta && (
                                        <Chip
                                            size="small"
                                            label={attentionMeta.label}
                                            sx={{
                                                color: '#fff',
                                                bgcolor: attentionMeta.background,
                                                border: `1px solid ${attentionMeta.border}`,
                                                fontWeight: 800,
                                                letterSpacing: 0.3,
                                                boxShadow: attentionMeta.glow,
                                            }}
                                        />
                                    )}
                                    <Chip
                                        size="small"
                                        label={statusMeta.label}
                                        sx={{
                                            color: statusMeta.color,
                                            bgcolor: statusMeta.background,
                                            border: `1px solid ${statusMeta.border}`,
                                            fontWeight: 700,
                                        }}
                                    />
                                </Stack>
                                <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap" sx={{ width: '100%', rowGap: 0.5 }}>
                                    {[
                                        { label: 'P', full: 'Pending', val: (p.individual_pending || 0) + (p.team_pending || 0), bg: 'rgba(255,152,0,0.35)', border: 'rgba(255,152,0,0.5)' },
                                        { label: 'A', full: 'Accepted', val: (p.individual_accepted || 0) + (p.team_accepted || 0), bg: 'rgba(33,150,243,0.35)', border: 'rgba(33,150,243,0.5)' },
                                        { label: 'C', full: 'Confirmed', val: (p.individual_confirmed || 0) + (p.team_confirmed || 0), bg: 'rgba(76,175,80,0.35)', border: 'rgba(76,175,80,0.5)' },
                                        { label: 'R', full: 'Rejected', val: (p.individual_rejected || 0) + (p.team_rejected || 0), bg: 'rgba(244,67,54,0.35)', border: 'rgba(244,67,54,0.5)' },
                                        { label: 'W', full: 'Withdrawn', val: (p.individual_withdrawn || 0) + (p.team_withdrawn || 0), bg: 'rgba(96,125,139,0.3)', border: 'rgba(96,125,139,0.45)' },
                                    ].map((t) => (
                                        <Box key={t.label} component="span" sx={{
                                            px: { xs: 0.6, md: 1 }, py: 0.35, borderRadius: 1,
                                            fontSize: { xs: '0.65rem', md: '0.75rem' },
                                            color: 'rgba(255,255,255,0.95)', backgroundColor: t.bg, border: `1px solid ${t.border}`,
                                            whiteSpace: 'nowrap',
                                        }}>
                                            <Box component="span" sx={{ fontWeight: 700, display: { xs: 'inline', md: 'none' } }}>{t.label}:</Box>
                                            <Box component="span" sx={{ fontWeight: 700, display: { xs: 'none', md: 'inline' } }}>{t.full}:</Box>
                                            {' '}{t.val}
                                        </Box>
                                    ))}
                                </Stack>
                            </AccordionSummary>
                            <AccordionDetails sx={{ pt: 0, pb: 2, px: { xs: 1, md: 2 }, bgcolor: 'rgba(0,0,0,0.2)' }}>
                                {(p.can_edit_post || p.can_moderate_post) && (
                                    <Stack direction="row" justifyContent="flex-end" sx={{ pt: 1, px: 0.5, pb: 1 }}>
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            startIcon={<EditIcon sx={{ fontSize: 18 }} />}
                                            onClick={() => openEditDialog(p)}
                                            sx={{ textTransform: 'none', color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
                                        >
                                            {p.can_moderate_post ? 'Edit & send back' : 'Edit challenge'}
                                        </Button>
                                    </Stack>
                                )}
                                {showInitiatorRevisionFeedback && (
                                    <Paper elevation={0} sx={{ mx: 0.5, mb: 1.1, p: 1.2, borderRadius: 1.5, bgcolor: 'rgba(255,183,77,0.12)', border: '1px solid rgba(255,183,77,0.35)' }}>
                                        <Typography variant="caption" sx={{ color: '#ffe0b2', fontWeight: 700, letterSpacing: 0.25, display: 'block', mb: 0.6 }}>
                                            Suggested changes from call-owner
                                        </Typography>
                                        {revisionFeedback.mentions.length > 0 && (
                                            <Stack direction="row" spacing={0.6} useFlexGap flexWrap="wrap" sx={{ mb: 0.75 }}>
                                                {revisionFeedback.mentions.map((mention) => (
                                                    <Chip key={mention} label={mention} size="small" sx={{ color: '#fff3e0', bgcolor: 'rgba(255,183,77,0.18)', border: '1px solid rgba(255,183,77,0.35)' }} />
                                                ))}
                                            </Stack>
                                        )}
                                        {revisionFeedback.comment && (
                                            <Typography variant="body2" sx={{ color: textPrimary, whiteSpace: 'pre-wrap', mb: revisionFeedback.changes.length ? 0.9 : 0 }}>
                                                {revisionFeedback.comment}
                                            </Typography>
                                        )}
                                        {revisionFeedback.changes.length > 0 && (
                                            <Stack spacing={0.55}>
                                                {revisionFeedback.changes.map((change, index) => (
                                                    <Typography key={`${change.field}-${index}`} variant="caption" sx={{ color: 'rgba(255,255,255,0.82)' }}>
                                                        • <strong style={{ color: '#ffecb3' }}>{change.label || change.field}</strong>: {formatRevisionValue(change.before)} → {formatRevisionValue(change.after)}
                                                    </Typography>
                                                ))}
                                            </Stack>
                                        )}
                                    </Paper>
                                )}
                                <RegistrationsProjectPanel
                                    projectId={p.id}
                                    projectName={p.name || `#${p.id}`}
                                    onRefresh={onProjectParticipantsChange}
                                    glassDesign
                                />
                            </AccordionDetails>
                        </Accordion>
                            );
                        })()
                    ))}
                </Stack>
            )}

            {/* ── Forms & Results section (call-owner) ── */}
            {sortedFilteredOwnedCalls.length > 0 && (
                <>
                    <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5, mt: 3, display: 'block', color: textSecondary }}>
                        Forms &amp; Results
                    </Typography>
                    <CallFormsSection />
                </>
            )}

            <Dialog
                open={exportDialogOpen}
                onClose={() => setExportDialogOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        overflow: 'hidden',
                        background: panelGradient,
                        backdropFilter: 'blur(20px)',
                        boxShadow: panelShadow,
                        border: panelBorder,
                    },
                }}
                slotProps={{ backdrop: { sx: { backdropFilter: 'blur(6px)', bgcolor: 'rgba(0,0,0,0.4)' } } }}
            >
                <DialogTitle sx={{ color: textPrimary, fontWeight: 600, fontSize: '1.25rem', pt: 2.5, pb: 1.5, px: 3, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <FileDownloadIcon sx={{ color: accentBlue, fontSize: 28 }} />
                        Export registrations (Excel)
                    </Box>
                </DialogTitle>
                <DialogContent sx={{ px: 3, pt: 2.5, pb: 1 }}>
                    <FormControl component="fieldset" sx={{ mt: 0.5, display: 'block' }}>
                        <Typography variant="body2" fontWeight={500} sx={{ color: textSecondary, mb: 0.5 }}>Application type</Typography>
                        <RadioGroup row value={exportType} onChange={(e) => setExportType(e.target.value)} sx={{ mt: 0.5 }}>
                            {[{ value: 'all', label: 'All' }, { value: 'individual', label: 'Individual' }, { value: 'team', label: 'Team' }].map((opt) => (
                                <FormControlLabel
                                    key={opt.value}
                                    value={opt.value}
                                    control={<Radio sx={{ color: 'rgba(255,255,255,0.6)', '&.Mui-checked': { color: accentBlue } }} />}
                                    label={<Typography sx={{ color: textSecondary }}>{opt.label}</Typography>}
                                />
                            ))}
                        </RadioGroup>
                    </FormControl>
                    <FormControl component="fieldset" sx={{ mt: 2, display: 'block' }}>
                        <Typography variant="body2" fontWeight={500} sx={{ color: textSecondary, mb: 0.5 }}>Include statuses</Typography>
                        <Stack direction="row" flexWrap="wrap" sx={{ mt: 0.5 }}>
                            {STATUS_OPTIONS.map((s) => (
                                <FormControlLabel
                                    key={s}
                                    control={<Checkbox checked={exportStatuses.includes(s)} onChange={(e) => setExportStatuses((prev) => e.target.checked ? [...prev, s] : prev.filter((x) => x !== s))} sx={{ color: 'rgba(255,255,255,0.7)', '&.Mui-checked': { color: accentBlue } }} />}
                                    label={<Typography sx={{ color: textSecondary }}>{s.charAt(0).toUpperCase() + s.slice(1)}</Typography>}
                                />
                            ))}
                        </Stack>
                    </FormControl>
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <Button onClick={() => setExportDialogOpen(false)} sx={{ color: 'rgba(255,255,255,0.7)', textTransform: 'none', borderRadius: 2, '&:hover': { bgcolor: 'rgba(255,255,255,0.06)', color: textPrimary } }}>Cancel</Button>
                    {exportLoading ? (
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, px: 2.5, py: 0.75, borderRadius: 2, bgcolor: 'rgba(33,150,243,0.3)', border: '1px solid rgba(33,150,243,0.5)' }}>
                            <CircularProgress size={16} style={{ color: '#90caf9' }} />
                            <span style={{ color: '#90caf9', fontSize: '0.875rem', fontWeight: 500 }}>Exporting...</span>
                        </Box>
                    ) : (
                        <Button variant="contained" onClick={handleExport} startIcon={<FileDownloadIcon />} sx={{ textTransform: 'none', borderRadius: 2, px: 2.5, boxShadow: '0 4px 14px rgba(33, 150, 243, 0.35)', '&:hover': { boxShadow: '0 6px 20px rgba(33, 150, 243, 0.4)' } }}>Export</Button>
                    )}
                </DialogActions>
            </Dialog>

            <Dialog
                open={Boolean(detailsProject)}
                onClose={() => setDetailsProject(null)}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        background: panelGradient,
                        backdropFilter: 'blur(20px)',
                        boxShadow: panelShadow,
                        border: panelBorder,
                        color: textPrimary,
                    },
                }}
                slotProps={{ backdrop: { sx: { backdropFilter: 'blur(6px)', bgcolor: 'rgba(0,0,0,0.4)' } } }}
            >
                {detailsProject && (() => {
                    const statusMeta = getCallProjectStatusMeta(detailsProject);
                    return (
                        <>
                            <DialogTitle sx={{ px: 3, pt: 2.5, pb: 1.5, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={1}>
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography variant="h6" fontWeight={700} sx={{ color: textPrimary }}>
                                            {detailsProject.nume || `Challenge #${detailsProject.id}`}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: textSecondary }}>
                                            Submitted by {getCallProjectOwnerLabel(detailsProject)}
                                        </Typography>
                                    </Box>
                                    <Stack direction="row" alignItems="center" gap={1}>
                                        <Chip
                                            label={statusMeta.label}
                                            size="small"
                                            sx={{ color: statusMeta.color, bgcolor: statusMeta.background, border: `1px solid ${statusMeta.border}`, fontWeight: 600 }}
                                        />
                                        <IconButton size="small" onClick={() => setDetailsProject(null)} sx={{ color: textSecondary }}>
                                            <CloseIcon fontSize="small" />
                                        </IconButton>
                                    </Stack>
                                </Stack>
                            </DialogTitle>
                            <DialogContent sx={{ px: 3, py: 2.5 }}>
                                {detailsProject.revision_requested && (() => {
                                    const revisionFeedback = normalizeRevisionFeedback(detailsProject.revision_metadata, detailsProject.revision_note);
                                    if (!revisionFeedback.comment && revisionFeedback.mentions.length === 0 && revisionFeedback.changes.length === 0) return null;
                                    return (
                                        <Paper sx={{ p: 1.5, mb: 2, borderRadius: 2, bgcolor: 'rgba(33,150,243,0.12)', border: '1px solid rgba(33,150,243,0.3)' }}>
                                            <Typography variant="caption" sx={{ color: '#90caf9', fontWeight: 700, display: 'block', mb: 0.35 }}>
                                                Required changes sent to challenger
                                            </Typography>
                                            {revisionFeedback.mentions.length > 0 && (
                                                <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mb: 1 }}>
                                                    {revisionFeedback.mentions.map((mention) => (
                                                        <Chip key={mention} label={mention} size="small" sx={{ color: '#fff3e0', bgcolor: 'rgba(255,183,77,0.16)', border: '1px solid rgba(255,183,77,0.35)' }} />
                                                    ))}
                                                </Stack>
                                            )}
                                            {revisionFeedback.comment && (
                                                <Typography variant="body2" sx={{ color: textPrimary, mb: revisionFeedback.changes.length ? 1 : 0, whiteSpace: 'pre-wrap' }}>
                                                    <strong style={{ color: '#ffcc80' }}>Comment:</strong> {revisionFeedback.comment}
                                                </Typography>
                                            )}
                                            {revisionFeedback.changes.length > 0 && (
                                                <Stack spacing={0.85}>
                                                    {revisionFeedback.changes.map((change, index) => (
                                                        <Box key={`${change.field}-${index}`} sx={{ p: 1, borderRadius: 1.5, bgcolor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                                            <Typography variant="body2" sx={{ color: textPrimary, fontWeight: 700 }}>
                                                                {change.label || change.field}
                                                            </Typography>
                                                            <Typography variant="caption" sx={{ color: textSecondary, display: 'block', mt: 0.25 }}>
                                                                Before: {formatRevisionValue(change.before)}
                                                            </Typography>
                                                            <Typography variant="caption" sx={{ color: '#ffecb3', display: 'block', mt: 0.2 }}>
                                                                After: {formatRevisionValue(change.after)}
                                                            </Typography>
                                                        </Box>
                                                    ))}
                                                </Stack>
                                            )}
                                        </Paper>
                                    );
                                })()}

                                <Grid container spacing={1.25} sx={{ mb: 2.25 }}>
                                    <Grid item xs={12} sm={6} md={4}>
                                        <Paper sx={{ p: 1.25, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                            <Typography variant="caption" sx={{ color: textSecondary, display: 'block' }}>Dates</Typography>
                                            <Typography variant="body2" sx={{ color: textPrimary, fontWeight: 600 }}>
                                                {detailsProject.data_inceput} → {detailsProject.data_final}
                                            </Typography>
                                        </Paper>
                                    </Grid>
                                    <Grid item xs={12} sm={6} md={4}>
                                        <Paper sx={{ p: 1.25, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                            <Typography variant="caption" sx={{ color: textSecondary, display: 'block' }}>Team capacity</Typography>
                                            <Typography variant="body2" sx={{ color: textPrimary, fontWeight: 600 }}>
                                                {detailsProject.nr_de_utilizatori || 0}/{detailsProject.nr_max_de_utilizatori || 0}
                                            </Typography>
                                        </Paper>
                                    </Grid>
                                    {detailsProject.partner_institution && (
                                        <Grid item xs={12} md={4}>
                                            <Paper sx={{ p: 1.25, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                                <Typography variant="caption" sx={{ color: textSecondary, display: 'block' }}>Partner</Typography>
                                                <Typography variant="body2" sx={{ color: textPrimary, fontWeight: 600 }}>
                                                    {detailsProject.partner_institution}
                                                </Typography>
                                            </Paper>
                                        </Grid>
                                    )}
                                </Grid>

                                <Paper sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2, mb: 2.5, bgcolor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                    <Typography variant="subtitle2" fontWeight={700} sx={{ color: textPrimary, mb: 0.75 }}>Description</Typography>
                                    <Box
                                        sx={{
                                            color: 'rgba(255,255,255,0.9)',
                                            '& p': { my: 0.7, lineHeight: 1.6 },
                                            '& ul, & ol': { my: 0.8, pl: 2.25 },
                                            '& li': { mb: 0.35 },
                                            '& a': { color: '#90caf9' },
                                            '& strong': { color: '#fff' },
                                        }}
                                        dangerouslySetInnerHTML={{ __html: normalizeDescriptionHtml(detailsProject.descriere) }}
                                    />
                                </Paper>

                                {Array.isArray(detailsProject.milestones) && detailsProject.milestones.length > 0 && (
                                    <Box sx={{ mb: 2.5 }}>
                                        <Typography variant="subtitle2" fontWeight={700} sx={{ color: textPrimary, mb: 0.75 }}>Milestones</Typography>
                                        <Stack spacing={0.75}>
                                            {detailsProject.milestones.map((m, idx) => (
                                                <Typography key={idx} variant="body2" sx={{ color: textSecondary }}>
                                                    • {m?.title} {m?.date ? `(${m.date})` : ''}
                                                </Typography>
                                            ))}
                                        </Stack>
                                    </Box>
                                )}

                                {Array.isArray(detailsProject.contact_persons) && detailsProject.contact_persons.length > 0 && (
                                    <Box sx={{ mb: 2.5 }}>
                                        <Typography variant="subtitle2" fontWeight={700} sx={{ color: textPrimary, mb: 0.75 }}>Contact person(s)</Typography>
                                        <Stack spacing={0.5}>
                                            {detailsProject.contact_persons.map((cp, idx) => (
                                                <Typography key={idx} variant="body2" sx={{ color: textSecondary }}>
                                                    • {cp?.name} — {cp?.email}
                                                </Typography>
                                            ))}
                                        </Stack>
                                    </Box>
                                )}

                                <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.08)' }} />

                                {/* Resources & leadership acknowledgement — visible only to the call owner / admins */}
                                <LeadershipResourcesSummary
                                    leadershipAcknowledged={Boolean(detailsProject.leadership_acknowledged)}
                                    initiatorResources={detailsProject.initiator_resources}
                                    universityResources={detailsProject.university_resources}
                                />

                                {Array.isArray(detailsProject.documents) && detailsProject.documents.length > 0 && (
                                    <Box sx={{ mt: 1 }}>
                                        <Typography variant="subtitle2" fontWeight={700} sx={{ color: textPrimary, mb: 0.75 }}>Documents</Typography>
                                        <Stack spacing={0.5}>
                                            {detailsProject.documents.map((doc, idx) => (
                                                <Button
                                                    key={idx}
                                                    href={`/media/${doc}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    startIcon={<FileDownloadIcon />}
                                                    sx={{ justifyContent: 'flex-start', textTransform: 'none', color: '#90caf9' }}
                                                >
                                                    {String(doc).split('/').pop()}
                                                </Button>
                                            ))}
                                        </Stack>
                                    </Box>
                                )}
                            </DialogContent>
                            <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                                {(detailsProject.can_edit_post || detailsProject.can_moderate_post) && (
                                    <Button
                                        variant="outlined"
                                        startIcon={<EditIcon />}
                                        onClick={() => {
                                            const projectToEdit = detailsProject;
                                            setDetailsProject(null);
                                            openEditDialog(projectToEdit);
                                        }}
                                        sx={{ textTransform: 'none', color: '#fff', borderColor: 'rgba(255,255,255,0.3)', mr: 'auto' }}
                                    >
                                        {detailsProject.can_moderate_post ? 'Edit &amp; send back' : 'Edit challenge'}
                                    </Button>
                                )}
                                <Button onClick={() => setDetailsProject(null)} sx={{ color: textSecondary, textTransform: 'none' }}>
                                    Close
                                </Button>
                            </DialogActions>
                        </>
                    );
                })()}
            </Dialog>

            <Dialog
                open={Boolean(editProject)}
                onClose={() => {
                    setEditProject(null);
                    setEditProjectRevisionMode(false);
                }}
                maxWidth="lg"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        overflow: 'hidden',
                        height: '90vh',
                        background: panelGradient,
                        border: panelBorder,
                        boxShadow: panelShadow,
                    },
                }}
                slotProps={{ backdrop: { sx: { backdropFilter: 'blur(6px)', bgcolor: 'rgba(0,0,0,0.4)' } } }}
            >
                {editProject && (
                    <Box sx={{ height: '100%', overflow: 'hidden' }}>
                        <EditProjectWizard
                            project={editProject}
                            revisionMode={editProjectRevisionMode}
                            onClose={() => {
                                setEditProject(null);
                                setEditProjectRevisionMode(false);
                            }}
                            onUpdateSuccess={() => {
                                setEditProject(null);
                                setEditProjectRevisionMode(false);
                                fetchRegistrations(setRefreshLoading);
                            }}
                        />
                    </Box>
                )}
            </Dialog>
        </Box>
    );
}
