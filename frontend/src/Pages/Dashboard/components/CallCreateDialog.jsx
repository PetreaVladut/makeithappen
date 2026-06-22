import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Autocomplete,
    Avatar,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    FormControl,
    FormControlLabel,
    IconButton,
    InputLabel,
    MenuItem,
    Select,
    Step,
    StepLabel,
    Stepper,
    Switch,
    TextField,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import { authFetch } from '../../Auth/Utilities/authFetch.jsx';
import { searchEscoSkills } from '../../../utils/escoApi.js';
import {
    UVT_FACULTY_STUDY_YEARS,
    getFacultyLabel,
    getSpecsForFacultyAndStudyType,
    getYearsForFacultyAndStudyType,
} from './postcard/postcardMUI/utils/uvtFacultiesData.js';

const ALL_UVT_VALUE = 'ALL_UVT';
const INITIAL_FORM = {
    name: '',
    description: '',
    learning_outcomes: '',
    learning_outcomes_pool: [],
    logo: null,
    use_current_user_as_owner: true,
    owner: '',
    restrict_end_date: false,
    fixed_end_date: '',
    application_mode: 'both',
    restriction_faculty: '',
    restriction_study_type: '',
    restriction_specializations: [],
    restriction_study_years: [],
    submission_policy: 'multiple_single_acceptance',
    enable_acceptance_deadline: false,
    acceptance_deadline_hours: 48,
    enable_max_confirm_projects: false,
    max_confirm_acceptance_projects: 1,
    enable_max_applications_per_applicant: false,
    max_applications_per_applicant: '',
    enable_team_size_restrictions: false,
    min_team_size: '',
    max_team_size: '',
    call_form_template: '',
    call_form_release_at: '',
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
    const [currentUser, setCurrentUser] = useState(null);
    const [coordinatorOptions, setCoordinatorOptions] = useState([]);
    const [loadingCoordinators, setLoadingCoordinators] = useState(false);
    const [logoPreview, setLogoPreview] = useState('');
    const [escoSearchInput, setEscoSearchInput] = useState('');
    const [escoSuggestions, setEscoSuggestions] = useState([]);
    const [escoLoading, setEscoLoading] = useState(false);
    const [escoSelectedOption, setEscoSelectedOption] = useState(null);
    const [formTemplateOptions, setFormTemplateOptions] = useState([]);
    const [loadingFormTemplates, setLoadingFormTemplates] = useState(false);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    useEffect(() => {
        if (!open) {
            return;
        }
        setForm(INITIAL_FORM);
        setSaving(false);
        setError('');
        setEscoSearchInput('');
        setEscoSuggestions([]);
        setEscoLoading(false);
        setEscoSelectedOption(null);

        let isActive = true;
        const loadCoordinatorOptions = async () => {
            setLoadingCoordinators(true);
            try {
                const [meResult, initiatorsResult] = await Promise.allSettled([
                    authFetch('/auth/me/', { method: 'GET' }),
                    authFetch('/auth/initiators/', { method: 'GET' }),
                ]);

                let meData = null;
                if (meResult.status === 'fulfilled' && meResult.value.ok) {
                    meData = await meResult.value.json().catch(() => null);
                }

                let initiators = [];
                if (initiatorsResult.status === 'fulfilled' && initiatorsResult.value.ok) {
                    initiators = await initiatorsResult.value.json().catch(() => ([]));
                }

                if (!isActive) {
                    return;
                }

                const normalizedOptions = [];
                const seen = new Set();
                const pushOption = (user) => {
                    if (!user?.id || seen.has(user.id)) {
                        return;
                    }
                    seen.add(user.id);
                    normalizedOptions.push({
                        id: user.id,
                        full_name: user.full_name || [user.first_name, user.last_name].filter(Boolean).join(' ').trim() || user.username || 'Unknown user',
                        email: user.email || '',
                    });
                };

                if (meData) {
                    setCurrentUser(meData);
                    pushOption(meData);
                }
                if (Array.isArray(initiators)) {
                    initiators.forEach(pushOption);
                }

                setCoordinatorOptions(normalizedOptions);
                setForm((prev) => ({
                    ...prev,
                    owner: meData?.id ? String(meData.id) : '',
                    use_current_user_as_owner: !!meData?.id,
                }));

                setLoadingFormTemplates(true);
                const templatesResponse = await authFetch('/applications/form-templates/', { method: 'GET' });
                const templatesData = await templatesResponse.json().catch(() => ([]));
                if (templatesResponse.ok && Array.isArray(templatesData)) {
                    setFormTemplateOptions(templatesData);
                } else {
                    setFormTemplateOptions([]);
                }
            } catch {
                if (isActive) {
                    setCoordinatorOptions([]);
                    setCurrentUser(null);
                    setFormTemplateOptions([]);
                }
            } finally {
                if (isActive) {
                    setLoadingCoordinators(false);
                    setLoadingFormTemplates(false);
                }
            }
        };

        loadCoordinatorOptions();

        return () => {
            isActive = false;
        };
    }, [open]);

    useEffect(() => {
        if (!(form.logo instanceof File)) {
            setLogoPreview('');
            return undefined;
        }
        const objectUrl = URL.createObjectURL(form.logo);
        setLogoPreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [form.logo]);

    useEffect(() => {
        if (!open || !escoSearchInput.trim()) {
            setEscoSuggestions([]);
            setEscoLoading(false);
            return undefined;
        }

        let isActive = true;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                setEscoLoading(true);
                const normalized = await searchEscoSkills({
                    text: escoSearchInput,
                    language: 'en',
                    signal: controller.signal,
                });
                if (isActive) {
                    setEscoSuggestions(normalized);
                }
            } catch (err) {
                if (isActive && err?.name !== 'CanceledError' && err?.name !== 'AbortError') {
                    setEscoSuggestions([]);
                }
            } finally {
                if (isActive) {
                    setEscoLoading(false);
                }
            }
        }, 300);

        return () => {
            isActive = false;
            controller.abort();
            clearTimeout(timer);
        };
    }, [open, escoSearchInput]);

    const facultyKeys = useMemo(() => Object.keys(UVT_FACULTY_STUDY_YEARS || {}), []);
    const hasSpecificFaculty = !!form.restriction_faculty && form.restriction_faculty !== ALL_UVT_VALUE;
    const multipleSubmissionsActive = form.submission_policy !== 'unique_submissions';
    const teamApplicationsAllowed = form.application_mode === 'both' || form.application_mode === 'team_only';
    const steps = useMemo(() => [
        { label: 'Basics', hint: 'Call identity and timeline' },
        { label: 'Workflow', hint: 'Applications and acceptance rules' },
        { label: 'Restrictions', hint: 'UVT access filters' },
        { label: 'Form', hint: 'Template and release date' },
    ], []);

    const shellFieldSx = {
        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
        '& .MuiInputLabel-root.Mui-focused': { color: '#C7DA2C' },
        '& .MuiOutlinedInput-root': {
            color: 'white',
            backgroundColor: 'rgba(255,255,255,0.04)',
            borderRadius: 2,
            '& fieldset': { borderColor: 'rgba(255,255,255,0.14)' },
            '&:hover fieldset': { borderColor: 'rgba(199, 218, 44, 0.35)' },
            '&.Mui-focused fieldset': { borderColor: '#C7DA2C' },
        },
        '& .MuiInputBase-input::placeholder': { color: 'rgba(255,255,255,0.38)', opacity: 1 },
        '& .MuiFormHelperText-root': { color: 'rgba(255,255,255,0.55)' },
    };

    const shellSelectMenuProps = {
        PaperProps: {
            sx: {
                bgcolor: 'rgb(15, 23, 42)',
                color: 'white',
                border: '1px solid rgba(255,255,255,0.08)',
                '& .MuiMenuItem-root.Mui-selected': {
                    bgcolor: 'rgba(199, 218, 44, 0.16)',
                },
                '& .MuiMenuItem-root.Mui-selected:hover': {
                    bgcolor: 'rgba(199, 218, 44, 0.24)',
                },
            },
        },
    };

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

    const selectedCoordinatorId = form.use_current_user_as_owner
        ? (currentUser?.id ? String(currentUser.id) : '')
        : form.owner;

    const selectedCoordinator = coordinatorOptions.find((option) => String(option.id) === String(selectedCoordinatorId));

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

        if (!selectedCoordinatorId) {
            setError('Choose a call coordinator or use the current user as coordinator.');
            return;
        }

        setSaving(true);
        setError('');

        if (form.restrict_end_date && !form.fixed_end_date) {
            setError('Fixed end date is required when end date restriction is enabled.');
            setSaving(false);
            return;
        }
        if (form.enable_acceptance_deadline && !form.acceptance_deadline_hours) {
            setError('Acceptance deadline hours are required when the acceptance deadline is enabled.');
            setSaving(false);
            return;
        }
        if (multipleSubmissionsActive && form.enable_max_confirm_projects && !form.max_confirm_acceptance_projects) {
            setError('Max confirm acceptance projects is required when the limit is enabled.');
            setSaving(false);
            return;
        }
        if (form.enable_max_applications_per_applicant && !form.max_applications_per_applicant) {
            setError('Max applications per applicant is required when the limit is enabled.');
            setSaving(false);
            return;
        }
        if (teamApplicationsAllowed && form.enable_team_size_restrictions) {
            const minSize = Number(form.min_team_size);
            const maxSize = Number(form.max_team_size);
            if (!form.min_team_size || !form.max_team_size) {
                setError('Both minimum and maximum team size are required when team size restrictions are enabled.');
                setSaving(false);
                return;
            }
            if (minSize >= maxSize) {
                setError('Minimum team size must be strictly less than maximum team size.');
                setSaving(false);
                return;
            }
        }
        if (form.call_form_template && !form.call_form_release_at) {
            setError('Form release date is required when a form template is selected.');
            setSaving(false);
            return;
        }
        if (!form.call_form_template && form.call_form_release_at) {
            setError('Form template is required when a release date is provided.');
            setSaving(false);
            return;
        }

        const payload = new FormData();
        payload.append('name', name);
        payload.append('slug', slug);
        payload.append('description', form.description || '');
        payload.append('learning_outcomes', form.learning_outcomes || '');
        payload.append('learning_outcomes_pool', JSON.stringify(form.learning_outcomes_pool || []));
        payload.append('owner', selectedCoordinatorId);
        payload.append('restrict_end_date', String(!!form.restrict_end_date));
        payload.append('fixed_end_date', form.restrict_end_date ? (form.fixed_end_date || '') : '');
        payload.append('application_mode', form.application_mode);
        payload.append('submission_policy', form.submission_policy);
        payload.append('acceptance_deadline_hours', form.enable_acceptance_deadline ? String(Number(form.acceptance_deadline_hours)) : '');
        payload.append('max_confirm_acceptance_projects', multipleSubmissionsActive && form.enable_max_confirm_projects ? String(Number(form.max_confirm_acceptance_projects)) : '');
        payload.append('max_applications_per_applicant', form.enable_max_applications_per_applicant ? String(Number(form.max_applications_per_applicant)) : '');
        payload.append('team_size_restrictions', String(teamApplicationsAllowed && !!form.enable_team_size_restrictions));
        payload.append('min_team_size', teamApplicationsAllowed && form.enable_team_size_restrictions ? String(Number(form.min_team_size)) : '');
        payload.append('max_team_size', teamApplicationsAllowed && form.enable_team_size_restrictions ? String(Number(form.max_team_size)) : '');
        payload.append('restriction_faculty', form.restriction_faculty || '');
        payload.append('restriction_study_type', hasSpecificFaculty ? (form.restriction_study_type || '') : '');
        payload.append('restriction_specializations', JSON.stringify(hasSpecificFaculty ? (form.restriction_specializations || []) : []));
        payload.append('restriction_study_years', JSON.stringify(hasSpecificFaculty ? (form.restriction_study_years || []).map(String) : []));
        payload.append('call_form_template', form.call_form_template || '');
        payload.append('call_form_release_at', form.call_form_release_at || '');
        if (form.logo instanceof File) {
            payload.append('logo', form.logo);
        }

        try {
            const response = await authFetch('/posts/uvt-categories/admin/', {
                method: 'POST',
                body: payload,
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
        <Dialog
            open={open}
            onClose={saving ? undefined : onClose}
            fullScreen={isMobile}
            fullWidth
            maxWidth={false}
            PaperProps={{
                sx: {
                    width: isMobile ? '100vw' : '1000px',
                    height: isMobile ? '100vh' : '650px',
                    borderRadius: isMobile ? 0 : 3,
                    background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.97) 0%, rgba(15, 23, 42, 0.97) 100%)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
                },
            }}
        >
            <DialogContent
                sx={{
                    p: 0,
                    overflow: 'hidden',
                    height: '100%',
                    width: '100%',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                <IconButton
                    onClick={onClose}
                    disabled={saving}
                    sx={{
                        position: 'absolute',
                        top: { xs: 20, sm: 8 },
                        right: 24,
                        bgcolor: '#b91c1c',
                        color: 'white',
                        padding: '4px',
                        minWidth: '28px',
                        width: '32px',
                        height: '32px',
                        zIndex: 1000,
                        '&:hover': { bgcolor: '#991b1b' },
                        '&.Mui-disabled': { color: 'rgba(255,255,255,0.55)', bgcolor: 'rgba(127,29,29,0.75)' },
                    }}
                >
                    <CloseIcon sx={{ fontSize: 18 }} />
                </IconButton>

                <Box
                    sx={{
                        width: '100%',
                        px: 2,
                        py: 1,
                        bgcolor: 'rgba(0,0,0,0.3)',
                        backdropFilter: 'blur(8px)',
                        borderBottom: '1px solid rgba(255,255,255,0.1)',
                        zIndex: 2,
                    }}
                >
                    <Stepper
                        activeStep={0}
                        alternativeLabel
                        connector={null}
                        sx={{ '& .MuiStepLabel-label': { display: 'none' } }}
                    >
                        {steps.map((step) => (
                            <Step key={step.label}>
                                <StepLabel
                                    sx={{
                                        '& .MuiStepIcon-root': {
                                            color: '#6b7280',
                                            '&.Mui-active': { color: '#C7DA2C' },
                                        },
                                    }}
                                />
                            </Step>
                        ))}
                    </Stepper>
                </Box>

                <Box sx={{ display: 'flex', minHeight: 0, flex: 1 }}>
                    {!isMobile && (
                        <Box
                            sx={{
                                width: 270,
                                background: 'linear-gradient(180deg, #064b76 0%, #3daa4a 100%)',
                                borderRight: '1px solid rgba(255,255,255,0.08)',
                                display: 'flex',
                                flexDirection: 'column',
                                pt: 12,
                                px: 3,
                                gap: 2,
                            }}
                        >
                            <Typography variant="h5" sx={{ color: 'white', fontWeight: 700, lineHeight: 1.2 }}>
                                Create Call
                            </Typography>
                            <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                                {steps.map((step, index) => (
                                    <Box
                                        key={step.label}
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2,
                                            bgcolor: index === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.08)',
                                            border: '1px solid rgba(255,255,255,0.1)',
                                        }}
                                    >
                                        <Typography variant="subtitle2" sx={{ color: 'white', fontWeight: 700 }}>
                                            {step.label}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                                            {step.hint}
                                        </Typography>
                                    </Box>
                                ))}
                            </Box>
                        </Box>
                    )}

                    <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        <Box sx={{ px: { xs: 2, sm: 4 }, pt: { xs: 4.5, sm: 4 }, pb: 2, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                            <Typography variant="h4" sx={{ color: 'white', fontWeight: 700, fontSize: { xs: '1.5rem', sm: '1.9rem' } }}>
                                Create Call
                            </Typography>
                        </Box>

                        <Box sx={{ flex: 1, overflowY: 'auto', px: { xs: 2, sm: 4 }, py: 3 }}>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                {error && <Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert>}

                                <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                    <Typography variant="subtitle1" sx={{ color: 'white', fontWeight: 700, mb: 0.5 }}>
                                        Basics
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.62)', mb: 2 }}>
                                        Define the call identity, coordinator, branding, and timeline constraints first.
                                    </Typography>
                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                        <TextField autoFocus fullWidth label="Call name" value={form.name} onChange={(event) => handleFieldChange('name', event.target.value)} sx={shellFieldSx} />
                                        <TextField fullWidth multiline minRows={3} label="Call description" value={form.description} onChange={(event) => handleFieldChange('description', event.target.value)} sx={shellFieldSx} />
                                        <TextField fullWidth multiline minRows={3} label="Learning outcomes notes (optional)" value={form.learning_outcomes} onChange={(event) => handleFieldChange('learning_outcomes', event.target.value)} helperText="Optional free-text note shown on the call page." sx={shellFieldSx} />
                                        <Autocomplete
                                            options={escoSuggestions}
                                            getOptionLabel={(option) => option?.label || ''}
                                            value={escoSelectedOption}
                                            inputValue={escoSearchInput}
                                            onInputChange={(_, newValue) => setEscoSearchInput(newValue)}
                                            onChange={(_, value) => {
                                                setEscoSelectedOption(value || null);
                                                if (!value) return;
                                                setForm((prev) => {
                                                    const existing = Array.isArray(prev.learning_outcomes_pool) ? prev.learning_outcomes_pool : [];
                                                    if (existing.some((item) => item?.uri === value.uri || item?.label === value.label)) {
                                                        return prev;
                                                    }
                                                    return {
                                                        ...prev,
                                                        learning_outcomes_pool: [...existing, { uri: value.uri || null, label: value.label || '' }],
                                                    };
                                                });
                                                setEscoSelectedOption(null);
                                                setEscoSearchInput('');
                                            }}
                                            loading={escoLoading}
                                            filterOptions={(x) => x}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    fullWidth
                                                    label="Add ESCO learning outcomes"
                                                    placeholder="Search ESCO outcomes..."
                                                    helperText="Search ESCO REST API and add outcomes to this call pool."
                                                    sx={shellFieldSx}
                                                    InputProps={{
                                                        ...params.InputProps,
                                                        endAdornment: (
                                                            <>
                                                                {escoLoading ? <CircularProgress color="inherit" size={18} /> : null}
                                                                {params.InputProps.endAdornment}
                                                            </>
                                                        ),
                                                    }}
                                                />
                                            )}
                                        />
                                        {Array.isArray(form.learning_outcomes_pool) && form.learning_outcomes_pool.length > 0 ? (
                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                                {form.learning_outcomes_pool.map((item, idx) => (
                                                    <Chip
                                                        key={`${item.uri || item.label}-${idx}`}
                                                        label={item.label || item.uri || 'ESCO outcome'}
                                                        onDelete={() => {
                                                            setForm((prev) => ({
                                                                ...prev,
                                                                learning_outcomes_pool: (prev.learning_outcomes_pool || []).filter((_, i) => i !== idx),
                                                            }));
                                                        }}
                                                        sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.2)' }}
                                                        variant="outlined"
                                                    />
                                                ))}
                                            </Box>
                                        ) : (
                                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.56)' }}>
                                                No ESCO outcomes in this call pool yet.
                                            </Typography>
                                        )}
                                        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, alignItems: { xs: 'stretch', sm: 'center' } }}>
                                            <Button component="label" variant="outlined" sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' }, borderColor: 'rgba(255,255,255,0.2)', color: 'white' }}>
                                                {form.logo ? 'Replace call logo' : 'Upload call logo'}
                                                <input hidden accept="image/*" type="file" onChange={(event) => handleFieldChange('logo', event.target.files?.[0] || null)} />
                                            </Button>
                                            {form.logo && (
                                                <Button variant="text" onClick={() => handleFieldChange('logo', null)} sx={{ color: 'rgba(255,255,255,0.76)', alignSelf: 'center' }}>
                                                    Remove logo
                                                </Button>
                                            )}
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                                                {logoPreview ? (
                                                    <Avatar src={logoPreview} alt="Call logo preview" variant="rounded" sx={{ width: 48, height: 48, bgcolor: 'rgba(255,255,255,0.08)' }} />
                                                ) : (
                                                    <Avatar variant="rounded" sx={{ width: 48, height: 48, bgcolor: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.62)' }}>
                                                        C
                                                    </Avatar>
                                                )}
                                                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.62)', minWidth: 0 }}>
                                                    {form.logo?.name || 'The logo will be shown on the call card.'}
                                                </Typography>
                                            </Box>
                                        </Box>
                                        <FormControlLabel control={<Switch checked={!!form.use_current_user_as_owner} onChange={(event) => handleFieldChange('use_current_user_as_owner', event.target.checked)} />} label="I am the coordinator" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                        {!form.use_current_user_as_owner && (
                                            <FormControl fullWidth size="small" sx={shellFieldSx}>
                                                <InputLabel>Call coordinator</InputLabel>
                                                <Select label="Call coordinator" value={form.owner} onChange={(event) => handleFieldChange('owner', event.target.value)} MenuProps={shellSelectMenuProps} disabled={loadingCoordinators}>
                                                    {coordinatorOptions.map((option) => (
                                                        <MenuItem key={option.id} value={String(option.id)}>
                                                            {option.full_name}{option.email ? ` (${option.email})` : ''}
                                                        </MenuItem>
                                                    ))}
                                                </Select>
                                            </FormControl>
                                        )}
                                        {selectedCoordinator && (
                                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.56)' }}>
                                                Coordinator: {selectedCoordinator.full_name}{selectedCoordinator.email ? ` • ${selectedCoordinator.email}` : ''}
                                            </Typography>
                                        )}
                                        <FormControlLabel control={<Switch checked={!!form.restrict_end_date} onChange={(event) => handleFieldChange('restrict_end_date', event.target.checked)} />} label="Restrict end date" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                        {form.restrict_end_date && (
                                            <TextField fullWidth type="date" label="Fixed end date" value={form.fixed_end_date} onChange={(event) => handleFieldChange('fixed_end_date', event.target.value)} InputLabelProps={{ shrink: true }} sx={shellFieldSx} />
                                        )}
                                    </Box>
                                </Box>

                                <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                    <Typography variant="subtitle1" sx={{ color: 'white', fontWeight: 700, mb: 0.5 }}>
                                        Workflow
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.62)', mb: 2 }}>
                                        Choose how people apply, how many offers they can hold, and whether team-size rules apply.
                                    </Typography>
                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                        <FormControl fullWidth size="small" sx={shellFieldSx}>
                                            <InputLabel>Application mode</InputLabel>
                                            <Select label="Application mode" value={form.application_mode} onChange={(event) => handleFieldChange('application_mode', event.target.value)} MenuProps={shellSelectMenuProps}>
                                                <MenuItem value="both">Both (individual and team)</MenuItem>
                                                <MenuItem value="individual_only">Individual only</MenuItem>
                                                <MenuItem value="team_only">Team only</MenuItem>
                                            </Select>
                                        </FormControl>

                                        <FormControl fullWidth size="small" sx={shellFieldSx}>
                                            <InputLabel>Submission policy</InputLabel>
                                            <Select label="Submission policy" value={form.submission_policy} onChange={(event) => handleFieldChange('submission_policy', event.target.value)} MenuProps={shellSelectMenuProps}>
                                                <MenuItem value="unique_submissions">Unique submissions under the call</MenuItem>
                                                <MenuItem value="multiple_single_acceptance">Multiple submissions with single acceptance</MenuItem>
                                                <MenuItem value="multiple_multiple_acceptance">Multiple submissions with multiple acceptance</MenuItem>
                                            </Select>
                                        </FormControl>
                                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.56)' }}>
                                            Unique submissions block any second active application inside the same call. Single acceptance allows multiple submissions but only one accepted place at a time. Multiple acceptance leaves both submissions and accepted offers open.
                                        </Typography>

                                        <FormControlLabel control={<Switch checked={!!form.enable_acceptance_deadline} onChange={(event) => handleFieldChange('enable_acceptance_deadline', event.target.checked)} />} label="Acceptance deadline" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                        {form.enable_acceptance_deadline && (
                                            <TextField fullWidth size="small" type="number" inputProps={{ min: 1, step: 1 }} label="Hours to confirm acceptance" value={form.acceptance_deadline_hours} onChange={(event) => handleFieldChange('acceptance_deadline_hours', event.target.value === '' ? '' : event.target.value)} sx={shellFieldSx} />
                                        )}

                                        {multipleSubmissionsActive && (
                                            <>
                                                <FormControlLabel control={<Switch checked={!!form.enable_max_confirm_projects} onChange={(event) => handleFieldChange('enable_max_confirm_projects', event.target.checked)} />} label="Max confirm acceptance projects" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                                {form.enable_max_confirm_projects && (
                                                    <TextField fullWidth size="small" type="number" inputProps={{ min: 1, step: 1 }} label="Max projects to confirm" value={form.max_confirm_acceptance_projects} onChange={(event) => handleFieldChange('max_confirm_acceptance_projects', event.target.value === '' ? '' : event.target.value)} sx={shellFieldSx} />
                                                )}
                                            </>
                                        )}

                                        <FormControlLabel control={<Switch checked={!!form.enable_max_applications_per_applicant} onChange={(event) => handleFieldChange('enable_max_applications_per_applicant', event.target.checked)} />} label="Max applications per applicant" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                        {form.enable_max_applications_per_applicant && (
                                            <TextField fullWidth size="small" type="number" inputProps={{ min: 1, step: 1 }} label="Max applications in this call" value={form.max_applications_per_applicant} onChange={(event) => handleFieldChange('max_applications_per_applicant', event.target.value === '' ? '' : event.target.value)} sx={shellFieldSx} />
                                        )}

                                        {teamApplicationsAllowed && (
                                            <>
                                                <FormControlLabel control={<Switch checked={!!form.enable_team_size_restrictions} onChange={(event) => handleFieldChange('enable_team_size_restrictions', event.target.checked)} />} label="Team size restrictions" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                                {form.enable_team_size_restrictions && (
                                                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                                                        <TextField size="small" type="number" inputProps={{ min: 2, step: 1 }} label="Min team size" value={form.min_team_size} onChange={(event) => handleFieldChange('min_team_size', event.target.value === '' ? '' : event.target.value)} sx={{ ...shellFieldSx, flex: '1 1 160px' }} />
                                                        <TextField size="small" type="number" inputProps={{ min: 2, step: 1 }} label="Max team size" value={form.max_team_size} onChange={(event) => handleFieldChange('max_team_size', event.target.value === '' ? '' : event.target.value)} sx={{ ...shellFieldSx, flex: '1 1 160px' }} />
                                                    </Box>
                                                )}
                                            </>
                                        )}
                                    </Box>
                                </Box>

                                <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                    <Typography variant="subtitle1" sx={{ color: 'white', fontWeight: 700, mb: 0.5 }}>
                                        Restrictions
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.62)', mb: 2 }}>
                                        Reuse the same UVT faculty restriction model as the challenge creation flow.
                                    </Typography>
                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                        <FormControl fullWidth size="small" sx={shellFieldSx}>
                                            <InputLabel>Faculty</InputLabel>
                                            <Select label="Faculty" value={form.restriction_faculty} onChange={(event) => handleFacultyChange(event.target.value || '')} MenuProps={shellSelectMenuProps}>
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
                                                <FormControl fullWidth size="small" sx={shellFieldSx}>
                                                    <InputLabel>Study type</InputLabel>
                                                    <Select label="Study type" value={form.restriction_study_type} onChange={(event) => handleStudyTypeChange(event.target.value || '')} MenuProps={shellSelectMenuProps}>
                                                        <MenuItem value="">No restriction</MenuItem>
                                                        {studyTypes.map((studyType) => (
                                                            <MenuItem key={studyType} value={studyType}>
                                                                {studyType}
                                                            </MenuItem>
                                                        ))}
                                                    </Select>
                                                </FormControl>

                                                <FormControl fullWidth size="small" sx={shellFieldSx}>
                                                    <InputLabel>Specializations</InputLabel>
                                                    <Select multiple label="Specializations" value={form.restriction_specializations} onChange={(event) => handleFieldChange('restriction_specializations', event.target.value)} renderValue={(selected) => selected.join(', ')} MenuProps={shellSelectMenuProps}>
                                                        {specializations.map((specialization) => (
                                                            <MenuItem key={specialization} value={specialization}>
                                                                {specialization}
                                                            </MenuItem>
                                                        ))}
                                                    </Select>
                                                </FormControl>

                                                <FormControl fullWidth size="small" sx={shellFieldSx}>
                                                    <InputLabel>Study years</InputLabel>
                                                    <Select multiple label="Study years" value={form.restriction_study_years} onChange={(event) => handleFieldChange('restriction_study_years', event.target.value)} renderValue={(selected) => selected.map((year) => `Year ${year}`).join(', ')} MenuProps={shellSelectMenuProps}>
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
                                </Box>

                                <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                    <Typography variant="subtitle1" sx={{ color: 'white', fontWeight: 700, mb: 0.5 }}>
                                        Form
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.62)', mb: 2 }}>
                                        Select an optional form template and the release date when invitations are emailed to participants and initiators.
                                    </Typography>
                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                        <FormControl fullWidth size="small" sx={shellFieldSx}>
                                            <InputLabel>Form template</InputLabel>
                                            <Select
                                                label="Form template"
                                                value={form.call_form_template}
                                                onChange={(event) => handleFieldChange('call_form_template', event.target.value)}
                                                MenuProps={shellSelectMenuProps}
                                                disabled={loadingFormTemplates}
                                            >
                                                <MenuItem value="">No form</MenuItem>
                                                {formTemplateOptions.map((template) => (
                                                    <MenuItem key={template.id} value={String(template.id)}>
                                                        {template.title}
                                                    </MenuItem>
                                                ))}
                                            </Select>
                                        </FormControl>
                                        <TextField
                                            fullWidth
                                            type="datetime-local"
                                            label="Form release date"
                                            value={form.call_form_release_at}
                                            onChange={(event) => handleFieldChange('call_form_release_at', event.target.value)}
                                            InputLabelProps={{ shrink: true }}
                                            disabled={!form.call_form_template}
                                            sx={shellFieldSx}
                                        />
                                    </Box>
                                </Box>
                            </Box>
                        </Box>

                        <DialogActions sx={{ px: { xs: 2, sm: 4 }, py: 2.5, borderTop: '1px solid rgba(255,255,255,0.08)', justifyContent: 'space-between' }}>
                            <Button onClick={onClose} disabled={saving} sx={{ color: 'rgba(255,255,255,0.76)' }}>
                                Cancel
                            </Button>
                            <Button
                                variant="contained"
                                onClick={handleCreate}
                                disabled={saving}
                                sx={{
                                    bgcolor: '#C7DA2C',
                                    color: '#0f172a',
                                    fontWeight: 700,
                                    px: 2.5,
                                    '&:hover': { bgcolor: '#d4e648' },
                                }}
                            >
                                {saving ? 'Creating...' : 'Create Call'}
                            </Button>
                        </DialogActions>
                    </Box>
                </Box>
            </DialogContent>
        </Dialog>
    );
}