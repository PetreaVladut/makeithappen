import React, { useEffect, useState, useCallback } from 'react';
import {
    Box,
    Typography,
    Stack,
    Chip,
    Paper,
    CircularProgress,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Button,
    Checkbox,
    Tooltip,
    Divider,
    Alert,
    ToggleButton,
    ToggleButtonGroup,
    IconButton,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AssignmentIcon from '@mui/icons-material/Assignment';
import SendIcon from '@mui/icons-material/Send';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import PersonIcon from '@mui/icons-material/Person';
import SchoolIcon from '@mui/icons-material/School';
import RefreshIcon from '@mui/icons-material/Refresh';
import { authFetch } from '../../Auth/Utilities/authFetch';

// ─── shared tokens ────────────────────────────────────────────────────────────
const panelGradient = 'linear-gradient(152deg, rgba(19,31,49,0.98) 0%, rgba(14,23,37,0.98) 58%, rgba(10,18,30,0.98) 100%)';
const panelBorder   = '1px solid rgba(255,255,255,0.08)';
const panelShadow   = '0 22px 56px rgba(3,10,22,0.5), 0 0 0 1px rgba(255,255,255,0.05)';
const textPrimary   = '#fff';
const textSecondary = 'rgba(255,255,255,0.65)';
const accentBlue    = '#56c8ff';

// ─── role filter values ────────────────────────────────────────────────────────
const ROLE_ALL         = 'all';
const ROLE_PARTICIPANT = 'participant';
const ROLE_INITIATOR   = 'initiator';

function roleLabel(role) {
    if (role === 'participant') return 'Student';
    if (role === 'initiator')   return 'Initiator';
    return role;
}

function roleColor(role) {
    return role === 'initiator' ? '#90caf9' : '#a5d6a7';
}

function submittedChip(submittedAt) {
    if (submittedAt) {
        const d = new Date(submittedAt);
        return (
            <Chip
                size="small"
                icon={<CheckCircleOutlineIcon sx={{ fontSize: '14px !important', color: '#81c784 !important' }} />}
                label={`Submitted ${d.toLocaleDateString()}`}
                sx={{ color: '#81c784', bgcolor: 'rgba(76,175,80,0.15)', border: '1px solid rgba(76,175,80,0.35)', fontWeight: 600 }}
            />
        );
    }
    return (
        <Chip
            size="small"
            icon={<PendingActionsIcon sx={{ fontSize: '14px !important', color: '#ffcc80 !important' }} />}
            label="Not submitted"
            sx={{ color: '#ffcc80', bgcolor: 'rgba(255,152,0,0.15)', border: '1px solid rgba(255,152,0,0.35)', fontWeight: 600 }}
        />
    );
}

// ─── per-call panel ────────────────────────────────────────────────────────────
function CallFormPanel({ callSummary }) {
    const [results, setResults]         = useState(null);
    const [loading, setLoading]         = useState(false);
    const [error, setError]             = useState(null);
    const [selected, setSelected]       = useState(new Set());
    const [resending, setResending]     = useState(false);
    const [resendMsg, setResendMsg]     = useState(null);
    const [roleFilter, setRoleFilter]   = useState(ROLE_ALL);
    const [expanded, setExpanded]       = useState(false);

    const fetchResults = useCallback(() => {
        setLoading(true);
        setError(null);
        authFetch(`/applications/call-forms/${callSummary.call_id}/results/`)
            .then(r => r.ok ? r.json() : r.json().then(e => Promise.reject(e)))
            .then(data => { setResults(data); setSelected(new Set()); })
            .catch(e => setError(e?.error || 'Failed to load form results.'))
            .finally(() => setLoading(false));
    }, [callSummary.call_id]);

    const handleExpand = (_, isExpanded) => {
        setExpanded(isExpanded);
        if (isExpanded && !results && !loading) fetchResults();
    };

    const visibleRows = results
        ? results.results.filter(r => roleFilter === ROLE_ALL || r.recipient_role === roleFilter)
        : [];

    const toggleRow = (id) => {
        setSelected(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const toggleAll = () => {
        if (selected.size === visibleRows.length) {
            setSelected(new Set());
        } else {
            setSelected(new Set(visibleRows.map(r => r.dispatch_id)));
        }
    };

    const handleResend = async () => {
        if (!selected.size) return;
        setResending(true);
        setResendMsg(null);
        try {
            const res = await authFetch(`/applications/call-forms/${callSummary.call_id}/resend/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ dispatch_ids: Array.from(selected) }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Resend failed.');
            setResendMsg({ type: 'success', text: data.message || `Resent to ${data.sent_count} recipient(s).` });
            setSelected(new Set());
            fetchResults();
        } catch (e) {
            setResendMsg({ type: 'error', text: String(e.message || e) });
        } finally {
            setResending(false);
        }
    };

    const notSubmittedCount  = results ? results.results.filter(r => !r.submitted_at).length : 0;
    const submittedCount     = results ? results.results.filter(r => r.submitted_at).length : 0;
    const totalCount         = callSummary.sent_count || 0;

    return (
        <Accordion
            expanded={expanded}
            onChange={handleExpand}
            disableGutters
            sx={{
                borderRadius: 2,
                '&:before': { display: 'none' },
                overflow: 'hidden',
                background: panelGradient,
                border: panelBorder,
                boxShadow: '0 8px 32px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05)',
                '&.Mui-expanded': { my: 0 },
                transition: 'border-color 0.2s ease',
                '&:hover': { borderColor: 'rgba(86,200,255,0.28)' },
            }}
            TransitionProps={{ unmountOnExit: true }}
        >
            <AccordionSummary
                expandIcon={<ExpandMoreIcon sx={{ color: textSecondary }} />}
                sx={{
                    minHeight: 52,
                    bgcolor: 'rgba(255,255,255,0.04)',
                    borderBottom: '1px solid rgba(255,255,255,0.06)',
                    px: { xs: 1.5, md: 2 },
                    '& .MuiAccordionSummary-content': {
                        flexDirection: 'column',
                        gap: 0.5,
                        my: 1,
                    },
                }}
            >
                {/* row 1 – call name */}
                <Stack direction="row" alignItems="center" gap={1}>
                    <AssignmentIcon sx={{ color: accentBlue, fontSize: 18, flexShrink: 0 }} />
                    <Typography fontWeight={600} variant="subtitle2" sx={{ color: textPrimary, lineHeight: 1.3 }}>
                        {callSummary.call_name}
                    </Typography>
                </Stack>
                {/* row 2 – template + counts */}
                <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
                    {callSummary.template_title && (
                        <Chip size="small" label={callSummary.template_title}
                            sx={{ color: accentBlue, bgcolor: 'rgba(86,200,255,0.1)', border: '1px solid rgba(86,200,255,0.3)', fontWeight: 600, fontSize: '0.72rem' }}
                        />
                    )}
                    <Chip size="small" label={`Sent: ${totalCount}`}
                        sx={{ color: textSecondary, bgcolor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', fontSize: '0.7rem' }}
                    />
                    <Chip size="small" label={`Submitted: ${callSummary.submitted_count || 0}`}
                        sx={{ color: '#81c784', bgcolor: 'rgba(76,175,80,0.12)', border: '1px solid rgba(76,175,80,0.28)', fontSize: '0.7rem', fontWeight: 600 }}
                    />
                    {(totalCount - (callSummary.submitted_count || 0)) > 0 && (
                        <Chip size="small"
                            label={`Pending: ${totalCount - (callSummary.submitted_count || 0)}`}
                            sx={{ color: '#ffcc80', bgcolor: 'rgba(255,152,0,0.12)', border: '1px solid rgba(255,152,0,0.28)', fontSize: '0.7rem', fontWeight: 600 }}
                        />
                    )}
                    {callSummary.dispatched_at && (
                        <Typography variant="caption" sx={{ color: textSecondary }}>
                            Released {new Date(callSummary.dispatched_at).toLocaleDateString()}
                        </Typography>
                    )}
                </Stack>
            </AccordionSummary>

            <AccordionDetails sx={{ p: { xs: 1, md: 1.5 }, bgcolor: 'rgba(0,0,0,0.2)' }}>
                {/* toolbar */}
                <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" gap={1} sx={{ mb: 1.25 }}>
                    {/* role filter */}
                    <ToggleButtonGroup
                        size="small"
                        value={roleFilter}
                        exclusive
                        onChange={(_, v) => { if (v) { setRoleFilter(v); setSelected(new Set()); } }}
                        sx={{ '& .MuiToggleButton-root': { color: textSecondary, border: '1px solid rgba(255,255,255,0.14)', px: 1.5, py: 0.4, textTransform: 'none', fontSize: '0.78rem' }, '& .Mui-selected': { color: '#fff', bgcolor: 'rgba(86,200,255,0.2) !important' } }}
                    >
                        <ToggleButton value={ROLE_ALL}>All</ToggleButton>
                        <ToggleButton value={ROLE_PARTICIPANT}>
                            <SchoolIcon sx={{ fontSize: 14, mr: 0.5 }} />Students
                        </ToggleButton>
                        <ToggleButton value={ROLE_INITIATOR}>
                            <PersonIcon sx={{ fontSize: 14, mr: 0.5 }} />Initiators
                        </ToggleButton>
                    </ToggleButtonGroup>

                    <Stack direction="row" gap={1} alignItems="center">
                        <Tooltip title="Refresh">
                            <IconButton size="small" onClick={fetchResults} disabled={loading} sx={{ color: textSecondary }}>
                                <RefreshIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        {(selected.size > 0 || resending) && (
                            <Button
                                size="small"
                                variant="contained"
                                disableElevation
                                startIcon={resending ? <CircularProgress size={14} color="inherit" /> : <SendIcon sx={{ fontSize: 16 }} />}
                                disabled={resending}
                                onClick={handleResend}
                                sx={{
                                    textTransform: 'none',
                                    backgroundImage: 'linear-gradient(90deg, #064b76 0%, #3daa4a 100%)',
                                    color: '#fff',
                                    '&.Mui-disabled': { color: 'rgba(255,255,255,0.45)' },
                                }}
                            >
                                {resending ? 'Sending…' : `Resend (${selected.size})`}
                            </Button>
                        )}
                    </Stack>
                </Stack>

                {resendMsg && (
                    <Alert
                        severity={resendMsg.type}
                        onClose={() => setResendMsg(null)}
                        sx={{ mb: 1, fontSize: '0.82rem', py: 0.5, bgcolor: resendMsg.type === 'success' ? 'rgba(76,175,80,0.12)' : 'rgba(244,67,54,0.12)', color: resendMsg.type === 'success' ? '#a5d6a7' : '#ef9a9a', '& .MuiAlert-icon': { color: resendMsg.type === 'success' ? '#81c784' : '#ef5350' } }}
                    >
                        {resendMsg.text}
                    </Alert>
                )}

                {loading && (
                    <Box display="flex" justifyContent="center" py={3}>
                        <CircularProgress size={28} sx={{ color: accentBlue }} />
                    </Box>
                )}

                {error && !loading && (
                    <Alert severity="error" sx={{ bgcolor: 'rgba(244,67,54,0.12)', color: '#ef9a9a', '& .MuiAlert-icon': { color: '#ef5350' } }}>
                        {error}
                    </Alert>
                )}

                {results && !loading && visibleRows.length === 0 && (
                    <Typography variant="body2" sx={{ color: textSecondary, py: 1.5, textAlign: 'center' }}>
                        No recipients match the current filter.
                    </Typography>
                )}

                {results && !loading && visibleRows.length > 0 && (
                    <>
                        {/* select-all row */}
                        <Stack direction="row" alignItems="center" sx={{ px: 0.5, py: 0.5, mb: 0.5, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                            <Checkbox
                                size="small"
                                checked={selected.size === visibleRows.length && visibleRows.length > 0}
                                indeterminate={selected.size > 0 && selected.size < visibleRows.length}
                                onChange={toggleAll}
                                sx={{ color: 'rgba(255,255,255,0.45)', '&.Mui-checked,&.MuiCheckbox-indeterminate': { color: accentBlue }, p: 0.5, mr: 1 }}
                            />
                            <Typography variant="caption" sx={{ color: textSecondary, flex: 1 }}>
                                Recipient
                            </Typography>
                            <Typography variant="caption" sx={{ color: textSecondary, width: 80, textAlign: 'center', display: { xs: 'none', md: 'block' } }}>
                                Role
                            </Typography>
                            <Typography variant="caption" sx={{ color: textSecondary, width: 160, textAlign: 'center', display: { xs: 'none', md: 'block' } }}>
                                Status
                            </Typography>
                        </Stack>

                        <Stack spacing={0.5}>
                            {visibleRows.map((row) => (
                                <Paper
                                    key={row.dispatch_id}
                                    elevation={0}
                                    sx={{
                                        px: 0.5,
                                        py: 0.75,
                                        borderRadius: 1.5,
                                        bgcolor: selected.has(row.dispatch_id) ? 'rgba(86,200,255,0.08)' : 'rgba(255,255,255,0.03)',
                                        border: selected.has(row.dispatch_id) ? '1px solid rgba(86,200,255,0.3)' : '1px solid rgba(255,255,255,0.06)',
                                        cursor: 'pointer',
                                        transition: 'background 0.15s',
                                        '&:hover': { bgcolor: 'rgba(86,200,255,0.05)' },
                                    }}
                                    onClick={() => toggleRow(row.dispatch_id)}
                                >
                                    <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
                                        <Checkbox
                                            size="small"
                                            checked={selected.has(row.dispatch_id)}
                                            onChange={() => toggleRow(row.dispatch_id)}
                                            onClick={e => e.stopPropagation()}
                                            sx={{ color: 'rgba(255,255,255,0.45)', '&.Mui-checked': { color: accentBlue }, p: 0.5, flexShrink: 0 }}
                                        />
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Typography variant="body2" fontWeight={600} sx={{ color: textPrimary, lineHeight: 1.2 }}>
                                                {row.recipient_username}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: textSecondary }}>
                                                {row.recipient_email}
                                            </Typography>
                                        </Box>
                                        <Chip
                                            size="small"
                                            icon={row.recipient_role === 'initiator'
                                                ? <PersonIcon sx={{ fontSize: '14px !important' }} />
                                                : <SchoolIcon sx={{ fontSize: '14px !important' }} />}
                                            label={roleLabel(row.recipient_role)}
                                            sx={{ color: roleColor(row.recipient_role), bgcolor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', fontWeight: 600, fontSize: '0.7rem' }}
                                        />
                                        {submittedChip(row.submitted_at)}
                                    </Stack>

                                    {/* answers preview (submitted only) */}
                                    {row.submitted_at && results.template?.schema?.length > 0 && (
                                        <Box sx={{ mt: 0.85, ml: 4.5, pl: 1, borderLeft: '2px solid rgba(86,200,255,0.25)' }}>
                                            {results.template.schema.slice(0, 3).map((q) => {
                                                const qid = String(q.id ?? '');
                                                const answer = row.answers?.[qid];
                                                if (answer === undefined || answer === null || answer === '') return null;
                                                const displayVal = Array.isArray(answer) ? answer.join(', ') : String(answer);
                                                return (
                                                    <Typography key={qid} variant="caption" sx={{ color: textSecondary, display: 'block', lineHeight: 1.5 }}>
                                                        <strong style={{ color: 'rgba(255,255,255,0.8)' }}>{q.label || qid}:</strong> {displayVal}
                                                    </Typography>
                                                );
                                            })}
                                            {results.template.schema.length > 3 && (
                                                <Typography variant="caption" sx={{ color: textSecondary, fontStyle: 'italic' }}>
                                                    …{results.template.schema.length - 3} more question(s)
                                                </Typography>
                                            )}
                                        </Box>
                                    )}
                                </Paper>
                            ))}
                        </Stack>

                        {/* summary counts */}
                        <Stack direction="row" gap={2} sx={{ mt: 1.25, pt: 1, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                            <Typography variant="caption" sx={{ color: textSecondary }}>
                                Showing <strong style={{ color: textPrimary }}>{visibleRows.length}</strong> recipient(s)
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#81c784' }}>
                                ✓ {visibleRows.filter(r => r.submitted_at).length} submitted
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#ffcc80' }}>
                                ⏳ {visibleRows.filter(r => !r.submitted_at).length} pending
                            </Typography>
                        </Stack>
                    </>
                )}
            </AccordionDetails>
        </Accordion>
    );
}

// ─── main export ──────────────────────────────────────────────────────────────
export default function CallFormsSection() {
    const [callSummaries, setCallSummaries] = useState([]);
    const [loading, setLoading]             = useState(true);
    const [error, setError]                 = useState(null);

    useEffect(() => {
        authFetch('/applications/call-forms/')
            .then(r => r.ok ? r.json() : r.json().then(e => Promise.reject(e)))
            .then(data => setCallSummaries(Array.isArray(data) ? data : []))
            .catch(e => setError(e?.error || 'Failed to load call forms.'))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress size={28} sx={{ color: accentBlue }} />
            </Box>
        );
    }

    if (error) {
        return (
            <Alert severity="error" sx={{ bgcolor: 'rgba(244,67,54,0.12)', color: '#ef9a9a', '& .MuiAlert-icon': { color: '#ef5350' } }}>
                {error}
            </Alert>
        );
    }

    if (!callSummaries.length) {
        return (
            <Paper elevation={0} sx={{ p: 3, textAlign: 'center', borderRadius: 3, background: panelGradient, border: panelBorder, boxShadow: panelShadow }}>
                <AssignmentIcon sx={{ color: textSecondary, fontSize: 36, mb: 1 }} />
                <Typography variant="body2" sx={{ color: textSecondary }}>
                    No calls with an active form template found. Ask an administrator to attach a form template to one of your calls.
                </Typography>
            </Paper>
        );
    }

    return (
        <Stack spacing={1.5}>
            {callSummaries.map(summary => (
                <CallFormPanel key={summary.call_id} callSummary={summary} />
            ))}
        </Stack>
    );
}
