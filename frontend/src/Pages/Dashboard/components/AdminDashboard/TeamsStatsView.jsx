import React, { useEffect, useState, useMemo } from 'react';
import {
    Box,
    Typography,
    CircularProgress,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TablePagination,
    TableSortLabel,
    Chip,
    TextField,
    InputAdornment,
    Card,
    CardContent,
    Grid,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    IconButton,
    Tooltip,
    Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import GroupsIcon from '@mui/icons-material/Groups';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PersonIcon from '@mui/icons-material/Person';
import AssignmentIcon from '@mui/icons-material/Assignment';
import HistoryIcon from '@mui/icons-material/History';
import { authFetch } from '../../../Auth/Utilities/authFetch';

export default function TeamsStatsView() {
    const [teams, setTeams] = useState([]);
    const [filteredTeams, setFilteredTeams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshLoading, setRefreshLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [detailDialog, setDetailDialog] = useState({ open: false, teamId: null, data: null, loading: false });
    const [orderBy, setOrderBy] = useState('name');
    const [order, setOrder] = useState('asc');

    const handleSort = (column) => {
        if (orderBy === column) {
            setOrder(order === 'asc' ? 'desc' : 'asc');
        } else {
            setOrderBy(column);
            setOrder('asc');
        }
    };

    const sortedTeams = useMemo(() => {
        const sorted = [...filteredTeams];
        sorted.sort((a, b) => {
            let aVal = a[orderBy];
            let bVal = b[orderBy];
            if (typeof aVal === 'string') aVal = (aVal || '').toLowerCase();
            if (typeof bVal === 'string') bVal = (bVal || '').toLowerCase();
            aVal = aVal ?? 0;
            bVal = bVal ?? 0;
            if (aVal < bVal) return order === 'asc' ? -1 : 1;
            if (aVal > bVal) return order === 'asc' ? 1 : -1;
            return 0;
        });
        return sorted;
    }, [filteredTeams, orderBy, order]);

    const fetchTeams = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        else setRefreshLoading(true);
        try {
            const res = await authFetch('/auth/admin/teams-stats/', { method: 'GET' });
            if (!res.ok) throw new Error('Failed to fetch');
            const data = await res.json();
            setTeams(Array.isArray(data) ? data : []);
            setFilteredTeams(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error('Error fetching teams stats:', err);
            setTeams([]);
            setFilteredTeams([]);
        } finally {
            if (showLoading) setLoading(false);
            else setRefreshLoading(false);
        }
    };

    useEffect(() => {
        fetchTeams();
    }, []);

    useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredTeams(teams);
            setPage(0);
            return;
        }
        const q = searchQuery.toLowerCase();
        const filtered = teams.filter(
            (t) =>
                (t.name && t.name.toLowerCase().includes(q)) ||
                (t.code && t.code.toLowerCase().includes(q))
        );
        setFilteredTeams(filtered);
        setPage(0);
    }, [teams, searchQuery]);

    const handleChangePage = (event, newPage) => setPage(newPage);
    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const openTeamDetail = (teamId) => {
        setDetailDialog({ open: true, teamId, data: null, loading: true });
        authFetch(`/auth/admin/teams-stats/${teamId}/`, { method: 'GET' })
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed to load'))))
            .then((data) => setDetailDialog((prev) => ({ ...prev, data, loading: false })))
            .catch(() => setDetailDialog((prev) => ({ ...prev, data: null, loading: false })));
    };

    const closeDetailDialog = () => setDetailDialog({ open: false, teamId: null, data: null, loading: false });

    const formatDateTime = (iso) => {
        if (!iso) return '—';
        try {
            return new Date(iso).toLocaleString('ro-RO', { dateStyle: 'short', timeStyle: 'short' });
        } catch {
            return iso;
        }
    };

    const stats = {
        total: teams.length,
        totalApplications: teams.reduce((acc, t) => acc + (t.applications_total || 0), 0),
        totalAccepted: teams.reduce((acc, t) => acc + (t.applications_accepted || 0) + (t.applications_confirmed || 0), 0),
        totalPending: teams.reduce((acc, t) => acc + (t.applications_pending || 0), 0),
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box>
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6} sm={3}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" color="primary">
                                {stats.total}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Total teams
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={3}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#2196f3' }}>
                                {stats.totalApplications}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Total applications
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={3}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#4caf50' }}>
                                {stats.totalAccepted}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Accepted / Confirmed
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={3}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#ff9800' }}>
                                {stats.totalPending}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Pending
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            <Paper sx={{ p: 2, mb: 3 }}>
                <Box display="flex" gap={2} flexWrap="wrap" alignItems="center">
                    <TextField
                        size="small"
                        placeholder="Search by team name or code..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        sx={{ minWidth: 280 }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon />
                                </InputAdornment>
                            ),
                        }}
                    />
                    <Button
                        variant="outlined"
                        startIcon={refreshLoading ? <CircularProgress size={16} /> : <RefreshOutlinedIcon />}
                        onClick={() => fetchTeams(false)}
                        disabled={refreshLoading}
                        size="small"
                        sx={{ ml: 'auto' }}
                    >
                        Refresh
                    </Button>
                    <Typography variant="body2" color="text.secondary">
                        Showing {filteredTeams.length} of {teams.length} teams
                    </Typography>
                </Box>
            </Paper>

            <TableContainer component={Paper}>
                <Table size="small">
                    <TableHead>
                        <TableRow sx={{ bgcolor: 'action.hover' }}>
                            {[
                                { id: 'name', label: 'Team', align: 'left' },
                                { id: 'members_count', label: 'Members', align: 'center' },
                                { id: 'applications_total', label: 'Total applications', align: 'center' },
                                { id: 'applications_pending', label: 'Pending', align: 'center' },
                                { id: 'applications_accepted', label: 'Accepted', align: 'center' },
                                { id: 'applications_confirmed', label: 'Confirmed', align: 'center' },
                                { id: 'applications_rejected', label: 'Rejected', align: 'center' },
                                { id: 'applications_withdrawn', label: 'Withdrawn', align: 'center' },
                            ].map((col) => (
                                <TableCell key={col.id} align={col.align} sortDirection={orderBy === col.id ? order : false}>
                                    <TableSortLabel
                                        active={orderBy === col.id}
                                        direction={orderBy === col.id ? order : 'asc'}
                                        onClick={() => handleSort(col.id)}
                                    >
                                        {col.label}
                                    </TableSortLabel>
                                </TableCell>
                            ))}
                            <TableCell align="center">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {sortedTeams
                            .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                            .map((team) => (
                                <TableRow key={team.id} hover>
                                    <TableCell>
                                        <Box display="flex" alignItems="center" gap={1}>
                                            <GroupsIcon fontSize="small" color="primary" />
                                            <Typography variant="body2" fontWeight={500}>
                                                {team.name}
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell align="center">
                                        <Typography variant="body2">{team.members_count ?? 0}</Typography>
                                    </TableCell>
                                    <TableCell align="center">
                                        <Typography variant="body2" fontWeight={500}>
                                            {team.applications_total ?? 0}
                                        </Typography>
                                    </TableCell>
                                    <TableCell align="center">
                                        <Chip
                                            size="small"
                                            label={team.applications_pending ?? 0}
                                            color="warning"
                                            variant="outlined"
                                            icon={<PendingActionsIcon sx={{ fontSize: 14 }} />}
                                        />
                                    </TableCell>
                                    <TableCell align="center">
                                        <Chip
                                            size="small"
                                            label={team.applications_accepted ?? 0}
                                            color="info"
                                            variant="outlined"
                                        />
                                    </TableCell>
                                    <TableCell align="center">
                                        <Chip
                                            size="small"
                                            label={team.applications_confirmed ?? 0}
                                            color="success"
                                            icon={<CheckCircleIcon sx={{ fontSize: 14 }} />}
                                        />
                                    </TableCell>
                                    <TableCell align="center">
                                        <Chip
                                            size="small"
                                            label={team.applications_rejected ?? 0}
                                            color="error"
                                            variant="outlined"
                                            icon={<CancelIcon sx={{ fontSize: 14 }} />}
                                        />
                                    </TableCell>
                                    <TableCell align="center">
                                        <Typography variant="body2" color="text.secondary">
                                            {team.applications_withdrawn ?? 0}
                                        </Typography>
                                    </TableCell>
                                    <TableCell align="center">
                                        <Tooltip title="View team details (members, applications, history)">
                                            <IconButton
                                                size="small"
                                                color="primary"
                                                onClick={() => openTeamDetail(team.id)}
                                            >
                                                <VisibilityIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    </TableCell>
                                </TableRow>
                            ))}
                    </TableBody>
                </Table>
                <TablePagination
                    component="div"
                    count={filteredTeams.length}
                    page={page}
                    onPageChange={handleChangePage}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                    rowsPerPageOptions={[5, 10, 25, 50, 100, 150, 200]}
                />
            </TableContainer>

            <Dialog open={detailDialog.open} onClose={closeDetailDialog} maxWidth="md" fullWidth>
                <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <GroupsIcon color="primary" />
                    {detailDialog.data ? `${detailDialog.data.name} (${detailDialog.data.code})` : 'Team details'}
                </DialogTitle>
                <DialogContent dividers>
                    {detailDialog.loading ? (
                        <Box display="flex" justifyContent="center" py={4}>
                            <CircularProgress />
                        </Box>
                    ) : detailDialog.data ? (
                        <Stack spacing={3}>
                            <Box>
                                <Typography variant="subtitle2" color="primary" fontWeight="bold" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                                    <PersonIcon fontSize="small" /> Team members ({detailDialog.data.members_count})
                                </Typography>
                                {(!detailDialog.data.members || detailDialog.data.members.length === 0) ? (
                                    <Typography variant="body2" color="text.secondary">No members</Typography>
                                ) : (
                                    <Stack direction="row" flexWrap="wrap" gap={1}>
                                        {detailDialog.data.members.map((m) => (
                                            <Chip
                                                key={m.user_id}
                                                icon={<PersonIcon />}
                                                label={`${m.full_name || m.username}${m.is_leader ? ' (Leader)' : ''}${m.is_founder ? ' (Founder)' : ''}`}
                                                size="small"
                                                variant="outlined"
                                                color={m.is_founder ? 'primary' : m.is_leader ? 'secondary' : 'default'}
                                                sx={{ mb: 0.5 }}
                                            />
                                        ))}
                                    </Stack>
                                )}
                                {detailDialog.data.members?.length > 0 && (
                                    <Box sx={{ mt: 1 }}>
                                        {detailDialog.data.members.map((m) => (
                                            <Typography key={m.user_id} variant="caption" display="block" color="text.secondary">
                                                {m.full_name || m.username} — {m.email}
                                            </Typography>
                                        ))}
                                    </Box>
                                )}
                            </Box>

                            <Box>
                                <Typography variant="subtitle2" color="primary" fontWeight="bold" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                                    <AssignmentIcon fontSize="small" /> Applications / Where accepted
                                </Typography>
                                {(!detailDialog.data.applications || detailDialog.data.applications.length === 0) ? (
                                    <Typography variant="body2" color="text.secondary">No applications</Typography>
                                ) : (
                                    <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 220 }}>
                                        <Table size="small" stickyHeader>
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>Project</TableCell>
                                                    <TableCell>Status</TableCell>
                                                    <TableCell>Applied at</TableCell>
                                                    <TableCell>Accepted at</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {detailDialog.data.applications.map((app) => (
                                                    <TableRow key={app.id}>
                                                        <TableCell>{app.post_name || `#${app.idea_post_id}`}</TableCell>
                                                        <TableCell>
                                                            <Chip
                                                                size="small"
                                                                label={app.status}
                                                                color={
                                                                    app.status === 'confirmed' ? 'success' :
                                                                    app.status === 'accepted' ? 'info' :
                                                                    app.status === 'pending' ? 'warning' :
                                                                    app.status === 'rejected' ? 'error' : 'default'
                                                                }
                                                                variant="outlined"
                                                            />
                                                        </TableCell>
                                                        <TableCell>{formatDateTime(app.applied_at)}</TableCell>
                                                        <TableCell>{formatDateTime(app.accepted_at)}</TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                )}
                            </Box>

                            <Box>
                                <Typography variant="subtitle2" color="primary" fontWeight="bold" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                                    <HistoryIcon fontSize="small" /> History (what happened)
                                </Typography>
                                {(!detailDialog.data.history || detailDialog.data.history.length === 0) ? (
                                    <Typography variant="body2" color="text.secondary">No events in history</Typography>
                                ) : (
                                    <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 240 }}>
                                        <Table size="small" stickyHeader>
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>Date</TableCell>
                                                    <TableCell>Event</TableCell>
                                                    <TableCell>Project</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {detailDialog.data.history.map((h, idx) => (
                                                    <TableRow key={idx}>
                                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(h.created_at)}</TableCell>
                                                        <TableCell>{h.event_display || h.event}</TableCell>
                                                        <TableCell>{h.post_name || '—'}</TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                )}
                            </Box>
                        </Stack>
                    ) : (
                        <Typography color="text.secondary">Could not load team details.</Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={closeDetailDialog}>Close</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
