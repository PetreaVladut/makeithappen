// 🛠️ FIXED: ProjectCard with uniform height, Pin, LocalStorage, and sort support + limited preview text + truncated title
import React, { useState } from 'react';
import {
    Card, CardContent, Typography, Stack, Chip, Button,
    Checkbox, FormControlLabel, Tooltip, Box, Popover, IconButton
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import SearchIcon from '@mui/icons-material/Search';
import { motion, AnimatePresence } from 'framer-motion';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

function extractFirstSentences(markdown, sentenceCount = 2, charLimit = 180) {
    const html = marked(markdown || '');
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;
    const text = tempDiv.textContent || tempDiv.innerText || "";
    const trimmed = text.slice(0, charLimit);
    const matches = trimmed.match(/(.*?[.?!])(?:\s|$)/g) || [];
    return matches.slice(0, sentenceCount).join(' ').trim();
}

function renderSafeHtml(markdown, truncate = true) {
    const content = truncate ? extractFirstSentences(markdown, 2, 180) : markdown;
    const html = marked(content);
    return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'a'],
        ALLOWED_ATTR: ['href', 'target'],
    });
}

function stripHtml(html) {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || "";
}

export default function ProjectCard({
                                        project,
                                        updateProjectStatus,
                                        toggleProjectSelection,
                                        selectedIds = [],
                                        handleOpenDetails,
                                        onRequestDelete,
                                        getIndustryLabel,
                                        index = 0,
                                        pinnedProjects = [],
                                        togglePinProject,
                                        showOnlyPinned = false
                                    }) {
    const [expanded, setExpanded] = useState(false);
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [anchorEl, setAnchorEl] = useState(null);
    const [applicantsCount, setApplicantsCount] = useState({ individual: 0, team: 0, pending: 0 });

    const shortHtml = renderSafeHtml(project.descriere || '', true);
    const fullHtml = renderSafeHtml(project.descriere || '', false);
    const isShort = stripHtml(project.descriere || '').split(' ').length <= 15;
    const shouldAutoExpand = isShort && !expanded;
    const isPinned = pinnedProjects.includes(project.id);

    // Fetch applicants count
    React.useEffect(() => {
        const fetchApplicantsCount = async () => {
            try {
                const [individualsRes, teamsRes] = await Promise.all([
                    fetch(`/api/applications/posts/applicants/${project.id}/`, {
                        headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
                    }),
                    fetch(`/api/applications/posts/team-applicants/${project.id}/`, {
                        headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
                    })
                ]);

                if (individualsRes.ok && teamsRes.ok) {
                    const individuals = await individualsRes.json();
                    const teams = await teamsRes.json();
                    
                    const pendingCount = 
                        individuals.filter(a => a.status === 'pending').length +
                        teams.filter(t => t.status === 'pending').length;

                    setApplicantsCount({
                        individual: individuals.length,
                        team: teams.length,
                        pending: pendingCount
                    });
                }
            } catch (err) {
                console.error('Error fetching applicants count:', err);
            }
        };

        fetchApplicantsCount();
    }, [project.id]);

    const handleTogglePin = () => {
        togglePinProject?.(project.id);
    };

    const motionVariants = {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0, transition: { delay: index * 0.1 } },
        hover: { scale: 1.02, backgroundColor: '#f5f5f5' },
    };

    const handlePopoverClick = (event) => {
        setAnchorEl(event.currentTarget);
        setPopoverOpen(true);
    };

    const handlePopoverClose = () => {
        setPopoverOpen(false);
        setAnchorEl(null);
    };

    if (showOnlyPinned && !isPinned) return null;

    const truncatedTitle = (project.nume || '').length > 50
        ? project.nume.slice(0, 47) + '...'
        : project.nume;

    return (
        <motion.div variants={motionVariants} initial="initial" animate="animate" whileHover="hover">
            <Card
                elevation={3}
                sx={{
                    transition: 'all 0.3s ease-in-out',
                    border: isPinned ? '2px solid gold' : '1px solid transparent',
                    position: 'relative',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    '&:hover': { borderColor: 'primary.main' },
                    cursor: 'pointer',
                }}
            >
                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <IconButton onClick={handleTogglePin} sx={{ position: 'absolute', top: 8, right: 8 }}>
                        {isPinned ? <StarIcon color="warning" /> : <StarBorderIcon />}
                    </IconButton>

                    {/* Applicants Badge */}
                    {(applicantsCount.individual > 0 || applicantsCount.team > 0) && (
                        <Stack 
                            direction="row" 
                            spacing={0.5} 
                            sx={{ position: 'absolute', top: 8, left: 8, zIndex: 10 }}
                        >
                            {applicantsCount.pending > 0 && (
                                <Chip
                                    label={`${applicantsCount.pending} Pending`}
                                    color="warning"
                                    size="small"
                                    sx={{ fontWeight: 'bold', animation: 'pulse 2s infinite' }}
                                />
                            )}
                            <Tooltip title={`${applicantsCount.individual} individual, ${applicantsCount.team} team(s)`}>
                                <Chip
                                    label={`${applicantsCount.individual + applicantsCount.team} applicants`}
                                    color="primary"
                                    size="small"
                                    variant="outlined"
                                />
                            </Tooltip>
                        </Stack>
                    )}

                    <Stack spacing={1}>
                        <motion.div whileHover={{ scale: 1.01 }}>
                            <Tooltip title={project.nume}>
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={selectedIds.includes(project.id)}
                                            onChange={() => toggleProjectSelection(project.id)}
                                        />
                                    }
                                    label={<Typography fontWeight={600}>{truncatedTitle}</Typography>}
                                />
                            </Tooltip>
                        </motion.div>

                        <Box>
                            <AnimatePresence initial={false}>
                                <motion.div
                                    key={expanded || shouldAutoExpand ? 'expanded' : 'collapsed'}
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 10 }}
                                    transition={{ duration: 0.3 }}
                                >
                                    <Box
                                        onClick={handlePopoverClick}
                                        sx={{
                                            display: 'flex', alignItems: 'center', gap: 1,
                                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                                            backgroundColor: 'rgba(144,202,249,0.1)',
                                            border: '1px dashed #90caf9',
                                            p: 1, borderRadius: 2,
                                            cursor: 'pointer', fontWeight: 500,
                                            transition: 'all 0.3s ease-in-out',
                                            '&:hover': { backgroundColor: 'rgba(144,202,249,0.15)', boxShadow: 2 },
                                            '& a': { color: 'primary.main', textDecoration: 'underline' },
                                            '& strong': { fontWeight: 600 },
                                            '& em': { fontStyle: 'italic' },
                                        }}
                                    >
                                        <Box
                                            component="span"
                                            sx={{
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                whiteSpace: 'nowrap',
                                                flex: 1,
                                                display: '-webkit-box',
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: 'vertical'
                                            }}
                                            dangerouslySetInnerHTML={{ __html: expanded || shouldAutoExpand ? fullHtml : shortHtml }}
                                        />
                                        <SearchIcon sx={{ fontSize: 18, color: 'primary.main' }} />
                                    </Box>
                                </motion.div>
                            </AnimatePresence>

                            <Popover
                                open={popoverOpen}
                                anchorEl={anchorEl}
                                onClose={handlePopoverClose}
                                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                                transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                                slotProps={{ paper: { sx: { maxWidth: 300, p: 2 } } }}
                            >
                                <Box
                                    sx={{ '& a': { color: 'primary.main' }, '& p': { m: 0 } }}
                                    dangerouslySetInnerHTML={{ __html: fullHtml }}
                                />
                            </Popover>
                        </Box>

                        {!isShort && (
                            <motion.div whileTap={{ scale: 0.97 }}>
                                <Button
                                    size="small"
                                    onClick={() => setExpanded(!expanded)}
                                    startIcon={expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                                >
                                    {expanded ? 'Show less' : 'Show more'}
                                </Button>
                            </motion.div>
                        )}

                        <Typography variant="caption" display="block">
                            By: {project.numePrenume || project.username || 'Unknown'}
                        </Typography>
                        <Typography variant="body2">Industry: {getIndustryLabel(project.industrie)}</Typography>
                        <Typography variant="body2">Duration: {project.data_inceput} – {project.data_final}</Typography>
                        <Typography variant="caption">
                            Team: {project.nr_de_utilizatori}/{project.nr_max_de_utilizatori}
                        </Typography>

                        <Chip
                            label={
                                project.enable_disable ? 'Accepted' : project.isPending ? 'Pending' : 'Rejected'
                            }
                            color={
                                project.enable_disable ? 'success' : project.isPending ? 'warning' : 'error'
                            }
                            size="small"
                        />

                        <Stack direction="row" spacing={1}>
                            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                                <Button
                                    size="small"
                                    variant="contained"
                                    color="success"
                                    onClick={() => updateProjectStatus(project.id, 'accept')}
                                    disabled={project.enable_disable === true}
                                >
                                    Accept
                                </Button>
                            </motion.div>
                            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                                <Button
                                    size="small"
                                    variant="outlined"
                                    color="error"
                                    onClick={() => updateProjectStatus(project.id, 'reject')}
                                    disabled={project.enable_disable === false && project.isPending === false}
                                >
                                    Reject
                                </Button>
                            </motion.div>
                            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                                <Button size="small" onClick={() => handleOpenDetails(project)}>Details</Button>
                            </motion.div>
                            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                                <Button
                                    size="small"
                                    color="error"
                                    onClick={() => onRequestDelete?.(project.id)}
                                    disabled={!onRequestDelete}
                                >
                                    Delete
                                </Button>
                            </motion.div>
                        </Stack>
                    </Stack>
                </CardContent>
            </Card>
        </motion.div>
    );
}
