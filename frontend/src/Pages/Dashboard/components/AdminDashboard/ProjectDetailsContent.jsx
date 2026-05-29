import React, { useEffect, useState } from 'react';
import { Typography, Stack, Button, Popover, Box } from '@mui/material';
import ApplicantsInfoPanel from './ApplicantsInfoPanel';
import DetailRow from './DetailRow';
import { renderFormattedHTML } from '../postcard/postcardMUI/utils/htmlRender.jsx';
import { authFetch } from '../../../Auth/Utilities/authFetch';
import { motion, AnimatePresence } from 'framer-motion';

function calculateSimilarityScore(base, compare) {
    const baseWords = new Set((base.nume + ' ' + base.descriere).toLowerCase().split(/\W+/));
    const compareWords = new Set((compare.nume + ' ' + compare.descriere).toLowerCase().split(/\W+/));
    let common = 0;
    for (let word of baseWords) {
        if (compareWords.has(word)) common++;
    }
    return common;
}

export default function ProjectDetailsContent({ project, onRelatedClick, readOnly = false }) {
    const [related, setRelated] = useState([]);
    const [anchorEl, setAnchorEl] = useState(null);
    const [hoveredProject, setHoveredProject] = useState(null);

    useEffect(() => {
        if (!project || !project.industrie) return;

        authFetch('/posts/all/', { method: 'GET' })
            .then(res => res.ok ? res.json() : Promise.reject(res))
            .then(data => {
                const candidates = data.filter(p => p.id !== project.id);
                const scored = candidates.map(p => ({ ...p, score: calculateSimilarityScore(project, p) }));
                const topRelated = scored
                    .filter(p => p.industrie === project.industrie || p.score > 0)
                    .sort((a, b) => b.score - a.score)
                    .slice(0, 5);
                setRelated(topRelated);
            })
            .catch(() => setRelated([]));
    }, [project]);

    const handleHover = (event, proj) => {
        setAnchorEl(event.currentTarget);
        setHoveredProject(proj);
    };

    const handleHoverLeave = () => {
        setAnchorEl(null);
        setHoveredProject(null);
    };

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
            >
                <Typography variant="h6" gutterBottom>{project.nume}</Typography>

                {renderFormattedHTML(project.descriere)}

                <DetailRow label="Industry" value={project.industrie?.label} />
                {(project.uvt_category_details || project.uvt_category) && (
                    <DetailRow label="UVT category" value={project.uvt_category_details?.name ?? 'Uncategorized'} />
                )}
                {(project.uvt_category_details || project.uvt_category) && (() => {
                    const restrictions = Array.isArray(project.uvt_restrictions) ? project.uvt_restrictions : (project.uvt_restrictions && typeof project.uvt_restrictions === 'object' ? [project.uvt_restrictions] : []);
                    if (restrictions.length === 0) {
                        const categoryFaculty = (project.uvt_category_details?.restriction_faculty || project.uvt_category?.restriction_faculty || '').trim();
                        if (!categoryFaculty) return <DetailRow label="UVT eligibility" value="No restriction" />;
                        if (categoryFaculty.toUpperCase() === 'ALL_UVT') return <DetailRow label="UVT eligibility" value="All UVT students" />;
                        return <DetailRow label="UVT eligibility" value={categoryFaculty} />;
                    }
                    return (
                        <Box sx={{ mt: 1 }}>
                            <Typography variant="subtitle2" color="text.secondary" gutterBottom>UVT eligibility (set by initiator)</Typography>
                            <Stack spacing={1}>
                                {restrictions.map((r, i) => (
                                    <Box key={i} sx={{ pl: 1, borderLeft: 2, borderColor: 'divider' }}>
                                        <Typography variant="body2"><strong>{r.faculty || '—'}</strong>{r.study_type ? ` • ${r.study_type}` : ''}</Typography>
                                        {r.specializations?.length > 0 && (
                                            <Typography variant="caption" display="block" color="text.secondary">Specializations: {r.specializations.join(', ')}</Typography>
                                        )}
                                        {r.years?.length > 0 && (
                                            <Typography variant="caption" display="block" color="text.secondary">Years: {r.years.join(', ')}</Typography>
                                        )}
                                    </Box>
                                ))}
                            </Stack>
                        </Box>
                    );
                })()}
                <DetailRow label="Date" value={`${project.data_inceput} – ${project.data_final}`} />
                <DetailRow label="Team Size" value={`${project.nr_de_utilizatori}/${project.nr_max_de_utilizatori}`} />
                {project.posted_by_delegate && (
                    <>
                        <DetailRow label="Posted by (delegate)" value={project.actual_poster_name || project.actual_poster_username} />
                        <DetailRow label="On behalf of" value={project.posted_on_behalf_of_name || project.numePrenume} />
                    </>
                )}

                <Typography variant="subtitle1" mt={3}>Applicants</Typography>
                <ApplicantsInfoPanel projectId={project.id} readOnly={readOnly} />

                {related.length > 0 && (
                    <>
                        <Typography variant="subtitle1" mt={4}>Related Projects</Typography>
                        <Stack spacing={1} mt={1}>
                            {related.map((p) => (
                                <Button
                                    key={p.id}
                                    variant="text"
                                    onClick={() => onRelatedClick?.(p)}
                                    onMouseEnter={(e) => handleHover(e, p)}
                                    onMouseLeave={handleHoverLeave}
                                    sx={{ justifyContent: 'flex-start', textTransform: 'none' }}
                                >
                                    {p.nume}
                                </Button>
                            ))}
                        </Stack>

                        <Popover
                            open={!!hoveredProject}
                            anchorEl={anchorEl}
                            onClose={handleHoverLeave}
                            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
                            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                            disableRestoreFocus
                        >
                            <Box p={2} maxWidth={300}>
                                <Typography fontWeight={600}>{hoveredProject?.nume}</Typography>
                                <Typography variant="body2" gutterBottom>
                                    {hoveredProject?.descriere?.slice(0, 100)}...
                                </Typography>
                                <Typography variant="caption" display="block">
                                    Team: {hoveredProject?.nr_de_utilizatori}/{hoveredProject?.nr_max_de_utilizatori}
                                </Typography>
                                <Typography variant="caption">
                                    {hoveredProject?.data_inceput} – {hoveredProject?.data_final}
                                </Typography>
                            </Box>
                        </Popover>
                    </>
                )}
            </motion.div>
        </AnimatePresence>
    );
}