import React, { useState, useEffect } from 'react';
import {
    Paper, Typography, Stack, Chip, Button, Checkbox, Box,
    Tooltip, Popover, IconButton, useTheme, useMediaQuery
} from '@mui/material';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { motion, AnimatePresence } from 'framer-motion';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { API_BASE } from '../../../../Auth/Utilities/contants.js';

function stripHtml(html) {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || "";
}

function renderSafeHtml(markdown, truncate = true) {
    const raw = marked(markdown || '');
    const text = stripHtml(raw);
    const content = truncate ? (text.slice(0, 120) + (text.length > 120 ? '…' : '')) : text;
    const html = marked(content.replace(/\n/g, ' '));
    return DOMPurify.sanitize(html, { ALLOWED_TAGS: ['b', 'strong', 'i', 'em'], ALLOWED_ATTR: [] });
}

export default function ProjectCard({
    project,
    updateProjectStatus,
    toggleProjectSelection,
    selectedIds = [],
    handleOpenDetails,
    onRequestDelete,
    onEditProject,
    getIndustryLabel,
    index = 0,
    pinnedProjects = [],
    togglePinProject,
    showOnlyPinned = false,
    isReadOnlyAdmin = false,
    canSelect = true,
    canModerate = true,
}) {
    const [showDescription, setShowDescription] = useState(false);
    const [popoverAnchor, setPopoverAnchor] = useState(null);
    const [applicantsCount, setApplicantsCount] = useState({ individual: 0, team: 0, pending: 0 });

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const isPinned = pinnedProjects.includes(project.id);
    const statusColor = project.enable_disable ? 'success' : project.isPending ? 'warning' : 'error';
    const statusLabel = project.enable_disable ? 'Accepted' : project.isPending ? 'Pending' : 'Rejected';

    useEffect(() => {
        const fetchCount = async () => {
            try {
                const [indRes, teamRes] = await Promise.all([
                    fetch(`${API_BASE}/applications/posts/applicants/${project.id}/`, {
                        headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
                    }),
                    fetch(`${API_BASE}/applications/posts/team-applicants/${project.id}/`, {
                        headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
                    })
                ]);
                if (indRes.ok && teamRes.ok) {
                    const ind = await indRes.json();
                    const teams = await teamRes.json();
                    const pending = ind.filter(a => a.status === 'pending').length + teams.filter(t => t.status === 'pending').length;
                    setApplicantsCount({ individual: ind.length, team: teams.length, pending });
                }
            } catch (e) {
                console.error('Applicants count', e);
            }
        };
        fetchCount();
    }, [project.id]);

    if (showOnlyPinned && !isPinned) return null;

    const title = (project.nume || '').length > 55 ? project.nume.slice(0, 52) + '…' : (project.nume || 'Untitled');
    const byLine = project.posted_by_delegate
        ? `Posted by ${project.actual_poster_name || project.actual_poster_username} on behalf of ${project.posted_on_behalf_of_name || project.numePrenume || project.username}`
        : `By ${project.numePrenume || project.username || 'Unknown'}`;

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: index * 0.03 }}
        >
            <Paper
                elevation={0}
                sx={{
                    border: '1px solid',
                    borderColor: isPinned ? 'warning.main' : 'divider',
                    borderLeftWidth: 4,
                    borderLeftColor: `${statusColor}.main`,
                    borderRadius: 2,
                    overflow: 'hidden',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                        borderColor: 'primary.main',
                        boxShadow: 1,
                    },
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', md: 'row' },
                        alignItems: { xs: 'stretch', md: 'center' },
                        gap: { xs: 1.5, md: 2 },
                        p: 2,
                        flexWrap: 'wrap',
                    }}
                >
                    {/* Left: checkbox + main info */}
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, flex: '1 1 280px', minWidth: 0 }}>
                        <Checkbox
                            checked={canSelect ? selectedIds.includes(project.id) : false}
                            onChange={() => canSelect && toggleProjectSelection(project.id)}
                            disabled={!canSelect}
                            size="small"
                            sx={{ mt: 0.25, visibility: canSelect ? 'visible' : 'hidden' }}
                        />
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                <Tooltip title={project.nume}>
                                    <Typography variant="subtitle1" fontWeight={600} noWrap sx={{ maxWidth: { xs: '100%', sm: 320 } }}>
                                        {title}
                                    </Typography>
                                </Tooltip>
                                {isPinned && (
                                    <StarIcon fontSize="small" color="warning" />
                                )}
                                {(applicantsCount.individual > 0 || applicantsCount.team > 0) && (
                                    <Tooltip title={`${applicantsCount.individual} individual, ${applicantsCount.team} team(s)`}>
                                        <Chip
                                            label={applicantsCount.pending > 0 ? `${applicantsCount.individual + applicantsCount.team} applicants (${applicantsCount.pending} pending)` : `${applicantsCount.individual + applicantsCount.team} applicants`}
                                            size="small"
                                            color={applicantsCount.pending > 0 ? 'warning' : 'default'}
                                            variant="outlined"
                                        />
                                    </Tooltip>
                                )}
                            </Box>
                            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 0.5 }} alignItems="center">
                                {(project.uvt_category_details || project.uvt_category) && (
                                    <>
                                        <Chip label={`UVT: ${project.uvt_category_details?.name ?? 'Uncategorized'}`} size="small" color="info" variant="outlined" sx={{ height: 20, fontSize: '0.7rem' }} />
                                        {(() => {
                                            const restrictions = Array.isArray(project.uvt_restrictions) ? project.uvt_restrictions : (project.uvt_restrictions && typeof project.uvt_restrictions === 'object' ? [project.uvt_restrictions] : []);
                                            if (restrictions.length === 0) return null;
                                            const tooltipContent = (
                                                <Box sx={{ p: 0.5, maxWidth: 320, color: '#fff' }}>
                                                    <Typography variant="caption" fontWeight={600} display="block" sx={{ mb: 0.5, borderBottom: 1, borderColor: 'rgba(255,255,255,0.3)', pb: 0.5, color: '#fff' }}>UVT eligibility</Typography>
                                                    {restrictions.map((r, i) => (
                                                        <Box key={i} sx={{ mb: i < restrictions.length - 1 ? 1 : 0, pb: i < restrictions.length - 1 ? 1 : 0, borderBottom: i < restrictions.length - 1 ? 1 : 0, borderColor: 'rgba(255,255,255,0.3)' }}>
                                                            <Typography variant="caption" fontWeight={600} display="block" sx={{ color: '#fff' }}>{r.faculty || '—'}</Typography>
                                                            {r.study_type && <Typography variant="caption" display="block" sx={{ color: 'rgba(255,255,255,0.85)' }}>{r.study_type}</Typography>}
                                                            {r.specializations?.length > 0 && <Typography variant="caption" display="block" sx={{ color: 'rgba(255,255,255,0.85)' }}>Specializări: {r.specializations.join(', ')}</Typography>}
                                                            {r.years?.length > 0 && <Typography variant="caption" display="block" sx={{ color: 'rgba(255,255,255,0.85)' }}>An(i): {r.years.join(', ')}</Typography>}
                                                        </Box>
                                                    ))}
                                                </Box>
                                            );
                                            return (
                                                <Tooltip title={tooltipContent} placement="top" arrow slotProps={{ popper: { sx: { '& .MuiTooltip-tooltip': { bgcolor: 'rgba(0,0,0,0.85)' } } } }}>
                                                    <Chip label={restrictions.length === 1 ? (restrictions[0].faculty || 'Restrictions') : `${restrictions.length} restricții`} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.65rem', borderColor: 'warning.light' }} />
                                                </Tooltip>
                                            );
                                        })()}
                                        <Typography variant="caption" color="text.secondary">•</Typography>
                                    </>
                                )}
                                <Typography variant="caption" color="text.secondary">
                                    {getIndustryLabel(project.industrie)}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">•</Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {project.data_inceput} – {project.data_final}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">•</Typography>
                                <Typography variant="caption" color="text.secondary">
                                    Team {project.nr_de_utilizatori}/{project.nr_max_de_utilizatori}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">•</Typography>
                                <Typography variant="caption" color="text.secondary" title={byLine} sx={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {byLine}
                                </Typography>
                            </Stack>
                            <AnimatePresence>
                                {showDescription && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                        style={{ overflow: 'hidden' }}
                                    >
                                        <Box
                                            sx={{
                                                mt: 1,
                                                py: 1,
                                                px: 1.5,
                                                bgcolor: 'action.hover',
                                                borderRadius: 1,
                                                fontSize: '0.8rem',
                                                color: 'text.secondary',
                                                '& p': { m: 0 },
                                            }}
                                            dangerouslySetInnerHTML={{ __html: renderSafeHtml(project.descriere || '', false) }}
                                        />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            <Button
                                size="small"
                                startIcon={showDescription ? <ExpandLessIcon /> : <DescriptionOutlinedIcon />}
                                onClick={() => setShowDescription((v) => !v)}
                                sx={{ mt: 0.5, textTransform: 'none' }}
                            >
                                {showDescription ? 'Hide description' : 'Preview description'}
                            </Button>
                        </Box>
                    </Box>

                    {/* Right: pin + status + actions */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                        <IconButton size="small" onClick={() => togglePinProject?.(project.id)}>
                            {isPinned ? <StarIcon fontSize="small" color="warning" /> : <StarBorderIcon fontSize="small" />}
                        </IconButton>
                        <Chip
                            label={statusLabel}
                            color={statusColor}
                            size="small"
                            sx={{ minWidth: 80, fontWeight: 600 }}
                        />
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                            {!isReadOnlyAdmin && (
                                <>
                                    {canModerate && (
                                        <>
                                            <Button
                                                size="small"
                                                variant="contained"
                                                color="success"
                                                onClick={() => updateProjectStatus(project.id, 'accept')}
                                                disabled={project.enable_disable === true}
                                            >
                                                Accept
                                            </Button>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                color="error"
                                                onClick={() => updateProjectStatus(project.id, 'reject')}
                                                disabled={project.enable_disable === false && !project.isPending}
                                            >
                                                Reject
                                            </Button>
                                        </>
                                    )}
                                    <Button
                                        size="small"
                                        color="error"
                                        variant="outlined"
                                        onClick={() => onRequestDelete?.(project.id)}
                                    >
                                        Delete
                                    </Button>
                                    {onEditProject && (
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            onClick={() => onEditProject(project)}
                                            startIcon={<EditOutlinedIcon />}
                                        >
                                            Edit
                                        </Button>
                                    )}
                                </>
                            )}
                            <Button size="small" variant="outlined" onClick={() => handleOpenDetails(project)}>
                                Details
                            </Button>
                        </Stack>
                    </Box>
                </Box>
            </Paper>
        </motion.div>
    );
}
