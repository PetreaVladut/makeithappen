import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    TextField,
    Typography,
} from '@mui/material';

import { authFetch } from '../../Auth/Utilities/authFetch.jsx';
import {
    UVT_FACULTY_STUDY_YEARS,
    getFacultyLabel,
    getSpecsForFacultyAndStudyType,
    getYearsForFacultyAndStudyType,
} from './postcard/postcardMUI/utils/uvtFacultiesData.js';

const ALL_UVT_VALUE = 'ALL_UVT';
const INITIAL_FORM = {
    name: '',
    restriction_faculty: '',
    restriction_study_type: '',
    restriction_specializations: [],
    restriction_study_years: [],
};

const buildSlug = (name) => (
    (name || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        .slice(0, 100)
);

export default function CallCreateDialog({ open, onClose, onCreated }) {
    const [form, setForm] = useState(INITIAL_FORM);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) {
            return;
        }
        setForm(INITIAL_FORM);
        setSaving(false);
        setError('');
    }, [open]);

    const facultyKeys = useMemo(() => Object.keys(UVT_FACULTY_STUDY_YEARS || {}), []);
    const hasSpecificFaculty = !!form.restriction_faculty && form.restriction_faculty !== ALL_UVT_VALUE;

    const studyTypes = useMemo(
        () => (hasSpecificFaculty ? Object.keys(UVT_FACULTY_STUDY_YEARS[form.restriction_faculty] || {}) : []),
        [form.restriction_faculty, hasSpecificFaculty]
    );

    const specializations = useMemo(
        () => (hasSpecificFaculty ? Object.keys(getSpecsForFacultyAndStudyType(form.restriction_faculty, form.restriction_study_type || null) || {}) : []),
        [form.restriction_faculty, form.restriction_study_type, hasSpecificFaculty]
    );

    const studyYears = useMemo(
        () => (hasSpecificFaculty ? getYearsForFacultyAndStudyType(form.restriction_faculty, form.restriction_study_type || null) || [] : []),
        [form.restriction_faculty, form.restriction_study_type, hasSpecificFaculty]
    );

    const handleFieldChange = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    const handleFacultyChange = (value) => {
        setForm((prev) => ({
            ...prev,
            restriction_faculty: value,
            restriction_study_type: '',
            restriction_specializations: [],
            restriction_study_years: [],
        }));
    };

    const handleStudyTypeChange = (value) => {
        setForm((prev) => ({
            ...prev,
            restriction_study_type: value,
            restriction_specializations: [],
            restriction_study_years: [],
        }));
    };

    const handleCreate = async () => {
        const name = (form.name || '').trim();
        const slug = buildSlug(name);

        if (!name) {
            setError('Name is required.');
            return;
        }

        if (!slug) {
            setError('Name must contain at least one letter or digit.');
            return;
        }

        setSaving(true);
        setError('');

        const payload = {
            name,
            slug,
            restriction_faculty: form.restriction_faculty || null,
            restriction_study_type: hasSpecificFaculty ? (form.restriction_study_type || null) : null,
            restriction_specializations: hasSpecificFaculty ? (form.restriction_specializations || []) : [],
            restriction_study_years: hasSpecificFaculty ? (form.restriction_study_years || []).map(String) : [],
        };

        try {
            const response = await authFetch('/posts/uvt-categories/admin/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const body = await response.json().catch(() => ({}));
                setError(body.error || 'Failed to create call.');
                return;
            }

            const created = await response.json();
            onCreated?.(created);
            onClose?.();
        } catch (requestError) {
            setError('Failed to create call.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
            <DialogTitle>Create Call</DialogTitle>
            <DialogContent dividers>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0.5 }}>
                    <Typography variant="body2" color="text.secondary">
                        Create a call with the same faculty restriction fields used by the UVT restrictions panel.
                    </Typography>

                    {error && <Alert severity="error">{error}</Alert>}

                    <TextField
                        autoFocus
                        fullWidth
                        label="Call name"
                        value={form.name}
                        onChange={(event) => handleFieldChange('name', event.target.value)}
                    />

                    <FormControl fullWidth size="small">
                        <InputLabel>Faculty</InputLabel>
                        <Select
                            label="Faculty"
                            value={form.restriction_faculty}
                            onChange={(event) => handleFacultyChange(event.target.value || '')}
                        >
                            <MenuItem value="">No restriction</MenuItem>
                            <MenuItem value={ALL_UVT_VALUE}>ALL UVT</MenuItem>
                            {facultyKeys.map((faculty) => (
                                <MenuItem key={faculty} value={faculty}>
                                    {getFacultyLabel(faculty) || faculty}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    {hasSpecificFaculty && (
                        <>
                            <FormControl fullWidth size="small">
                                <InputLabel>Study type</InputLabel>
                                <Select
                                    label="Study type"
                                    value={form.restriction_study_type}
                                    onChange={(event) => handleStudyTypeChange(event.target.value || '')}
                                >
                                    <MenuItem value="">No restriction</MenuItem>
                                    {studyTypes.map((studyType) => (
                                        <MenuItem key={studyType} value={studyType}>
                                            {studyType}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            <FormControl fullWidth size="small">
                                <InputLabel>Specializations</InputLabel>
                                <Select
                                    multiple
                                    label="Specializations"
                                    value={form.restriction_specializations}
                                    onChange={(event) => handleFieldChange('restriction_specializations', event.target.value)}
                                    renderValue={(selected) => selected.join(', ')}
                                >
                                    {specializations.map((specialization) => (
                                        <MenuItem key={specialization} value={specialization}>
                                            {specialization}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            <FormControl fullWidth size="small">
                                <InputLabel>Study years</InputLabel>
                                <Select
                                    multiple
                                    label="Study years"
                                    value={form.restriction_study_years}
                                    onChange={(event) => handleFieldChange('restriction_study_years', event.target.value)}
                                    renderValue={(selected) => selected.map((year) => `Year ${year}`).join(', ')}
                                >
                                    {studyYears.map((year) => (
                                        <MenuItem key={year} value={year}>
                                            Year {year}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </>
                    )}
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={saving}>Cancel</Button>
                <Button variant="contained" onClick={handleCreate} disabled={saving}>
                    {saving ? 'Creating...' : 'Create Call'}
                </Button>
            </DialogActions>
        </Dialog>
    );
}