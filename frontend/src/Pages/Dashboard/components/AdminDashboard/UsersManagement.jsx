import React, { useEffect, useState } from 'react';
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
    Chip,
    TextField,
    InputAdornment,
    IconButton,
    Tooltip,
    Avatar,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Snackbar,
    Alert,
    Card,
    CardContent,
    Grid,
    Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PersonIcon from '@mui/icons-material/Person';
import PeopleIcon from '@mui/icons-material/People';
import SchoolIcon from '@mui/icons-material/School';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import EmojiObjectsIcon from '@mui/icons-material/EmojiObjects';
import DescriptionIcon from '@mui/icons-material/Description';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import EmailIcon from '@mui/icons-material/Email';
import RefreshIcon from '@mui/icons-material/Refresh';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import InfoIcon from '@mui/icons-material/Info';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { authFetch } from '../../../Auth/Utilities/authFetch';

const getRoleIcon = (role) => {
    switch (role) {
        case 'admin':
            return <AdminPanelSettingsIcon fontSize="small" sx={{ color: '#4caf50' }} />;
        case 'sub_admin':
            return <AdminPanelSettingsIcon fontSize="small" sx={{ color: '#2e7d32' }} />;
        case 'initiator':
            return <EmojiObjectsIcon fontSize="small" sx={{ color: '#ff9800' }} />;
        case 'delegate':
            return <PeopleIcon fontSize="small" sx={{ color: '#9c27b0' }} />;
        case 'call_owner':
            return <DescriptionIcon fontSize="small" sx={{ color: '#795548' }} />;
        case 'student':
            return <SchoolIcon fontSize="small" sx={{ color: '#2196f3' }} />;
        default:
            return <PersonIcon fontSize="small" />;
    }
};

const getRoleColor = (role) => {
    switch (role) {
        case 'admin':
            return 'success';
        case 'sub_admin':
            return 'success';
        case 'initiator':
            return 'warning';
        case 'delegate':
            return 'secondary';
        case 'call_owner':
            return 'default';
        case 'student':
            return 'primary';
        default:
            return 'default';
    }
};

export default function UsersManagement({ isReadOnlyAdmin = false, highlightUserId = null }) {
    const [users, setUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [editDialog, setEditDialog] = useState({ open: false, user: null });
    const [deleteDialog, setDeleteDialog] = useState({ open: false, user: null });
    const [confirmationCode, setConfirmationCode] = useState('');
    const [codeSent, setCodeSent] = useState(false);
    const [codeLoading, setCodeLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [resetLoading, setResetLoading] = useState({});
    const [refreshLoading, setRefreshLoading] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);
    const [userDetailsDialog, setUserDetailsDialog] = useState({ open: false, user: null, data: null, loading: false });
    const [applicationsDialog, setApplicationsDialog] = useState({ open: false, post: null, applications: null });
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

    const fetchUsers = async (showLoading = true) => {
        if (showLoading) {
            setLoading(true);
        } else {
            setRefreshLoading(true);
        }
        try {
            const res = await authFetch('/auth/users/', { method: 'GET' });
            const data = await res.json();
            setUsers(data);
            setFilteredUsers(data);
            if (!showLoading) {
                setSnackbar({ open: true, message: 'Users list refreshed', severity: 'success' });
            }
        } catch (error) {
            console.error('Error fetching users:', error);
            setSnackbar({ open: true, message: 'Failed to fetch users', severity: 'error' });
        } finally {
            if (showLoading) {
                setLoading(false);
            } else {
                setRefreshLoading(false);
            }
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    useEffect(() => {
        let result = [...users];

        // Filter by search query
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            result = result.filter(
                (user) =>
                    user.username.toLowerCase().includes(query) ||
                    user.email.toLowerCase().includes(query) ||
                    (user.first_name && user.first_name.toLowerCase().includes(query)) ||
                    (user.last_name && user.last_name.toLowerCase().includes(query)) ||
                    (user.university && user.university.toLowerCase().includes(query)) ||
                    (user.faculty && user.faculty.toLowerCase().includes(query)) ||
                    (Array.isArray(user.other_contexts) && user.other_contexts.some((oc) => typeof oc === 'string' && oc.toLowerCase().includes(query)))
            );
        }

        // Filter by role
        if (roleFilter !== 'all') {
            result = result.filter((user) => user.role === roleFilter);
        }

        setFilteredUsers(result);
        setPage(0);
    }, [users, searchQuery, roleFilter]);

    const handleChangePage = (event, newPage) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const handleEditUser = async () => {
        if (!editDialog.user) return;

        try {
            const res = await authFetch(`/auth/users/${editDialog.user.id}/`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    first_name: editDialog.user.first_name,
                    last_name: editDialog.user.last_name,
                    email: editDialog.user.email,
                    role: editDialog.user.role,
                    is_active: editDialog.user.is_active,
                    university: editDialog.user.university,
                    faculty: editDialog.user.faculty,
                    phone: editDialog.user.phone,
                    position: editDialog.user.position,
                }),
            });

            if (res.ok) {
                setSnackbar({ open: true, message: 'User updated successfully', severity: 'success' });
                fetchUsers();
                setEditDialog({ open: false, user: null });
            } else {
                const data = await res.json();
                setSnackbar({ open: true, message: data.detail || 'Failed to update user', severity: 'error' });
            }
        } catch (error) {
            console.error('Error updating user:', error);
            setSnackbar({ open: true, message: 'Failed to update user', severity: 'error' });
        }
    };

    const handleSendDeleteCode = async () => {
        if (!deleteDialog.user) return;

        setCodeLoading(true);
        try {
            const res = await authFetch(`/auth/users/${deleteDialog.user.id}/send-delete-code/`, {
                method: 'POST',
            });

            if (res.ok) {
                setCodeSent(true);
                setSnackbar({
                    open: true,
                    message: 'Confirmation code sent to your email',
                    severity: 'success'
                });
            } else {
                const data = await res.json();
                setSnackbar({ open: true, message: data.detail || 'Failed to send code', severity: 'error' });
            }
        } catch (error) {
            console.error('Error sending code:', error);
            setSnackbar({ open: true, message: 'Failed to send code', severity: 'error' });
        } finally {
            setCodeLoading(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteDialog.user || !confirmationCode) return;

        setDeleteLoading(true);
        try {
            const res = await authFetch(`/auth/users/${deleteDialog.user.id}/confirm-delete/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: confirmationCode }),
            });

            if (res.ok) {
                setSnackbar({ open: true, message: 'User deleted successfully', severity: 'success' });
                fetchUsers();
                setDeleteDialog({ open: false, user: null });
                setConfirmationCode('');
                setCodeSent(false);
            } else {
                const data = await res.json();
                setSnackbar({ open: true, message: data.detail || 'Failed to delete user', severity: 'error' });
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            setSnackbar({ open: true, message: 'Failed to delete user', severity: 'error' });
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleDeleteClick = (user) => {
        setDeleteDialog({ open: true, user });
        setCodeSent(false);
        setConfirmationCode('');
    };

    const handleCloseDeleteDialog = () => {
        setDeleteDialog({ open: false, user: null });
        setCodeSent(false);
        setConfirmationCode('');
    };

    const handleResetRoleSelection = async (user) => {
        setResetLoading({ ...resetLoading, [user.id]: true });
        try {
            const res = await authFetch(`/auth/users/${user.id}/reset-role-selection/`, {
                method: 'POST',
            });

            if (res.ok) {
                setSnackbar({
                    open: true,
                    message: `Role selection reset for ${user.username}. They will be prompted to select a role again.`,
                    severity: 'success'
                });
                fetchUsers();
            } else {
                const data = await res.json();
                setSnackbar({ open: true, message: data.detail || 'Failed to reset role selection', severity: 'error' });
            }
        } catch (error) {
            console.error('Error resetting role selection:', error);
            setSnackbar({ open: true, message: 'Failed to reset role selection', severity: 'error' });
        } finally {
            setResetLoading({ ...resetLoading, [user.id]: false });
        }
    };

    const handleViewUserDetails = async (user) => {
        setUserDetailsDialog({ open: true, user, data: null, loading: true });
        try {
            const res = await authFetch(`/auth/users/${user.id}/details/`, { method: 'GET' });
            if (res.ok) {
                const data = await res.json();
                setUserDetailsDialog({ open: true, user, data, loading: false });
            } else {
                setSnackbar({ open: true, message: 'Failed to load user details', severity: 'error' });
                setUserDetailsDialog({ open: false, user: null, data: null, loading: false });
            }
        } catch (error) {
            console.error('Error fetching user details:', error);
            setSnackbar({ open: true, message: 'Failed to load user details', severity: 'error' });
            setUserDetailsDialog({ open: false, user: null, data: null, loading: false });
        }
    };

    const handleExportUsersCsv = async () => {
        setExportLoading(true);
        try {
            const res = await authFetch('/auth/exports/users.csv', { method: 'GET' });
            if (!res.ok) throw new Error('Failed to export users CSV');
            const blob = await res.blob();
            const contentDisposition = res.headers.get('content-disposition') || '';
            const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
            const filename = filenameMatch?.[1] || `users_${Date.now()}.csv`;
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            setSnackbar({ open: true, message: 'Users CSV exported.', severity: 'success' });
        } catch (error) {
            console.error('Error exporting users CSV:', error);
            setSnackbar({ open: true, message: 'Failed to export users CSV', severity: 'error' });
        } finally {
            setExportLoading(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '—';
        return new Date(dateString).toLocaleDateString('ro-RO', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    // Statistics
    const stats = {
        total: users.length,
        students: users.filter((u) => u.role === 'student').length,
        initiators: users.filter((u) => u.role === 'initiator').length,
        delegates: users.filter((u) => u.role === 'delegate').length,
        callOwners: users.filter((u) => u.role === 'call_owner').length,
        admins: users.filter((u) => u.role === 'admin' || u.role === 'sub_admin').length,
        active: users.filter((u) => u.is_active).length,
        withCV: users.filter((u) => u.has_cv).length,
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
            {/* Statistics Cards */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6} sm={4} md={2}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" color="primary">
                                {stats.total}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Total Users
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#2196f3' }}>
                                {stats.students}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Students
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#ff9800' }}>
                                {stats.initiators}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Initiators
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#9c27b0' }}>
                                {stats.delegates}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Delegates
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#4caf50' }}>
                                {stats.admins}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Admins
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" color="success.main">
                                {stats.active}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Active
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={4} md={2}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" color="info.main">
                                {stats.withCV}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                With CV
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Filters */}
            <Paper sx={{ p: 2, mb: 3 }}>
                <Box display="flex" gap={2} flexWrap="wrap" alignItems="center">
                    <TextField
                        size="small"
                        placeholder="Search by name, email, university..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        sx={{ minWidth: 300 }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon />
                                </InputAdornment>
                            ),
                        }}
                    />
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                        <InputLabel>Role</InputLabel>
                        <Select
                            value={roleFilter}
                            label="Role"
                            onChange={(e) => setRoleFilter(e.target.value)}
                        >
                            <MenuItem value="all">All Roles</MenuItem>
                            <MenuItem value="student">Student</MenuItem>
                            <MenuItem value="initiator">Initiator</MenuItem>
                            <MenuItem value="delegate">Delegate</MenuItem>
                            <MenuItem value="call_owner">Call Owner</MenuItem>
                            <MenuItem value="admin">Admin</MenuItem>
                            <MenuItem value="sub_admin">Sub-Administrator</MenuItem>
                        </Select>
                    </FormControl>
                    <Button
                        variant="outlined"
                        startIcon={refreshLoading ? <CircularProgress size={16} /> : <RefreshOutlinedIcon />}
                        onClick={() => fetchUsers(false)}
                        disabled={refreshLoading || loading}
                        size="small"
                        sx={{ ml: 'auto' }}
                    >
                        Refresh
                    </Button>
                    <Button
                        variant="outlined"
                        onClick={handleExportUsersCsv}
                        disabled={exportLoading || loading}
                        size="small"
                    >
                        {exportLoading ? 'Exporting...' : 'Export CSV'}
                    </Button>
                    <Typography variant="body2" color="text.secondary">
                        Showing {filteredUsers.length} of {users.length} users
                    </Typography>
                </Box>
            </Paper>

            {/* Users Table */}
            <TableContainer component={Paper}>
                <Table size="small">
                    <TableHead>
                        <TableRow sx={{ bgcolor: 'action.hover' }}>
                            <TableCell>User</TableCell>
                            <TableCell>Email</TableCell>
                            <TableCell>Role</TableCell>
                            <TableCell>University / Faculty</TableCell>
                            <TableCell>Phone</TableCell>
                            <TableCell>Joined</TableCell>
                            <TableCell>Last Login</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>CV</TableCell>
                            <TableCell align="center">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filteredUsers
                            .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                            .map((user) => (
                                <TableRow key={user.id} hover>
                                    <TableCell>
                                        <Box display="flex" alignItems="center" gap={1}>
                                            <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                                                {(user.first_name?.[0] || user.username[0]).toUpperCase()}
                                            </Avatar>
                                            <Box>
                                                <Typography variant="body2" fontWeight={500}>
                                                    {user.first_name} {user.last_name}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    @{user.username}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2">{user.email}</Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            icon={getRoleIcon(user.role)}
                                            label={user.role || 'N/A'}
                                            size="small"
                                            color={getRoleColor(user.role)}
                                            variant="outlined"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2">
                                            {user.university || '—'}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {user.faculty || ''}
                                        </Typography>
                                        {/* e-UVT badge with academic info tooltip */}
                                        {(user.study_type || user.study_program || user.study_year || (Array.isArray(user.other_contexts) && user.other_contexts.length > 0)) && (
                                            <Tooltip
                                                title={
                                                    <Box sx={{ p: 0.5 }}>
                                                        <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block' }}>
                                                            Academic Details (e-UVT)
                                                        </Typography>
                                                        {user.faculty && (
                                                            <Typography variant="caption" sx={{ display: 'block' }}>
                                                                Faculty: {user.faculty}
                                                            </Typography>
                                                        )}
                                                        {user.study_type && (
                                                            <Typography variant="caption" sx={{ display: 'block' }}>
                                                                Type: {user.study_type}
                                                            </Typography>
                                                        )}
                                                        {user.study_program && (
                                                            <Typography variant="caption" sx={{ display: 'block' }}>
                                                                Program: {user.study_program}
                                                            </Typography>
                                                        )}
                                                        {user.specialization && (
                                                            <Typography variant="caption" sx={{ display: 'block' }}>
                                                                Specialization: {user.specialization}
                                                            </Typography>
                                                        )}
                                                        {user.study_year && (
                                                            <Typography variant="caption" sx={{ display: 'block' }}>
                                                                Year: {user.study_year}
                                                            </Typography>
                                                        )}
                                                        {Array.isArray(user.other_contexts) && user.other_contexts.length > 0 && (
                                                            <>
                                                                <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block', mt: 0.5 }}>
                                                                    Other enrollments
                                                                </Typography>
                                                                {user.other_contexts.map((raw, idx) => {
                                                                    if (typeof raw !== 'string' || !raw.trim()) return null;
                                                                    const parts = raw.split('|');
                                                                    const fac = parts[0]?.trim() || '';
                                                                    const y = parts[5]?.trim() || '';
                                                                    return (
                                                                        <Typography key={idx} variant="caption" sx={{ display: 'block', ml: 0.5 }}>
                                                                            {fac}{y ? ` · Year ${y}` : ''}
                                                                        </Typography>
                                                                    );
                                                                })}
                                                            </>
                                                        )}
                                                    </Box>
                                                }
                                                arrow
                                            >
                                                <Chip
                                                    label={`e-UVT Y${user.study_year || '?'}`}
                                                    size="small"
                                                    sx={{
                                                        mt: 0.5,
                                                        height: 18,
                                                        fontSize: '0.65rem',
                                                        bgcolor: 'rgba(0, 200, 83, 0.15)',
                                                        color: '#00c853',
                                                        border: '1px solid rgba(0, 200, 83, 0.3)',
                                                        cursor: 'pointer',
                                                    }}
                                                />
                                            </Tooltip>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2">{user.phone || '—'}</Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2">{formatDate(user.date_joined)}</Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2">{formatDate(user.last_login)}</Typography>
                                    </TableCell>
                                    <TableCell>
                                        {user.is_active ? (
                                            <Chip
                                                icon={<CheckCircleIcon />}
                                                label="Active"
                                                size="small"
                                                color="success"
                                                variant="outlined"
                                            />
                                        ) : (
                                            <Chip
                                                icon={<BlockIcon />}
                                                label="Inactive"
                                                size="small"
                                                color="error"
                                                variant="outlined"
                                            />
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {user.has_cv && user.cv_url ? (
                                            <Tooltip title="View CV">
                                                <IconButton
                                                    size="small"
                                                    color="success"
                                                    component="a"
                                                    href={user.cv_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    <DescriptionIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        ) : (
                                            <Typography variant="body2" color="text.secondary">—</Typography>
                                        )}
                                    </TableCell>
                                    <TableCell align="center">
                                        <Box display="flex" gap={0.5} justifyContent="center">
                                            <Tooltip title="View User Details (Teams & Ideas)">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleViewUserDetails(user)}
                                                    color="info"
                                                >
                                                    <InfoIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                            {!isReadOnlyAdmin && (
                                                <>
                                                    <Tooltip title="Edit User">
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => setEditDialog({ open: true, user: { ...user } })}
                                                            color="primary"
                                                        >
                                                            <EditIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                    {/* Show reset button for social login users (Google, Microsoft, e-UVT) */}
                                                    {(user.username && (user.username.endsWith('_g') || user.username.endsWith('_m') || user.username.endsWith('_euvt'))) && (
                                                        <Tooltip title="Reset Role Selection - Force user to choose role again">
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => handleResetRoleSelection(user)}
                                                                color="warning"
                                                                disabled={resetLoading[user.id]}
                                                            >
                                                                <RefreshIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    )}
                                                    <Tooltip title="Delete User">
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => handleDeleteClick(user)}
                                                            color="error"
                                                        >
                                                            <DeleteIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                </>
                                            )}
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            ))}
                    </TableBody>
                </Table>
                <TablePagination
                    component="div"
                    count={filteredUsers.length}
                    page={page}
                    onPageChange={handleChangePage}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                    rowsPerPageOptions={[5, 10, 25, 50, 100, 150, 200]}
                />
            </TableContainer>

            {/* Edit User Dialog */}
            <Dialog open={editDialog.open} onClose={() => setEditDialog({ open: false, user: null })} maxWidth="sm" fullWidth>
                <DialogTitle>Edit User</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    {editDialog.user && (
                        <Box display="flex" flexDirection="column" gap={2} sx={{ mt: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                                Editing: <strong>{editDialog.user.username}</strong>
                            </Typography>

                            <TextField
                                label="First Name"
                                value={editDialog.user.first_name || ''}
                                onChange={(e) =>
                                    setEditDialog({
                                        ...editDialog,
                                        user: { ...editDialog.user, first_name: e.target.value },
                                    })
                                }
                                fullWidth
                                size="small"
                            />

                            <TextField
                                label="Last Name"
                                value={editDialog.user.last_name || ''}
                                onChange={(e) =>
                                    setEditDialog({
                                        ...editDialog,
                                        user: { ...editDialog.user, last_name: e.target.value },
                                    })
                                }
                                fullWidth
                                size="small"
                            />

                            <TextField
                                label="Email"
                                type="email"
                                value={editDialog.user.email || ''}
                                onChange={(e) =>
                                    setEditDialog({
                                        ...editDialog,
                                        user: { ...editDialog.user, email: e.target.value },
                                    })
                                }
                                fullWidth
                                size="small"
                            />

                            <TextField
                                label="University / Institution"
                                value={editDialog.user.university || ''}
                                onChange={(e) =>
                                    setEditDialog({
                                        ...editDialog,
                                        user: { ...editDialog.user, university: e.target.value },
                                    })
                                }
                                fullWidth
                                size="small"
                            />

                            <TextField
                                label="Faculty"
                                value={editDialog.user.faculty || ''}
                                onChange={(e) =>
                                    setEditDialog({
                                        ...editDialog,
                                        user: { ...editDialog.user, faculty: e.target.value },
                                    })
                                }
                                fullWidth
                                size="small"
                            />

                            <TextField
                                label="Phone"
                                value={editDialog.user.phone || ''}
                                onChange={(e) =>
                                    setEditDialog({
                                        ...editDialog,
                                        user: { ...editDialog.user, phone: e.target.value },
                                    })
                                }
                                fullWidth
                                size="small"
                            />

                            <TextField
                                label="Position"
                                value={editDialog.user.position || ''}
                                onChange={(e) =>
                                    setEditDialog({
                                        ...editDialog,
                                        user: { ...editDialog.user, position: e.target.value },
                                    })
                                }
                                fullWidth
                                size="small"
                            />

                            <FormControl fullWidth size="small">
                                <InputLabel>Role</InputLabel>
                                <Select
                                    value={editDialog.user.role || ''}
                                    label="Role"
                                    onChange={(e) =>
                                        setEditDialog({
                                            ...editDialog,
                                            user: { ...editDialog.user, role: e.target.value },
                                        })
                                    }
                                >
                                    <MenuItem value="student">Student</MenuItem>
                                    <MenuItem value="initiator">Initiator</MenuItem>
                                    <MenuItem value="delegate">Delegate</MenuItem>
                                    <MenuItem value="call_owner">Call Owner</MenuItem>
                                    <MenuItem value="admin">Admin</MenuItem>
                                    <MenuItem value="sub_admin">Sub-Administrator</MenuItem>
                                </Select>
                            </FormControl>

                            <FormControl fullWidth size="small">
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={editDialog.user.is_active ? 'active' : 'inactive'}
                                    label="Status"
                                    onChange={(e) =>
                                        setEditDialog({
                                            ...editDialog,
                                            user: { ...editDialog.user, is_active: e.target.value === 'active' },
                                        })
                                    }
                                >
                                    <MenuItem value="active">Active</MenuItem>
                                    <MenuItem value="inactive">Inactive</MenuItem>
                                </Select>
                            </FormControl>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditDialog({ open: false, user: null })}>Cancel</Button>
                    <Button variant="contained" onClick={handleEditUser}>
                        Save Changes
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete User Dialog */}
            <Dialog open={deleteDialog.open} onClose={handleCloseDeleteDialog} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ color: 'error.main' }}>
                    Delete User
                </DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    {deleteDialog.user && (
                        <Box display="flex" flexDirection="column" gap={2}>
                            <Alert severity="warning">
                                Are you sure you want to delete <strong>{deleteDialog.user.username}</strong> ({deleteDialog.user.email})?
                                This action cannot be undone.
                            </Alert>

                            {!codeSent ? (
                                <Box>
                                    <Typography variant="body2" sx={{ mb: 2 }}>
                                        A confirmation code will be sent to your email address. Click the button below to receive it.
                                    </Typography>
                                    <Button
                                        variant="outlined"
                                        startIcon={<EmailIcon />}
                                        onClick={handleSendDeleteCode}
                                        disabled={codeLoading}
                                        fullWidth
                                    >
                                        {codeLoading ? 'Sending...' : 'Send Confirmation Code'}
                                    </Button>
                                </Box>
                            ) : (
                                <Box>
                                    <Typography variant="body2" sx={{ mb: 1 }}>
                                        Enter the 6-digit code sent to your email:
                                    </Typography>
                                    <TextField
                                        label="Confirmation Code"
                                        value={confirmationCode}
                                        onChange={(e) => setConfirmationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        fullWidth
                                        inputProps={{ maxLength: 6, style: { textAlign: 'center', fontSize: '20px', letterSpacing: '8px' } }}
                                        placeholder="000000"
                                        disabled={deleteLoading}
                                        autoFocus
                                    />
                                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                                        Code is valid for 2 minutes
                                    </Typography>
                                </Box>
                            )}
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDeleteDialog} disabled={deleteLoading}>
                        Cancel
                    </Button>
                    {codeSent && (
                        <Button
                            variant="contained"
                            color="error"
                            onClick={handleConfirmDelete}
                            disabled={!confirmationCode || confirmationCode.length !== 6 || deleteLoading}
                        >
                            {deleteLoading ? 'Deleting...' : 'Confirm Delete'}
                        </Button>
                    )}
                </DialogActions>
            </Dialog>

            {/* User Details Dialog */}
            <Dialog
                open={userDetailsDialog.open}
                onClose={() => setUserDetailsDialog({ open: false, user: null, data: null, loading: false })}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle>
                    User Details: {userDetailsDialog.user?.username}
                </DialogTitle>
                <DialogContent>
                    {userDetailsDialog.loading ? (
                        <Box display="flex" justifyContent="center" p={4}>
                            <CircularProgress />
                        </Box>
                    ) : userDetailsDialog.data ? (
                        <Box sx={{ mt: 2 }}>
                            <Typography variant="h6" gutterBottom>
                                {userDetailsDialog.data.full_name || userDetailsDialog.data.username}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                {userDetailsDialog.data.email}
                            </Typography>

                            {/* Academic Details for e-UVT students (main + other enrollments) */}
                            {(userDetailsDialog.user?.study_type || userDetailsDialog.user?.study_program || userDetailsDialog.user?.study_year || (Array.isArray(userDetailsDialog.user?.other_contexts) && userDetailsDialog.user.other_contexts.length > 0)) && (
                                <Paper
                                    sx={{
                                        p: 2,
                                        mt: 2,
                                        mb: 2,
                                        background: 'linear-gradient(135deg, rgba(25, 118, 210, 0.1) 0%, rgba(156, 39, 176, 0.05) 100%)',
                                        border: '1px solid rgba(25, 118, 210, 0.2)',
                                    }}
                                >
                                    <Box display="flex" alignItems="center" gap={1} mb={1.5}>
                                        <SchoolIcon sx={{ color: 'primary.main', fontSize: 20 }} />
                                        <Typography variant="subtitle2" fontWeight="bold">
                                            Academic Details (e-UVT)
                                        </Typography>
                                        <Chip
                                            label="e-UVT"
                                            size="small"
                                            sx={{
                                                height: 18,
                                                fontSize: '0.65rem',
                                                bgcolor: 'rgba(0, 200, 83, 0.15)',
                                                color: '#00c853',
                                                border: '1px solid rgba(0, 200, 83, 0.3)',
                                            }}
                                        />
                                    </Box>
                                    <Grid container spacing={2}>
                                        {userDetailsDialog.user?.faculty && (
                                            <Grid item xs={12}>
                                                <Typography variant="caption" color="text.secondary">Faculty</Typography>
                                                <Typography variant="body2" fontWeight="bold">{userDetailsDialog.user.faculty}</Typography>
                                            </Grid>
                                        )}
                                        {userDetailsDialog.user?.study_year && (
                                            <Grid item xs={6} sm={3}>
                                                <Typography variant="caption" color="text.secondary">Year</Typography>
                                                <Typography variant="body2" fontWeight="bold">{userDetailsDialog.user.study_year}</Typography>
                                            </Grid>
                                        )}
                                        {userDetailsDialog.user?.study_type && (
                                            <Grid item xs={6} sm={9}>
                                                <Typography variant="caption" color="text.secondary">Study Type</Typography>
                                                <Typography variant="body2">{userDetailsDialog.user.study_type}</Typography>
                                            </Grid>
                                        )}
                                        {userDetailsDialog.user?.study_program && (
                                            <Grid item xs={6} sm={6}>
                                                <Typography variant="caption" color="text.secondary">Program</Typography>
                                                <Typography variant="body2">{userDetailsDialog.user.study_program}</Typography>
                                            </Grid>
                                        )}
                                        {userDetailsDialog.user?.specialization && (
                                            <Grid item xs={6} sm={6}>
                                                <Typography variant="caption" color="text.secondary">Specialization</Typography>
                                                <Typography variant="body2">{userDetailsDialog.user.specialization}</Typography>
                                            </Grid>
                                        )}
                                    </Grid>
                                    {/* Other enrollments */}
                                    {Array.isArray(userDetailsDialog.user?.other_contexts) && userDetailsDialog.user.other_contexts.length > 0 && (
                                        <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid rgba(0,0,0,0.08)' }}>
                                            <Typography variant="caption" color="text.secondary" fontWeight="bold" sx={{ display: 'block', mb: 1 }}>
                                                Other enrollments
                                            </Typography>
                                            <Stack spacing={1}>
                                                {userDetailsDialog.user.other_contexts.map((raw, idx) => {
                                                    if (typeof raw !== 'string' || !raw.trim()) return null;
                                                    const parts = raw.split('|');
                                                    const faculty = parts[0]?.trim() || '';
                                                    const studyType = parts[1]?.trim() || '';
                                                    const program = parts[2]?.trim() || '';
                                                    const specialization = parts[3]?.trim() || '';
                                                    const year = parts[5]?.trim() || '';
                                                    return (
                                                        <Box key={idx} sx={{ pl: 1, borderLeft: '2px solid rgba(0,0,0,0.12)' }}>
                                                            {faculty && (
                                                                <Typography variant="body2" fontWeight="bold">{faculty}</Typography>
                                                            )}
                                                            <Typography variant="caption" color="text.secondary">
                                                                {[year && `Year ${year}`, studyType, program, specialization].filter(Boolean).join(' · ')}
                                                            </Typography>
                                                        </Box>
                                                    );
                                                })}
                                            </Stack>
                                        </Box>
                                    )}
                                </Paper>
                            )}

                            <Box sx={{ mt: 3 }}>
                                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <PeopleIcon sx={{ fontSize: 20 }} />
                                    Teams ({userDetailsDialog.data.teams_count})
                                </Typography>
                                {userDetailsDialog.data.teams.length === 0 ? (
                                    <Typography variant="body2" color="text.secondary">
                                        No teams created
                                    </Typography>
                                ) : (
                                    userDetailsDialog.data.teams.map((team) => (
                                        <Paper key={team.team_id} sx={{ p: 2, mb: 2 }}>
                                            <Typography variant="subtitle1" fontWeight="bold">
                                                {team.team_name}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                Code: {team.team_code} | Members: {team.members_count}
                                                {team.is_leader && ' | Leader'}
                                                {team.is_founder && ' | Founder'}
                                            </Typography>
                                            <Box sx={{ mt: 1 }}>
                                                <Typography variant="caption" color="text.secondary">
                                                    Members:
                                                </Typography>
                                                {team.members.map((member) => (
                                                    <Chip
                                                        key={member.user_id}
                                                        label={`${member.full_name || member.username}${member.is_leader ? ' (Leader)' : ''}${member.is_founder ? ' (Founder)' : ''}`}
                                                        size="small"
                                                        sx={{ mr: 0.5, mt: 0.5 }}
                                                        color={member.is_founder ? 'primary' : member.is_leader ? 'secondary' : 'default'}
                                                    />
                                                ))}
                                            </Box>
                                        </Paper>
                                    ))
                                )}
                            </Box>

                            <Box sx={{ mt: 3 }}>
                                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <EmojiObjectsIcon sx={{ fontSize: 20 }} />
                                    Created Ideas/Posts ({userDetailsDialog.data.posts_count})
                                </Typography>
                                {userDetailsDialog.data.posts.length === 0 ? (
                                    <Typography variant="body2" color="text.secondary">
                                        No ideas/posts created
                                    </Typography>
                                ) : (
                                    userDetailsDialog.data.posts.map((post) => (
                                        <Paper key={post.post_id} sx={{ p: 2, mb: 2 }}>
                                            <Box display="flex" justifyContent="space-between" alignItems="start" mb={1}>
                                                <Typography variant="subtitle1" fontWeight="bold">
                                                    {post.post_name}
                                                </Typography>
                                                <Chip
                                                    label={post.status === 'pending' ? 'Pending' : post.status === 'accepted' ? 'Accepted' : 'Rejected'}
                                                    size="small"
                                                    color={post.status === 'pending' ? 'warning' : post.status === 'accepted' ? 'success' : 'error'}
                                                />
                                            </Box>
                                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                                {new Date(post.start_date).toLocaleDateString()} - {new Date(post.end_date).toLocaleDateString()}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                                Max Users: {post.max_users} | Current: {post.current_users}
                                            </Typography>

                                            <Box sx={{ mt: 1.5 }}>
                                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                                                    <Typography variant="caption" fontWeight="bold">
                                                        Individual Applications:
                                                    </Typography>
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        startIcon={<VisibilityIcon />}
                                                        onClick={() => setApplicationsDialog({
                                                            open: true,
                                                            post: post,
                                                            applications: {
                                                                type: 'individual',
                                                                list: post.individual_applications.list || []
                                                            }
                                                        })}
                                                        disabled={post.individual_applications.total === 0}
                                                    >
                                                        View ({post.individual_applications.total})
                                                    </Button>
                                                </Box>
                                                <Typography variant="body2" color="text.secondary">
                                                    Pending: {post.individual_applications.pending} |
                                                    Accepted: <span style={{ color: '#4caf50' }}>{post.individual_applications.accepted}</span> |
                                                    Rejected: <span style={{ color: '#f44336' }}>{post.individual_applications.rejected}</span>
                                                    {post.individual_applications.withdrawn > 0 && (
                                                        <> | Withdrawn: {post.individual_applications.withdrawn}</>
                                                    )}
                                                </Typography>
                                            </Box>

                                            <Box sx={{ mt: 1 }}>
                                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                                                    <Typography variant="caption" fontWeight="bold">
                                                        Team Applications:
                                                    </Typography>
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        startIcon={<VisibilityIcon />}
                                                        onClick={() => setApplicationsDialog({
                                                            open: true,
                                                            post: post,
                                                            applications: {
                                                                type: 'team',
                                                                list: post.team_applications.list || []
                                                            }
                                                        })}
                                                        disabled={post.team_applications.total === 0}
                                                    >
                                                        View ({post.team_applications.total})
                                                    </Button>
                                                </Box>
                                                <Typography variant="body2" color="text.secondary">
                                                    Pending: {post.team_applications.pending} |
                                                    Accepted: <span style={{ color: '#4caf50' }}>{post.team_applications.accepted}</span> |
                                                    Rejected: <span style={{ color: '#f44336' }}>{post.team_applications.rejected}</span>
                                                    {post.team_applications.withdrawn > 0 && (
                                                        <> | Withdrawn: {post.team_applications.withdrawn}</>
                                                    )}
                                                </Typography>
                                            </Box>
                                        </Paper>
                                    ))
                                )}
                            </Box>
                        </Box>
                    ) : null}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setUserDetailsDialog({ open: false, user: null, data: null, loading: false })}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Applications Details Dialog */}
            <Dialog
                open={applicationsDialog.open}
                onClose={() => setApplicationsDialog({ open: false, post: null, applications: null })}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle>
                    {applicationsDialog.applications?.type === 'individual' ? 'Individual' : 'Team'} Applications
                    {applicationsDialog.post && ` - ${applicationsDialog.post.post_name}`}
                </DialogTitle>
                <DialogContent>
                    {applicationsDialog.applications && (
                        <Box sx={{ mt: 2 }}>
                            {applicationsDialog.applications.list.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">
                                    No {applicationsDialog.applications.type} applications
                                </Typography>
                            ) : (
                                applicationsDialog.applications.list.map((app) => (
                                    <Paper key={app.application_id} sx={{ p: 2, mb: 2 }}>
                                        {applicationsDialog.applications.type === 'individual' ? (
                                            <>
                                                <Box display="flex" justifyContent="space-between" alignItems="start" mb={1}>
                                                    <Box>
                                                        <Typography variant="subtitle1" fontWeight="bold">
                                                            {app.full_name || app.username}
                                                        </Typography>
                                                        <Typography variant="body2" color="text.secondary">
                                                            @{app.username} | {app.email}
                                                        </Typography>
                                                    </Box>
                                                    <Chip
                                                        label={app.status}
                                                        size="small"
                                                        color={
                                                            app.status === 'accepted' ? 'success' :
                                                                app.status === 'rejected' ? 'error' :
                                                                    app.status === 'withdrawn' ? 'default' : 'warning'
                                                        }
                                                    />
                                                </Box>
                                                {app.applied_at && (
                                                    <Typography variant="caption" color="text.secondary">
                                                        Applied: {new Date(app.applied_at).toLocaleString()}
                                                    </Typography>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <Box display="flex" justifyContent="space-between" alignItems="start" mb={1}>
                                                    <Box>
                                                        <Typography variant="subtitle1" fontWeight="bold">
                                                            {app.team_name}
                                                        </Typography>
                                                        <Typography variant="body2" color="text.secondary">
                                                            Code: {app.team_code} | Members: {app.members_count}
                                                        </Typography>
                                                        <Typography variant="body2" color="text.secondary">
                                                            Applied by: {app.applied_by_name || app.applied_by_username}
                                                        </Typography>
                                                    </Box>
                                                    <Chip
                                                        label={app.status}
                                                        size="small"
                                                        color={
                                                            app.status === 'accepted' ? 'success' :
                                                                app.status === 'rejected' ? 'error' :
                                                                    app.status === 'withdrawn' ? 'default' : 'warning'
                                                        }
                                                    />
                                                </Box>
                                                {app.applied_at && (
                                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                                                        Applied: {new Date(app.applied_at).toLocaleString()}
                                                    </Typography>
                                                )}
                                                <Box sx={{ mt: 1 }}>
                                                    <Typography variant="caption" fontWeight="bold" sx={{ display: 'block', mb: 0.5 }}>
                                                        Team Members:
                                                    </Typography>
                                                    {app.members.map((member) => (
                                                        <Chip
                                                            key={member.user_id}
                                                            label={`${member.full_name || member.username}${member.is_leader ? ' (Leader)' : ''}${member.is_founder ? ' (Founder)' : ''}`}
                                                            size="small"
                                                            sx={{ mr: 0.5, mb: 0.5 }}
                                                            color={member.is_founder ? 'primary' : member.is_leader ? 'secondary' : 'default'}
                                                        />
                                                    ))}
                                                </Box>
                                            </>
                                        )}
                                    </Paper>
                                ))
                            )}
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setApplicationsDialog({ open: false, post: null, applications: null })}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Snackbar */}
            <Snackbar
                open={snackbar.open}
                autoHideDuration={4000}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
            >
                <Alert severity={snackbar.severity}>{snackbar.message}</Alert>
            </Snackbar>
        </Box>
    );
}
