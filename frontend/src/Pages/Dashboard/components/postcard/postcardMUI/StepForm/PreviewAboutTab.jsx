import React from "react";
import {
    Box,
    Typography,
    Divider,
    Paper,
    Button,
    Stack,
    useMediaQuery,
    useTheme,
    Tooltip
} from "@mui/material";
import { CheckCircle, LocationOn, Description as DescriptionIcon, CalendarToday, Place, Person, Email } from "@mui/icons-material";
import { getCategoryIcon } from "../utils/categoryIcons.jsx";
import { renderFormattedHTML } from "../utils/htmlRender.jsx";
import LeadershipResourcesSummary from "./LeadershipResourcesSummary.jsx";

const industryList = [
    { code: "aia", label: "Agriculture and Food Industry" },
    { code: "eecs", label: "Energy Efficiency and Sustainable Construction" },
    { code: "icc", label: "Cultural and Creative Industries" },
    { code: "imp", label: "Manufacturing and Processing Industry" },
    { code: "ta", label: "IT&C and Automotive" },
    { code: "tsc", label: "Tourism, Health and Quality of Life" },
];

const PreviewAboutTab = ({ data, previewDocuments = [] }) => {
    const { projectName, domain, teamSize, startDate, endDate, description, contact_persons: contactPersons } = data;
    const authorName = data.author;

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    const glassStyle = {
        background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
        borderRadius: '16px',
        color: '#fff',
        padding: 2,
    };

    const domainLabel =
        industryList.find((item) => item.code === domain)?.label || domain;

    return (
        <Box
            sx={{
                maxWidth: { xs: "92%", sm: 700 },
                width: "100%",
                mx: "auto",
                mt: { xs: 2.5, sm: 0 },
                ...glassStyle,
            }}
        >
            {/* Project Header */}
            <Typography
                variant="h4"
                mb={isMobile ? 0.5 : 1}
                fontWeight="bold"
                textAlign="center"
                fontSize={isMobile ? "1.3rem" : "2rem"}
            >
                {projectName} {getCategoryIcon(domain)}
            </Typography>

            <Typography
                color="textSecondary"
                mb={isMobile ? 2 : 3}
                textAlign="center"
            >
                Posted by: {authorName || "Loading..."}
            </Typography>

            <Divider sx={{ my: isMobile ? 1.5 : 2 }} />

            {/* Info Chips */}
            <Box display="flex" flexWrap="wrap" gap={2} justifyContent="center" mb={3}>
                {[
                    `Category: ${domainLabel}`,
                    `Needed participants: ${teamSize}`
                ].map((text, idx) => (
                    <Paper
                        key={idx}
                        sx={{ p: 1.5, ...glassStyle }}
                    >
                        {text}
                    </Paper>
                ))}
            </Box>

            {/* Timeline */}
            <Typography
                variant="h6"
                mb={isMobile ? 1.5 : 2}
                fontWeight="bold"
                display="flex"
                alignItems="center"
                justifyContent="center"
                fontSize={isMobile ? "1rem" : "1.25rem"}
            >
                <CalendarToday sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#2196f3' }} />
                Timeline
            </Typography>

            {/* Main Timeline with Start/End */}
            <Box sx={{ position: 'relative', mb: 3 }}>
                <Box display="flex" alignItems="center" justifyContent="space-between" gap={2}>
                    <Box textAlign="center">
                        <Typography fontWeight="bold" color="success.main" fontSize={isMobile ? "0.9rem" : "1rem"}>Start</Typography>
                        <Typography fontSize={isMobile ? "0.8rem" : "0.9rem"}>{startDate || "Start"}</Typography>
                    </Box>
                    <Box sx={{ flexGrow: 1, position: 'relative', height: 40, mx: 2 }}>
                        {/* Timeline Line */}
                        <Box sx={{
                            position: 'absolute',
                            top: '50%',
                            left: 0,
                            right: 0,
                            height: 3,
                            bgcolor: '#90caf9',
                            transform: 'translateY(-50%)',
                            borderRadius: 2,
                        }} />

                        {/* "You are Here" Marker */}
                        {(() => {
                            const start = new Date(startDate);
                            const end = new Date(endDate);
                            const today = new Date();
                            start.setHours(0, 0, 0, 0);
                            end.setHours(0, 0, 0, 0);
                            today.setHours(0, 0, 0, 0);

                            // Hide marker if today is out of bounds
                            if (today < start || today > end) return null;

                            const totalDuration = end - start;
                            const elapsed = today - start;
                            // Clamp between 0 and 100
                            const currentPos = Math.min(Math.max((elapsed / totalDuration) * 100, 0), 100);

                            // Only show if today is somewhat relevant (or we clamp it to start/end)
                            return (
                                <Box
                                    sx={{
                                        position: 'absolute',
                                        left: `${currentPos}%`,
                                        top: '50%',
                                        transform: 'translate(-50%, -90%)', // Sit exactly on line
                                        zIndex: 10,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                    }}
                                >
                                    <Tooltip title="You are here (Today)" arrow placement="top">
                                        <LocationOn sx={{ color: '#2979ff', fontSize: 36, filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.5))' }} />
                                    </Tooltip>
                                </Box>
                            );
                        })()}

                        {/* Milestone Markers */}
                        {data.milestones && data.milestones.length > 0 && data.milestones.map((milestone, idx) => {
                            // Calculate position based on date
                            const start = new Date(startDate);
                            const end = new Date(endDate);
                            const milestoneDate = new Date(milestone.date);
                            const today = new Date();

                            // Normalize to midnight
                            start.setHours(0, 0, 0, 0);
                            end.setHours(0, 0, 0, 0);
                            milestoneDate.setHours(0, 0, 0, 0);
                            today.setHours(0, 0, 0, 0);

                            const totalDays = (end - start) / (1000 * 60 * 60 * 24);
                            const milestoneDays = (milestoneDate - start) / (1000 * 60 * 60 * 24);
                            const position = Math.min(Math.max((milestoneDays / totalDays) * 100, 0), 100);

                            // Determine status
                            const isPassed = milestoneDate <= today;
                            const markerColor = isPassed ? '#4caf50' : '#ff9800';

                            return (
                                <Box
                                    key={idx}
                                    sx={{
                                        position: 'absolute',
                                        left: `${position}%`,
                                        top: '50%',
                                        transform: 'translate(-50%, -50%)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        zIndex: 5
                                    }}
                                >
                                    <Tooltip
                                        title={
                                            <Box sx={{ p: 1, textAlign: 'center' }}>
                                                <Typography fontWeight="bold" fontSize="0.9rem">
                                                    {milestone.title}
                                                </Typography>
                                                <Typography fontSize="0.75rem" sx={{ opacity: 0.9 }}>
                                                    {milestone.date}
                                                </Typography>
                                            </Box>
                                        }
                                        arrow
                                        placement="top"
                                        componentsProps={{
                                            tooltip: {
                                                sx: {
                                                    bgcolor: isPassed ? 'rgba(76, 175, 80, 0.95)' : 'rgba(255,152,0,0.95)',
                                                    border: `1px solid ${isPassed ? 'rgba(76, 175, 80, 0.5)' : 'rgba(255,152,0,0.5)'}`,
                                                    borderRadius: 2,
                                                    boxShadow: `0 4px 12px ${isPassed ? 'rgba(76, 175, 80, 0.3)' : 'rgba(255,152,0,0.3)'}`,
                                                    '& .MuiTooltip-arrow': {
                                                        color: isPassed ? 'rgba(76, 175, 80, 0.95)' : 'rgba(255,152,0,0.95)',
                                                    }
                                                }
                                            }
                                        }}
                                    >
                                        <Box sx={{
                                            width: 14,
                                            height: 14,
                                            borderRadius: '50%',
                                            bgcolor: markerColor,
                                            border: '2px solid white',
                                            boxShadow: `0 0 8px ${isPassed ? 'rgba(76, 175, 80, 0.6)' : 'rgba(255,152,0,0.6)'}`,
                                            cursor: 'pointer',
                                            transition: 'transform 0.2s',
                                            '&:hover': {
                                                transform: 'scale(1.3)',
                                            }
                                        }} />
                                    </Tooltip>
                                </Box>
                            );
                        })}
                    </Box>
                    <Box textAlign="center">
                        <Typography fontWeight="bold" color="error.main" fontSize={isMobile ? "0.9rem" : "1rem"}>End</Typography>
                        <Typography fontSize={isMobile ? "0.8rem" : "0.9rem"}>{endDate || "End"}</Typography>
                    </Box>
                </Box>

                {/* Milestones List */}
                {
                    data.milestones && data.milestones.length > 0 && (
                        <Box sx={{ mt: 3 }}>
                            <Typography
                                variant="subtitle1"
                                fontWeight="bold"
                                textAlign="center"
                                mb={1}
                                color="rgba(255,255,255,0.8)"
                                fontSize={isMobile ? "0.9rem" : "1rem"}
                            >
                                <Place sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 16, color: '#ff9800' }} />
                                Key Milestones
                            </Typography>
                            <Box display="flex" flexWrap="wrap" gap={1.5} justifyContent="center">
                                {data.milestones.map((milestone, idx) => (
                                    <Paper
                                        key={idx}
                                        sx={{
                                            p: 1.5,
                                            background: 'rgba(255,152,0,0.15)',
                                            border: '1px solid rgba(255,152,0,0.3)',
                                            borderRadius: 2,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            minWidth: 120,
                                        }}
                                    >
                                        <Typography fontSize={isMobile ? "0.8rem" : "0.85rem"} fontWeight="bold" color="#ff9800">
                                            {milestone.title}
                                        </Typography>
                                        <Typography
                                            fontSize={isMobile ? "0.7rem" : "0.75rem"}
                                            color="rgba(255,255,255,0.7)"
                                        >
                                            {milestone.date}
                                        </Typography>
                                        {milestone.is_deadline && (
                                            <Box display="flex" alignItems="center" gap={0.5} mt={0.5}>
                                                <CheckCircle sx={{ fontSize: 14, color: '#4caf50' }} />
                                                <Typography fontSize="0.7rem" color="#4caf50">Deadline</Typography>
                                            </Box>
                                        )}
                                    </Paper>
                                ))}
                            </Box>
                        </Box>
                    )
                }
            </Box >

            <Divider sx={{ my: isMobile ? 1.5 : 2 }} />

            {/* Description Section */}
            <Typography
                variant="h5"
                fontWeight="bold"
                mb={2}
                fontSize={isMobile ? "1.1rem" : "1.5rem"}
                textAlign="center"
            >
                About this project
            </Typography>

            <Box
                sx={{
                    px: isMobile ? 2 : 4,
                    py: isMobile ? 2 : 3,
                    borderRadius: 2,
                    fontSize: isMobile ? "0.9rem" : "1rem",
                    color: "#fff",
                    lineHeight: 1.8,
                    mb: 3,
                    mx: "auto",
                    maxWidth: 650,
                    boxShadow: 1,
                    ...glassStyle,
                    textAlign: 'left'
                }}
            >
                {description ? renderFormattedHTML(description) : "No description provided."}
            </Box>

            <LeadershipResourcesSummary
                leadershipAcknowledged={Boolean(data.leadershipAcknowledged)}
                initiatorResources={data.initiatorResources}
                universityResources={data.universityResources}
            />

            {/* Contact Person(s) */}
            {contactPersons && contactPersons.length > 0 && (
                <>
                    <Divider sx={{ width: "60%", mx: "auto", my: 2 }} />
                    <Typography variant="h6" fontWeight="bold" mb={1.5} textAlign="center" fontSize={isMobile ? "1rem" : "1.15rem"} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                        <Person sx={{ fontSize: 20, color: '#2196f3' }} />
                        Contact Person(s)
                    </Typography>
                    <Stack spacing={1} sx={{ mb: 2, maxWidth: 400, mx: 'auto' }}>
                        {contactPersons.map((cp, idx) => (
                            <Paper key={idx} sx={{ p: 1.5, ...glassStyle, display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                <Person sx={{ fontSize: 18, color: 'rgba(255,255,255,0.8)' }} />
                                <Typography component="span" fontSize={isMobile ? "0.9rem" : "1rem"}>
                                    {cp.name || '—'}
                                </Typography>
                                {cp.email && (
                                    <>
                                        <Email sx={{ fontSize: 16, color: 'rgba(255,255,255,0.6)' }} />
                                        <Typography component="span" fontSize={isMobile ? "0.85rem" : "0.9rem"} color="rgba(255,255,255,0.85)">
                                            {cp.email}
                                        </Typography>
                                    </>
                                )}
                            </Paper>
                        ))}
                    </Stack>
                </>
            )}

            {/* Documents */}
            {
                previewDocuments?.length > 0 && (
                    <>
                        <Divider sx={{ width: "60%", mx: "auto", my: 2 }} />
                        <Stack
                            direction="row"
                            justifyContent="center"
                            spacing={2}
                            mt={2}
                            flexWrap="wrap"
                        >
                            {previewDocuments.map((doc, idx) => (
                                <Button
                                    key={idx}
                                    variant="contained"
                                    endIcon={<DescriptionIcon />}
                                    onClick={() => window.open(doc.previewUrl, "_blank")}
                                    sx={{
                                        fontSize: isMobile ? "0.75rem" : "0.9rem",
                                        py: isMobile ? 1 : 1.5,
                                        px: isMobile ? 2 : 3,
                                    }}
                                >
                                    Document {idx + 1}
                                </Button>
                            ))}
                        </Stack>
                    </>
                )
            }
        </Box >
    );
};

export default PreviewAboutTab;
