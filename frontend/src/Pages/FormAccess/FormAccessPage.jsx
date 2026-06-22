import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Container,
    FormControl,
    FormControlLabel,
    FormGroup,
    FormLabel,
    Checkbox,
    MenuItem,
    Paper,
    Radio,
    RadioGroup,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import { useParams } from 'react-router-dom';
import { API_BASE } from '../Auth/Utilities/contants';

const normalizeValue = (question, value) => {
    const type = question?.type || 'text';
    if (type === 'number' || type === 'rating') {
        if (value === '' || value === null || value === undefined) return '';
        const parsed = Number(value);
        return Number.isNaN(parsed) ? '' : parsed;
    }
    if (type === 'boolean') {
        if (value === true || value === false) return value;
        if (value === 'true') return true;
        if (value === 'false') return false;
        return '';
    }
    if (type === 'multiple_choice') {
        return Array.isArray(value) ? value : [];
    }
    return value ?? '';
};

export default function FormAccessPage() {
    const { token } = useParams();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [payload, setPayload] = useState(null);
    const [answers, setAnswers] = useState({});

    const schema = useMemo(() => (Array.isArray(payload?.template?.schema) ? payload.template.schema : []), [payload]);

    const loadForm = async () => {
        setLoading(true);
        setError('');
        setSuccess('');
        try {
            const res = await fetch(`${API_BASE}/applications/forms/access/${token}/`, { method: 'GET' });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.error || 'Form not available.');
            }
            setPayload(data);
            const initialAnswers = {};
            const stored = data.answers || {};
            (data.template?.schema || []).forEach((question) => {
                const qid = String(question?.id || '').trim();
                if (!qid) return;
                initialAnswers[qid] = normalizeValue(question, stored[qid]);
            });
            setAnswers(initialAnswers);
        } catch (loadError) {
            setError(loadError.message || 'Form not available.');
            setPayload(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token) loadForm();
    }, [token]);

    const updateAnswer = (qid, value) => {
        setAnswers((prev) => ({ ...prev, [qid]: value }));
    };

    const validate = () => {
        const missing = [];
        schema.forEach((question) => {
            if (!question?.required) return;
            const qid = String(question.id || '').trim();
            if (!qid) return;
            const value = answers[qid];
            if (value === '' || value === null || value === undefined) {
                missing.push(question.label || qid);
                return;
            }
            if (Array.isArray(value) && value.length === 0) {
                missing.push(question.label || qid);
            }
        });
        return missing;
    };

    const handleSubmit = async () => {
        const missing = validate();
        if (missing.length > 0) {
            setError(`Please answer required question(s): ${missing.join(', ')}`);
            return;
        }
        setSubmitting(true);
        setError('');
        setSuccess('');
        try {
            const res = await fetch(`${API_BASE}/applications/forms/access/${token}/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ answers }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.error || 'Submission failed.');
            }
            setSuccess('Form submitted successfully. Thank you!');
            await loadForm();
        } catch (submitError) {
            setError(submitError.message || 'Submission failed.');
        } finally {
            setSubmitting(false);
        }
    };

    const renderQuestion = (question) => {
        const qid = String(question?.id || '').trim();
        if (!qid) return null;
        const qtype = question?.type || 'text';
        const value = answers[qid];
        const label = `${question.label}${question.required ? ' *' : ''}`;

        if (qtype === 'textarea') {
            return <TextField fullWidth multiline minRows={3} label={label} value={value || ''} onChange={(event) => updateAnswer(qid, event.target.value)} />;
        }
        if (qtype === 'single_choice') {
            return (
                <TextField select fullWidth label={label} value={value || ''} onChange={(event) => updateAnswer(qid, event.target.value)}>
                    {(question.options || []).map((option) => (
                        <MenuItem key={String(option)} value={String(option)}>{String(option)}</MenuItem>
                    ))}
                </TextField>
            );
        }
        if (qtype === 'multiple_choice') {
            const current = Array.isArray(value) ? value : [];
            return (
                <FormControl component="fieldset">
                    <FormLabel component="legend">{label}</FormLabel>
                    <FormGroup>
                        {(question.options || []).map((option) => {
                            const optionValue = String(option);
                            return (
                                <FormControlLabel
                                    key={optionValue}
                                    control={
                                        <Checkbox
                                            checked={current.includes(optionValue)}
                                            onChange={(event) => {
                                                if (event.target.checked) {
                                                    updateAnswer(qid, [...current, optionValue]);
                                                } else {
                                                    updateAnswer(qid, current.filter((item) => item !== optionValue));
                                                }
                                            }}
                                        />
                                    }
                                    label={optionValue}
                                />
                            );
                        })}
                    </FormGroup>
                </FormControl>
            );
        }
        if (qtype === 'boolean') {
            return (
                <FormControl>
                    <FormLabel>{label}</FormLabel>
                    <RadioGroup
                        value={value === true ? 'true' : value === false ? 'false' : ''}
                        onChange={(event) => updateAnswer(qid, event.target.value === 'true')}
                        row
                    >
                        <FormControlLabel value="true" control={<Radio />} label="Yes" />
                        <FormControlLabel value="false" control={<Radio />} label="No" />
                    </RadioGroup>
                </FormControl>
            );
        }
        if (qtype === 'rating') {
            return <TextField select fullWidth label={label} value={value === '' ? '' : String(value)} onChange={(event) => updateAnswer(qid, Number(event.target.value))}>
                {[1, 2, 3, 4, 5].map((rate) => <MenuItem key={rate} value={String(rate)}>{rate}</MenuItem>)}
            </TextField>;
        }
        if (qtype === 'number') {
            return <TextField fullWidth type="number" label={label} value={value === '' ? '' : String(value)} onChange={(event) => updateAnswer(qid, event.target.value)} />;
        }
        return <TextField fullWidth label={label} value={value || ''} onChange={(event) => updateAnswer(qid, event.target.value)} />;
    };

    return (
        <Container maxWidth="md" sx={{ py: 4 }}>
            <Paper sx={{ p: { xs: 2, sm: 3 } }}>
                <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>Call Form</Typography>
                {loading && <CircularProgress />}
                {!loading && error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                {!loading && success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
                {!loading && payload && (
                    <Stack spacing={2}>
                        <Typography variant="h6">{payload.template?.title || 'Form'}</Typography>
                        {payload.template?.description ? <Typography color="text.secondary">{payload.template.description}</Typography> : null}
                        <Typography variant="body2" color="text.secondary">
                            Call: {payload.call?.name || '-'} | Recipient: {payload.recipient?.email || '-'}
                        </Typography>

                        {payload.already_submitted && (
                            <Alert severity="info">This form was already submitted. Answers are read-only.</Alert>
                        )}

                        {schema.map((question) => (
                            <Box key={String(question?.id || Math.random())}>{renderQuestion(question)}</Box>
                        ))}

                        <Box>
                            <Button variant="contained" onClick={handleSubmit} disabled={payload.already_submitted || submitting}>
                                {submitting ? 'Submitting...' : payload.already_submitted ? 'Already submitted' : 'Submit Form'}
                            </Button>
                        </Box>
                    </Stack>
                )}
            </Paper>
        </Container>
    );
}
