import React, { useState, useEffect, useRef } from 'react';
import {
    Box, Typography, Paper, Button, TextField, CircularProgress,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    TablePagination, IconButton, Chip, Dialog, DialogTitle, DialogContent,
    DialogActions, FormControl, InputLabel, Select, MenuItem, Grid,
    Card, CardContent, Alert, Snackbar, InputAdornment, Tooltip
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Search as SearchIcon,
    Upload as UploadIcon,
    Download as DownloadIcon,
    Business as BusinessIcon,
    School as SchoolIcon,
    Apartment as ApartmentIcon,
    AccountBalance as AccountBalanceIcon,
    Science as ScienceIcon,
    MoreHoriz as MoreHorizIcon,
    Refresh as RefreshIcon
} from '@mui/icons-material';
import { authFetch } from '../../../Auth/Utilities/authFetch';

const INSTITUTION_TYPE_ICONS = {
    university: <SchoolIcon fontSize="small" sx={{ color: '#2196f3' }} />,
    company: <BusinessIcon fontSize="small" sx={{ color: '#4caf50' }} />,
    ngo: <ApartmentIcon fontSize="small" sx={{ color: '#ff9800' }} />,
    government: <AccountBalanceIcon fontSize="small" sx={{ color: '#9c27b0' }} />,
    research: <ScienceIcon fontSize="small" sx={{ color: '#00bcd4' }} />,
    other: <MoreHorizIcon fontSize="small" sx={{ color: '#757575' }} />,
};

const INSTITUTION_TYPE_COLORS = {
    university: '#2196f3',
    company: '#4caf50',
    ngo: '#ff9800',
    government: '#9c27b0',
    research: '#00bcd4',
    other: '#757575',
};

export default function InstitutionsManagement({ isReadOnlyAdmin = false }) {
    const [institutions, setInstitutions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    // Dialog states
    const [addDialog, setAddDialog] = useState(false);
    const [editDialog, setEditDialog] = useState({ open: false, institution: null });
    const [deleteDialog, setDeleteDialog] = useState({ open: false, institution: null });
    const [importDialog, setImportDialog] = useState(false);

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        short_name: '',
        institution_type: 'company',
        aliases: '',
        city: '',
        country: 'Romania',
        website: '',
    });

    // Import state
    const [importFile, setImportFile] = useState(null);
    const [importLoading, setImportLoading] = useState(false);
    const [importResult, setImportResult] = useState(null);
    const fileInputRef = useRef(null);

    // Snackbar
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

    // Institution types from backend
    const [institutionTypes, setInstitutionTypes] = useState([]);

    useEffect(() => {
        fetchInstitutions();
        fetchInstitutionTypes();
    }, []);

    const fetchInstitutions = async () => {
        setLoading(true);
        try {
            const res = await authFetch('/auth/institutions/', { method: 'GET' });
            if (res.ok) {
                const data = await res.json();
                setInstitutions(data);
            }
        } catch (error) {
            console.error('Error fetching institutions:', error);
            setSnackbar({ open: true, message: 'Failed to fetch institutions', severity: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const fetchInstitutionTypes = async () => {
        try {
            const res = await authFetch('/auth/institutions/types/', { method: 'GET' });
            if (res.ok) {
                const data = await res.json();
                setInstitutionTypes(data);
            }
        } catch (error) {
            console.error('Error fetching institution types:', error);
        }
    };

    const handleAddInstitution = async () => {
        try {
            const aliases = formData.aliases ? formData.aliases.split(',').map(a => a.trim()).filter(a => a) : [];
            const res = await authFetch('/auth/institutions/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    aliases,
                }),
            });

            if (res.ok) {
                setSnackbar({ open: true, message: 'Institution created successfully', severity: 'success' });
                setAddDialog(false);
                resetForm();
                fetchInstitutions();
            } else {
                const error = await res.json();
                setSnackbar({ open: true, message: error.name || 'Failed to create institution', severity: 'error' });
            }
        } catch (error) {
            console.error('Error creating institution:', error);
            setSnackbar({ open: true, message: 'Failed to create institution', severity: 'error' });
        }
    };

    const handleEditInstitution = async () => {
        try {
            const aliases = formData.aliases ? formData.aliases.split(',').map(a => a.trim()).filter(a => a) : [];
            const res = await authFetch(`/auth/institutions/${editDialog.institution.id}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    aliases,
                }),
            });

            if (res.ok) {
                setSnackbar({ open: true, message: 'Institution updated successfully', severity: 'success' });
                setEditDialog({ open: false, institution: null });
                resetForm();
                fetchInstitutions();
            } else {
                const error = await res.json();
                setSnackbar({ open: true, message: error.name || 'Failed to update institution', severity: 'error' });
            }
        } catch (error) {
            console.error('Error updating institution:', error);
            setSnackbar({ open: true, message: 'Failed to update institution', severity: 'error' });
        }
    };

    const handleDeleteInstitution = async () => {
        try {
            const res = await authFetch(`/auth/institutions/${deleteDialog.institution.id}/`, {
                method: 'DELETE',
            });

            if (res.ok || res.status === 204) {
                setSnackbar({ open: true, message: 'Institution deleted successfully', severity: 'success' });
                setDeleteDialog({ open: false, institution: null });
                fetchInstitutions();
            } else {
                setSnackbar({ open: true, message: 'Failed to delete institution', severity: 'error' });
            }
        } catch (error) {
            console.error('Error deleting institution:', error);
            setSnackbar({ open: true, message: 'Failed to delete institution', severity: 'error' });
        }
    };

    const handleImportCSV = async () => {
        if (!importFile) return;

        setImportLoading(true);
        setImportResult(null);

        try {
            const formData = new FormData();
            formData.append('file', importFile);

            const res = await authFetch('/auth/institutions/import/', {
                method: 'POST',
                body: formData,
            });

            const result = await res.json();

            if (res.ok) {
                setImportResult(result);
                setSnackbar({ open: true, message: result.message, severity: 'success' });
                fetchInstitutions();
            } else {
                setSnackbar({ open: true, message: result.error || 'Import failed', severity: 'error' });
            }
        } catch (error) {
            console.error('Error importing CSV:', error);
            setSnackbar({ open: true, message: 'Failed to import CSV', severity: 'error' });
        } finally {
            setImportLoading(false);
        }
    };

    const downloadCSVTemplate = () => {
        const template = 'name,short_name,institution_type,city,country,website,aliases\n"West University of Timisoara","UVT","university","Timisoara","Romania","https://uvt.ro","Universitatea de Vest|UVT"\n"Example Company SRL","EC","company","Bucharest","Romania","",""\n';
        const blob = new Blob([template], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'institutions_template.csv';
        a.click();
        window.URL.revokeObjectURL(url);
    };

    const resetForm = () => {
        setFormData({
            name: '',
            short_name: '',
            institution_type: 'company',
            aliases: '',
            city: '',
            country: 'Romania',
            website: '',
        });
    };

    const openEditDialog = (institution) => {
        setFormData({
            name: institution.name || '',
            short_name: institution.short_name || '',
            institution_type: institution.institution_type || 'company',
            aliases: (institution.aliases || []).join(', '),
            city: institution.city || '',
            country: institution.country || 'Romania',
            website: institution.website || '',
        });
        setEditDialog({ open: true, institution });
    };

    // Filter institutions
    const filteredInstitutions = institutions.filter(inst => {
        const matchesSearch =
            inst.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (inst.short_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (inst.city || '').toLowerCase().includes(searchQuery.toLowerCase());

        const matchesType = typeFilter === 'all' || inst.institution_type === typeFilter;

        return matchesSearch && matchesType;
    });

    // Statistics
    const stats = {
        total: institutions.length,
        universities: institutions.filter(i => i.institution_type === 'university').length,
        companies: institutions.filter(i => i.institution_type === 'company').length,
        ngos: institutions.filter(i => i.institution_type === 'ngo').length,
        other: institutions.filter(i => !['university', 'company', 'ngo'].includes(i.institution_type)).length,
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
                <Grid item xs={6} sm={4} md={2.4}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" color="primary">
                                {stats.total}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Total
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={4} md={2.4}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#2196f3' }}>
                                {stats.universities}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Universities
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={4} md={2.4}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#4caf50' }}>
                                {stats.companies}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Companies
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={4} md={2.4}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#ff9800' }}>
                                {stats.ngos}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                NGOs
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={6} sm={4} md={2.4}>
                    <Card sx={{ bgcolor: 'background.paper' }}>
                        <CardContent sx={{ textAlign: 'center', py: 2 }}>
                            <Typography variant="h4" fontWeight="bold" sx={{ color: '#757575' }}>
                                {stats.other}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Other
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Filters and Actions */}
            <Paper sx={{ p: 2, mb: 3 }}>
                <Box display="flex" gap={2} flexWrap="wrap" alignItems="center">
                    <TextField
                        size="small"
                        placeholder="Search by name, short name, city..."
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
                        <InputLabel>Type</InputLabel>
                        <Select
                            value={typeFilter}
                            label="Type"
                            onChange={(e) => setTypeFilter(e.target.value)}
                        >
                            <MenuItem value="all">All Types</MenuItem>
                            <MenuItem value="university">University</MenuItem>
                            <MenuItem value="company">Company</MenuItem>
                            <MenuItem value="ngo">NGO</MenuItem>
                            <MenuItem value="government">Government</MenuItem>
                            <MenuItem value="research">Research</MenuItem>
                            <MenuItem value="other">Other</MenuItem>
                        </Select>
                    </FormControl>

                    <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
                        <Tooltip title="Refresh">
                            <IconButton onClick={fetchInstitutions} size="small">
                                <RefreshIcon />
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Download CSV template for bulk import">
                            <Button
                                variant="outlined"
                                color="secondary"
                                startIcon={<DownloadIcon />}
                                onClick={downloadCSVTemplate}
                            >
                                Download Template
                            </Button>
                        </Tooltip>
                        {!isReadOnlyAdmin && (
                            <>
                                <Button
                                    variant="outlined"
                                    startIcon={<UploadIcon />}
                                    onClick={() => setImportDialog(true)}
                                >
                                    Import CSV
                                </Button>
                                <Button
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    onClick={() => { resetForm(); setAddDialog(true); }}
                                >
                                    Add Institution
                                </Button>
                            </>
                        )}
                    </Box>
                </Box>
            </Paper>

            {/* Institutions Table */}
            <Paper>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Name</TableCell>
                                <TableCell>Short Name</TableCell>
                                <TableCell>Type</TableCell>
                                <TableCell>City</TableCell>
                                <TableCell>Country</TableCell>
                                <TableCell>Aliases</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filteredInstitutions
                                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                                .map((institution) => (
                                    <TableRow key={institution.id} hover>
                                        <TableCell>
                                            <Box display="flex" alignItems="center" gap={1}>
                                                {INSTITUTION_TYPE_ICONS[institution.institution_type] || INSTITUTION_TYPE_ICONS.other}
                                                <Typography variant="body2" fontWeight={500}>
                                                    {institution.name}
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            {institution.short_name && (
                                                <Chip
                                                    label={institution.short_name}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: INSTITUTION_TYPE_COLORS[institution.institution_type] + '20',
                                                        color: INSTITUTION_TYPE_COLORS[institution.institution_type],
                                                        fontWeight: 600
                                                    }}
                                                />
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={institution.institution_type}
                                                size="small"
                                                color={
                                                    institution.institution_type === 'university' ? 'primary' :
                                                        institution.institution_type === 'company' ? 'success' :
                                                            institution.institution_type === 'ngo' ? 'warning' : 'default'
                                                }
                                            />
                                        </TableCell>
                                        <TableCell>{institution.city || '—'}</TableCell>
                                        <TableCell>{institution.country || '—'}</TableCell>
                                        <TableCell>
                                            {institution.aliases && institution.aliases.length > 0 ? (
                                                <Tooltip title={institution.aliases.join(', ')}>
                                                    <Chip
                                                        label={`${institution.aliases.length} alias${institution.aliases.length > 1 ? 'es' : ''}`}
                                                        size="small"
                                                        variant="outlined"
                                                    />
                                                </Tooltip>
                                            ) : '—'}
                                        </TableCell>
                                        <TableCell align="right">
                                            {!isReadOnlyAdmin && (
                                                <>
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => openEditDialog(institution)}
                                                        color="primary"
                                                    >
                                                        <EditIcon fontSize="small" />
                                                    </IconButton>
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => setDeleteDialog({ open: true, institution })}
                                                        color="error"
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            {filteredInstitutions.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                                        <Typography color="text.secondary">
                                            No institutions found
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
                <TablePagination
                    component="div"
                    count={filteredInstitutions.length}
                    page={page}
                    onPageChange={(e, newPage) => setPage(newPage)}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
                    rowsPerPageOptions={[5, 10, 25, 50]}
                />
            </Paper>

            {/* Add/Edit Dialog */}
            <Dialog
                open={addDialog || editDialog.open}
                onClose={() => { setAddDialog(false); setEditDialog({ open: false, institution: null }); }}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>
                    {editDialog.open ? 'Edit Institution' : 'Add New Institution'}
                </DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12}>
                            <TextField
                                label="Name *"
                                fullWidth
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="West University of Timisoara"
                            />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField
                                label="Short Name"
                                fullWidth
                                value={formData.short_name}
                                onChange={(e) => setFormData({ ...formData, short_name: e.target.value })}
                                placeholder="UVT"
                            />
                        </Grid>
                        <Grid item xs={6}>
                            <FormControl fullWidth>
                                <InputLabel>Type</InputLabel>
                                <Select
                                    value={formData.institution_type}
                                    label="Type"
                                    onChange={(e) => setFormData({ ...formData, institution_type: e.target.value })}
                                >
                                    <MenuItem value="university">University</MenuItem>
                                    <MenuItem value="company">Company</MenuItem>
                                    <MenuItem value="ngo">NGO / Non-Profit</MenuItem>
                                    <MenuItem value="government">Government Agency</MenuItem>
                                    <MenuItem value="research">Research Institute</MenuItem>
                                    <MenuItem value="other">Other</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={6}>
                            <TextField
                                label="City"
                                fullWidth
                                value={formData.city}
                                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                placeholder="Timisoara"
                            />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField
                                label="Country"
                                fullWidth
                                value={formData.country}
                                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                                placeholder="Romania"
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                label="Website"
                                fullWidth
                                value={formData.website}
                                onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                                placeholder="https://uvt.ro"
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                label="Aliases (comma-separated)"
                                fullWidth
                                value={formData.aliases}
                                onChange={(e) => setFormData({ ...formData, aliases: e.target.value })}
                                placeholder="Universitatea de Vest, UVT, West University"
                                helperText="Alternative names for this institution, separated by commas"
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => { setAddDialog(false); setEditDialog({ open: false, institution: null }); }}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={editDialog.open ? handleEditInstitution : handleAddInstitution}
                        disabled={!formData.name}
                    >
                        {editDialog.open ? 'Save Changes' : 'Add Institution'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, institution: null })}>
                <DialogTitle>Delete Institution</DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete <strong>{deleteDialog.institution?.name}</strong>?
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        This action cannot be undone.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialog({ open: false, institution: null })}>
                        Cancel
                    </Button>
                    <Button color="error" variant="contained" onClick={handleDeleteInstitution}>
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Import CSV Dialog */}
            <Dialog open={importDialog} onClose={() => { setImportDialog(false); setImportFile(null); setImportResult(null); }} maxWidth="sm" fullWidth>
                <DialogTitle>Import Institutions from CSV</DialogTitle>
                <DialogContent>
                    <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            Upload a CSV file with the following columns:
                        </Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', bgcolor: 'grey.100', p: 1, borderRadius: 1 }}>
                            name, short_name, institution_type, city, country, website, aliases
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                            For aliases, use pipe (|) to separate multiple values: "Alias1|Alias2|Alias3"
                        </Typography>
                    </Box>

                    <Button
                        variant="outlined"
                        startIcon={<DownloadIcon />}
                        onClick={downloadCSVTemplate}
                        sx={{ mb: 2 }}
                    >
                        Download Template
                    </Button>

                    <Box
                        sx={{
                            border: '2px dashed',
                            borderColor: 'grey.300',
                            borderRadius: 2,
                            p: 3,
                            textAlign: 'center',
                            cursor: 'pointer',
                            '&:hover': { borderColor: 'primary.main', bgcolor: 'primary.50' }
                        }}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <input
                            type="file"
                            accept=".csv"
                            ref={fileInputRef}
                            style={{ display: 'none' }}
                            onChange={(e) => setImportFile(e.target.files[0])}
                        />
                        <UploadIcon sx={{ fontSize: 40, color: 'grey.500', mb: 1 }} />
                        <Typography>
                            {importFile ? importFile.name : 'Click to select CSV file'}
                        </Typography>
                    </Box>

                    {importResult && (
                        <Alert severity="success" sx={{ mt: 2 }}>
                            <Typography variant="body2">
                                {importResult.message}
                            </Typography>
                            {importResult.errors && importResult.errors.length > 0 && (
                                <Box sx={{ mt: 1 }}>
                                    <Typography variant="caption" color="error">
                                        Errors: {importResult.errors.join(', ')}
                                    </Typography>
                                </Box>
                            )}
                        </Alert>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => { setImportDialog(false); setImportFile(null); setImportResult(null); }}>
                        Close
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleImportCSV}
                        disabled={!importFile || importLoading}
                        startIcon={importLoading ? <CircularProgress size={16} /> : <UploadIcon />}
                    >
                        {importLoading ? 'Importing...' : 'Import'}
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
