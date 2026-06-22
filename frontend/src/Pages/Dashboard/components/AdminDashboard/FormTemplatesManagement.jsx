import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    List,
    ListItem,
    ListItemText,
    Paper,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import { authFetch } from '../../../Auth/Utilities/authFetch';

const EMPTY_TEMPLATE = {
    id: null,
    title: '',
    description: '',
    schemaText: JSON.stringify([
        { id: 'q1', label: 'How would you rate this challenge experience?', type: 'rating', required: true, options: [1, 2, 3, 4, 5] },
    ], null, 2),
};

export default function FormTemplatesManagement({ isReadOnlyAdmin = false }) {
    const [templates, setTemplates] = useState([]);
    const [calls, setCalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(EMPTY_TEMPLATE);
    const [error, setError] = useState('');
    const [resultsDialog, setResultsDialog] = useState({ open: false, call: null, loading: false, rows: [], error: '' });

    const canEdit = !isReadOnlyAdmin;

    const loadAll = async () => {
        setLoading(true);
        setError('');
        try {
            const [templatesRes, callsRes] = await Promise.all([
                authFetch('/applications/form-templates/', { method: 'GET' }),
                authFetch('/applications/call-forms/', { method: 'GET' }),
            ]);
            const templatesData = await templatesRes.json().catch(() => []);
            const callsData = await callsRes.json().catch(() => []);
            if (!templatesRes.ok) throw new Error(templatesData?.error || 'Failed to load form templates.');
            if (!callsRes.ok) throw new Error(callsData?.error || 'Failed to load call form assignments.');
            setTemplates(Array.isArray(templatesData) ? templatesData : []);
            setCalls(Array.isArray(callsData) ? callsData : []);
        } catch (loadError) {
            setError(loadError.message || 'Failed to load form templates.');
            setTemplates([]);
            setCalls([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const templateCountText = useMemo(() => `${templates.length} template(s)`, [templates.length]);

    const handleEditTemplate = (template) => {
        setEditing({
            id: template.id,
            title: template.title || '',
            description: template.description || '',
            schemaText: JSON.stringify(template.schema || [], null, 2),
        });
    };

    const handleReset = () => {
        setEditing(EMPTY_TEMPLATE);
    };

    const handleSave = async () => {
        setSaving(true);
        setError('');
        try {
            const schema = JSON.parse(editing.schemaText);
            const payload = {
                title: editing.title,
                description: editing.description,
                schema,
            };
            const endpoint = editing.id ? `/applications/form-templates/${editing.id}/` : '/applications/form-templates/';
            const method = editing.id ? 'PUT' : 'POST';
            const res = await authFetch(endpoint, {
                method,
                body: JSON.stringify(payload),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data?.error || 'Failed to save template.');
            handleReset();
            await loadAll();
        } catch (saveError) {
            setError(saveError.message || 'Failed to save template.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteTemplate = async (templateId) => {
        if (!window.confirm('Delete this template? Calls using it will lose template assignment.')) {
            return;
        }
        try {
            const res = await authFetch(`/applications/form-templates/${templateId}/`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Delete failed.');
            if (editing.id === templateId) handleReset();
            await loadAll();
        } catch (deleteError) {
            setError(deleteError.message || 'Failed to delete template.');
        }
    };

    const downloadFromEndpoint = async (endpoint, fallbackName) => {
        const res = await authFetch(endpoint, { method: 'GET' });
        if (!res.ok) {
            const payload = await res.json().catch(() => ({}));
            throw new Error(payload?.error || 'Export failed.');
        }
        const blob = await res.blob();
        const disposition = res.headers.get('content-disposition') || '';
        const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
        const filename = filenameMatch?.[1] || fallbackName;
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    };

    const openResultsDialog = async (call) => {
        setResultsDialog({ open: true, call, loading: true, rows: [], error: '' });
        try {
            const res = await authFetch(`/applications/call-forms/${call.call_id}/results/`, { method: 'GET' });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data?.error || 'Failed to load results.');
            setResultsDialog({ open: true, call, loading: false, rows: Array.isArray(data.results) ? data.results : [], error: '' });
        } catch (dialogError) {
            setResultsDialog({ open: true, call, loading: false, rows: [], error: dialogError.message || 'Failed to load results.' });
        }
    };

    return (
        <Box>
            <Typography variant="h5" fontWeight={600} sx={{ mb: 1 }}>Form Templates</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
                Create reusable forms, attach them to calls in the call wizard, and export explicit or synthetic results.
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            {loading ? (
                <CircularProgress />
            ) : (
                <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2.5}>
                    <Paper sx={{ p: 2.5, flex: '1 1 45%' }}>
                        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>Templates ({templateCountText})</Typography>
                        <List dense sx={{ maxHeight: 420, overflow: 'auto' }}>
                            {templates.map((template) => (
                                <ListItem key={template.id} divider secondaryAction={
                                    <Stack direction="row" spacing={1}>
                                        {canEdit && (
                                            <Button size="small" variant="outlined" onClick={() => handleEditTemplate(template)}>Edit</Button>
                                        )}
                                        {canEdit && (
                                            <Button size="small" color="error" variant="outlined" onClick={() => handleDeleteTemplate(template.id)}>Delete</Button>
                                        )}
                                    </Stack>
                                }>
                                    <ListItemText
                                        primary={template.title}
                                        secondary={`${(template.schema || []).length} question(s)`}
                                    />
                                </ListItem>
                            ))}
                            {templates.length === 0 && <Typography color="text.secondary">No templates yet.</Typography>}
                        </List>
                    </Paper>

                    <Paper sx={{ p: 2.5, flex: '1 1 55%' }}>
                        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                            {editing.id ? 'Edit template' : 'Create template'}
                        </Typography>
                        <Stack spacing={1.5}>
                            <TextField label="Title" value={editing.title} onChange={(event) => setEditing((prev) => ({ ...prev, title: event.target.value }))} disabled={!canEdit || saving} fullWidth />
                            <TextField label="Description" value={editing.description} onChange={(event) => setEditing((prev) => ({ ...prev, description: event.target.value }))} disabled={!canEdit || saving} multiline minRows={2} fullWidth />
                            <TextField
                                label="Schema JSON"
                                value={editing.schemaText}
                                onChange={(event) => setEditing((prev) => ({ ...prev, schemaText: event.target.value }))}
                                disabled={!canEdit || saving}
                                multiline
                                minRows={12}
                                helperText="Array of questions: [{ id, label, type, required, options }]"
                                fullWidth
                            />
                            <Stack direction="row" spacing={1}>
                                <Button variant="contained" onClick={handleSave} disabled={!canEdit || saving}>
                                    {saving ? 'Saving...' : editing.id ? 'Update Template' : 'Create Template'}
                                </Button>
                                <Button variant="outlined" onClick={handleReset} disabled={saving}>Reset</Button>
                            </Stack>
                        </Stack>
                    </Paper>
                </Stack>
            )}

            <Paper sx={{ p: 2.5, mt: 2.5 }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>Call Form Assignments</Typography>
                <List dense>
                    {calls.map((call) => (
                        <ListItem key={call.call_id} divider secondaryAction={
                            <Stack direction="row" spacing={1}>
                                <Button size="small" variant="outlined" onClick={() => openResultsDialog(call)}>View</Button>
                                <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={async () => {
                                        try {
                                            await downloadFromEndpoint(`/applications/call-forms/${call.call_id}/results.ecsv`, `call_${call.call_id}_results.ecsv`);
                                        } catch (downloadError) {
                                            setError(downloadError.message || 'ECSV export failed.');
                                        }
                                    }}
                                >
                                    Export ECSV
                                </Button>
                                <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={async () => {
                                        try {
                                            await downloadFromEndpoint(`/applications/call-forms/${call.call_id}/results.stats.csv`, `call_${call.call_id}_stats.csv`);
                                        } catch (downloadError) {
                                            setError(downloadError.message || 'Stats export failed.');
                                        }
                                    }}
                                >
                                    Export Stats
                                </Button>
                            </Stack>
                        }>
                            <ListItemText
                                primary={`${call.call_name} - ${call.template_title || 'No template'}`}
                                secondary={`Release: ${call.release_at || '-'} | Sent: ${call.sent_count} | Submitted: ${call.submitted_count}`}
                            />
                        </ListItem>
                    ))}
                    {calls.length === 0 && <Typography color="text.secondary">No calls with configured forms yet.</Typography>}
                </List>
            </Paper>

            <Dialog open={resultsDialog.open} onClose={() => setResultsDialog({ open: false, call: null, loading: false, rows: [], error: '' })} fullWidth maxWidth="md">
                <DialogTitle>Form Responses - {resultsDialog.call?.call_name || ''}</DialogTitle>
                <DialogContent dividers>
                    {resultsDialog.loading ? <CircularProgress /> : null}
                    {resultsDialog.error ? <Alert severity="error">{resultsDialog.error}</Alert> : null}
                    {!resultsDialog.loading && !resultsDialog.error && (
                        <List dense>
                            {resultsDialog.rows.map((row) => (
                                <ListItem key={row.dispatch_id} divider>
                                    <ListItemText
                                        primary={`${row.recipient_username} (${row.recipient_role})`}
                                        secondary={`Submitted: ${row.submitted_at || 'No'} | Answers: ${JSON.stringify(row.answers || {})}`}
                                    />
                                </ListItem>
                            ))}
                            {resultsDialog.rows.length === 0 && <Typography color="text.secondary">No responses yet.</Typography>}
                        </List>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setResultsDialog({ open: false, call: null, loading: false, rows: [], error: '' })}>Close</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
