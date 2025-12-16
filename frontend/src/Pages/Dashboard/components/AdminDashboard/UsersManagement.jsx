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
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PersonIcon from '@mui/icons-material/Person';
import SchoolIcon from '@mui/icons-material/School';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import EmojiObjectsIcon from '@mui/icons-material/EmojiObjects';
import DescriptionIcon from '@mui/icons-material/Description';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EditIcon from '@mui/icons-material/Edit';
import { authFetch } from '../../../Auth/Utilities/authFetch';

const getRoleIcon = (role) => {
    switch (role) {
        case 'admin':
            return <AdminPanelSettingsIcon fontSize="small" sx={{ color: '#4caf50' }} />;
        case 'initiator':
            return <EmojiObjectsIcon fontSize="small" sx={{ color: '#ff9800' }} />;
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
        case 'initiator':
            return 'warning';
        case 'student':
            return 'primary';
        default:
            return 'default';
    }
};

export default function UsersManagement() {
    const [users, setUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [editDialog, setEditDialog] = useState({ open: false, user: null });
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await authFetch('/auth/users/', { method: 'GET' });
            const data = await res.json();
            setUsers(data);
            setFilteredUsers(data);
        } catch (error) {
            console.error('Error fetching users:', error);
            setSnackbar({ open: true, message: 'Failed to fetch users', severity: 'error' });
        } finally {
            setLoading(false);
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
                    (user.faculty && user.faculty.toLowerCase().includes(query))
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
                    role: editDialog.user.role,
                    is_active: editDialog.user.is_active,
                }),
            });

            if (res.ok) {
                setSnackbar({ open: true, message: 'User updated successfully', severity: 'success' });
                fetchUsers();
            } else {
                setSnackbar({ open: true, message: 'Failed to update user', severity: 'error' });
            }
        } catch (error) {
            console.error('Error updating user:', error);
            setSnackbar({ open: true, message: 'Failed to update user', severity: 'error' });
        }

        setEditDialog({ open: false, user: null });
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
        admins: users.filter((u) => u.role === 'admin').length,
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
                            <MenuItem value="admin">Admin</MenuItem>
                        </Select>
                    </FormControl>
                    <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto' }}>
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
                                        <Tooltip title="Edit User">
                                            <IconButton
                                                size="small"
                                                onClick={() => setEditDialog({ open: true, user: { ...user } })}
                                            >
                                                <EditIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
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
                    rowsPerPageOptions={[5, 10, 25, 50]}
                />
            </TableContainer>

            {/* Edit User Dialog */}
            <Dialog open={editDialog.open} onClose={() => setEditDialog({ open: false, user: null })}>
                <DialogTitle>Edit User</DialogTitle>
                <DialogContent sx={{ minWidth: 400, pt: 2 }}>
                    {editDialog.user && (
                        <Box display="flex" flexDirection="column" gap={2} sx={{ mt: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                                Editing: <strong>{editDialog.user.username}</strong> ({editDialog.user.email})
                            </Typography>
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
                                    <MenuItem value="admin">Admin</MenuItem>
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
