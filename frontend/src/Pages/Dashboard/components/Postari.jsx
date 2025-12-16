import React, { useEffect, useState } from "react";
import {
    Box,
    Typography,
    Paper,
    IconButton,
    Button,
    Divider,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Tooltip
} from "@mui/material";
import { ThumbUpAlt, Favorite, Delete, CheckCircle, LocationOn } from "@mui/icons-material";
import axios from "axios";
import UserProfileDialog from "./UserProfileDialog";

const getCategoryIcon = (category) => {
    const icons = {
        "Agriculture and Food Industry": "🌾",
        "Energy Efficiency and Sustainable Construction": "🌇️",
        "Cultural and Creative Industries": "🎨",
        "Manufacturing and Processing Industry": "🏭",
        "IT&C and Automotive": "🚗",
        "Tourism, Health and Quality of Life": "🌍",
    };
    return icons[category] || "❓";
};

const glassStyle = {
    background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
    borderRadius: '16px',
    color: '#fff',
    padding: 2,
};


const renderFormattedHTML = (html) => (
    <Box
        sx={{
            '& .ql-align-center': { textAlign: 'center' },
            '& .ql-align-right': { textAlign: 'right' },
            '& .ql-align-justify': { textAlign: 'justify' },
            '& .ql-font-serif': { fontFamily: 'serif' },
            '& .ql-font-monospace': { fontFamily: 'monospace' },
            '& .ql-size-small': { fontSize: '0.75em' },
            '& .ql-size-large': { fontSize: '1.5em' },
            '& .ql-size-huge': { fontSize: '2.5em' },
            '& .ql-direction-rtl': { direction: 'rtl', textAlign: 'right' },
            '& .ql-syntax': {
                fontFamily: 'monospace',
                backgroundColor: 'rgba(0, 0, 0, 0.2)',
                color: '#90caf9',
                padding: '15px',
                borderRadius: '8px',
                margin: '10px 0',
                whiteSpace: 'pre-wrap',
                overflowX: 'auto'
            },
            '& h1': {
                fontSize: '2rem',
                fontWeight: 600,
                color: 'white',
                marginBottom: '1rem',
                borderBottom: '2px solid rgba(144, 202, 249, 0.2)',
                paddingBottom: '0.5rem'
            },
            '& h2': {
                fontSize: '1.5rem',
                fontWeight: 600,
                color: 'white',
                marginBottom: '0.75rem'
            },
            '& h3': {
                fontSize: '1.25rem',
                fontWeight: 600,
                color: 'white',
                marginBottom: '0.75rem'
            },
            '& p': {
                marginBottom: '1rem',
                lineHeight: 1.6
            },
            '& ul, & ol': {
                paddingLeft: '1.5rem',
                marginBottom: '1rem'
            },
            '& li': {
                marginBottom: '0.5rem'
            },
            '& blockquote': {
                borderLeft: '4px solid rgba(144, 202, 249, 0.3)',
                paddingLeft: '1rem',
                margin: '1rem 0',
                fontStyle: 'italic',
                color: 'rgba(255, 255, 255, 0.8)'
            },
            '& a': {
                color: '#2196f3',
                textDecoration: 'none',
                '&:hover': {
                    textDecoration: 'underline'
                }
            },
            '& strong': {
                color: '#90caf9',
                fontWeight: 600
            },
            '& em': {
                fontStyle: 'italic'
            },
            '& u': {
                textDecoration: 'underline'
            },
            '& s': {
                textDecoration: 'line-through'
            },
        }}
        dangerouslySetInnerHTML={{ __html: html }}
    />
);

const Postari = ({ posts, activeTab }) => {
    const [individuals, setIndividuals] = useState(posts[0].individuals);
    const [teams, setTeams] = useState(posts[0].teams);
    const [participants, setParticipants] = useState([]);
    const [teamParticipants, setTeamParticipants] = useState([]);
    const [loadingParticipants, setLoadingParticipants] = useState(false);
    const [userTeamStatus, setUserTeamStatus] = useState({ has_team: false });
    const [loadingTeamStatus, setLoadingTeamStatus] = useState(true);
    const [applicationStatus, setApplicationStatus] = useState({
        has_individual_application: false,
        has_team_application: false,
        has_any_application: false,

        loading: true
    });

    // New state for application answers
    const [applyDialogOpen, setApplyDialogOpen] = useState(false);
    const [applyAnswers, setApplyAnswers] = useState({});

    const [pendingApplyType, setPendingApplyType] = useState(null); // "individual" or "team"

    // State for viewing answers (initiator view)
    const [viewAnswersDialog, setViewAnswersDialog] = useState({ open: false, answers: [], applicantName: "" });

    // State for user profile dialog
    const [profileDialog, setProfileDialog] = useState({ open: false, userId: null });

    // Config for delete functionality
    const [currentUser, setCurrentUser] = useState(null);

    const post = posts[0];
    // individuals now includes both individual applicants and team members
    const isFull = individuals >= post.size;

    const token = localStorage.getItem("accessToken");

    useEffect(() => {
        if (activeTab === "participants") {
            fetchParticipants();
            fetchTeamParticipants();
        }
    }, [activeTab]);

    useEffect(() => {
        checkTeamStatus();
        checkApplicationStatus();
        // Fetch current user to check ownership
        axios.get("/api/auth/me/", {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setCurrentUser(res.data)).catch(err => console.error(err));
    }, []);




    // Calculate Application Deadline
    const deadlineMilestone = post.milestones?.find(m => m.is_deadline);
    const applicationDeadline = deadlineMilestone ? deadlineMilestone.date : post.end;

    // Normalize dates for accurate deadline comparison (End of day logic)
    const todayCheck = new Date();
    todayCheck.setHours(0, 0, 0, 0);
    const deadlineDate = new Date(applicationDeadline);
    deadlineDate.setHours(0, 0, 0, 0);

    // Closed only if today is STRICTLY AFTER deadline
    const isApplicationClosed = todayCheck > deadlineDate;
    const checkTeamStatus = async () => {
        try {
            const res = await axios.get(`/api/applications/team-status/`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            setUserTeamStatus(res.data);
        } catch (err) {
            console.error("Error checking team status:", err);
        } finally {
            setLoadingTeamStatus(false);
        }
    };

    const checkApplicationStatus = async () => {
        try {
            const res = await axios.get(`/api/applications/posts/${post.id}/application-status/`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            setApplicationStatus({
                ...res.data,
                loading: false
            });
        } catch (err) {
            console.error("Error checking application status:", err);
            setApplicationStatus(prev => ({ ...prev, loading: false }));
        }
    };

    const handleDeleteProject = async () => {
        if (!window.confirm("Are you sure you want to delete this project? This action cannot be undone.")) {
            return;
        }
        try {
            await axios.delete(`${import.meta.env.VITE_BACKEND_URL || ""}/api/posts/delete/${post.id}/`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            window.location.reload();
        } catch (err) {
            console.error("Error deleting project:", err);
            alert("Failed to delete project. Please try again.");
        }
    };

    const fetchParticipants = async () => {
        setLoadingParticipants(true);
        try {
            const res = await axios.get(`/api/applications/posts/applicants/${post.id}/`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            setParticipants(res.data);
        } catch (err) {
            console.error("Error fetching applicants:", err);
        } finally {
            setLoadingParticipants(false);
        }
    };

    const fetchTeamParticipants = async () => {
        try {
            const res = await axios.get(`/api/applications/posts/team-applicants/${post.id}/`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            setTeamParticipants(res.data);
        } catch (err) {
            console.error("Error fetching team applicants:", err);
        }
    };

    const handleDecision = async (applicantId, type) => {
        try {
            await axios.post(
                `/api/applications/posts/${post.id}/${type}/${applicantId}/`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            setParticipants(prev =>
                prev.map(p =>
                    p.user_id === applicantId ? { ...p, status: type === "accept" ? "accepted" : "rejected" } : p
                )
            );

            // Refresh post data to update the members count bar
            try {
                const postRes = await axios.get(`/api/posts/public/`);
                const updatedPost = postRes.data.find(p => p.id === post.id);
                if (updatedPost) {
                    setIndividuals(updatedPost.nr_de_utilizatori);
                }
            } catch (refreshErr) {
                console.error("Error refreshing post data:", refreshErr);
            }
        } catch (err) {
            console.error("Error during decision:", err);
        }
    };

    const handleTeamDecision = async (teamId, type) => {
        try {
            await axios.post(
                `/api/applications/posts/${post.id}/${type}-team/${teamId}/`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            setTeamParticipants(prev =>
                prev.map(p =>
                    p.team === teamId ? { ...p, status: type === "accept" ? "accepted" : "rejected" } : p
                )
            );

            // Refresh post data to update the members count bar
            try {
                const postRes = await axios.get(`/api/posts/public/`);
                const updatedPost = postRes.data.find(p => p.id === post.id);
                if (updatedPost) {
                    setIndividuals(updatedPost.nr_de_utilizatori);
                }
            } catch (refreshErr) {
                console.error("Error refreshing post data:", refreshErr);
            }
        } catch (err) {
            console.error("Error during team decision:", err);
        }
    };

    const submitApplication = async (type, answersList = []) => {
        try {
            const payload = { answers: answersList };
            const url = type === "individual"
                ? `/api/applications/posts/apply/${post.id}/`
                : `/api/applications/posts/apply-team/${post.id}/`;

            await axios.post(url, payload, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
                },
            });

            if (type === "individual") {
                alert("Application submitted successfully!");
            } else {
                alert(`Your team "${userTeamStatus.team_name}" has successfully applied to this project!`);
            }

            setApplyDialogOpen(false);
            setApplyAnswers({});
            setPendingApplyType(null);
            await checkApplicationStatus();

        } catch (err) {
            console.error("Eroare la aplicare:", err);
            const errorMsg = err.response?.data?.error || "A apărut o eroare la aplicare.";
            alert(errorMsg);
        }
    };

    const initiateApply = (type) => {
        // Select correct questions based on application type
        const questions = type === "team"
            ? (post.team_application_questions || [])
            : (post.application_questions || []);

        setPendingApplyType(type);

        if (questions.length > 0) {
            setApplyDialogOpen(true);

            // Initialize empty answers
            const initialAnswers = {};
            questions.forEach(q => {
                initialAnswers[q.text] = "";
            });
            setApplyAnswers(initialAnswers);
        } else {
            // No questions, submit directly
            submitApplication(type);
        }
    };

    const handleDialogSubmit = () => {
        // Format answers as list of objects - use correct questions based on type
        const questions = pendingApplyType === "team"
            ? (post.team_application_questions || [])
            : (post.application_questions || []);
        const formattedAnswers = questions.map(q => ({
            question: q.text,
            answer: applyAnswers[q.text] || ""
        }));

        submitApplication(pendingApplyType, formattedAnswers);
    };

    return (
        <Box
            sx={{
                maxWidth: 700, width: "100%", mx: "auto", ...glassStyle
            }}
        >


            {activeTab === "about" && (
                <Box sx={{ mt: 4 }}>
                    {/* Header Info (Merged from Information) */}
                    <Typography variant="h4" mb={1} fontWeight="bold">
                        {post.title} {getCategoryIcon(post.domain)}
                    </Typography>
                    <Typography color="#ccc" mb={3}>
                        Posted by: {post.numePrenume} ({post.username})
                    </Typography>

                    <Divider sx={{ my: 2, borderColor: "rgba(255,255,255,0.2)" }} />

                    <Box display="flex" flexWrap="wrap" gap={2} justifyContent="center" mb={3}>
                        <Paper sx={{ p: 2, ...glassStyle }}>Category: {post.domain}</Paper>
                        <Paper sx={{ p: 2, ...glassStyle }}>Individual Applicants: {individuals}</Paper>
                        <Paper sx={{ p: 2, ...glassStyle }}>Team Applicants: {teams}</Paper>
                        <Paper sx={{ p: 2, ...glassStyle }}>Team Size: {post.size}</Paper>
                    </Box>

                    <Divider sx={{ my: 2, borderColor: "rgba(255,255,255,0.2)" }} />

                    <Typography variant="h6" mb={2}>📅 Timeline</Typography>

                    {/* Main Timeline with Start/End */}
                    <Box sx={{ position: 'relative', mb: 3 }}>
                        <Box display="flex" alignItems="center" justifyContent="space-between" gap={2}>
                            <Box textAlign="center">
                                <Typography fontWeight="bold" color="success.main">Start</Typography>
                                <Typography fontSize="0.9rem">{post.start}</Typography>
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
                                    const start = new Date(post.start);
                                    const end = new Date(post.end);
                                    const today = new Date();
                                    // Normalize to midnight for accurate day comparison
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
                                                transform: 'translate(-50%, -90%)', // Sit exactly on line (icon bottom)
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
                                {post.milestones && post.milestones.map((milestone, idx) => {
                                    // Calculate position based on date
                                    const start = new Date(post.start);
                                    const end = new Date(post.end);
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
                                    const markerColor = isPassed ? '#4caf50' : '#ff9800'; // Green if passed, Orange if future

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
                                <Typography fontWeight="bold" color="error.main">End</Typography>
                                <Typography fontSize="0.9rem">{post.end}</Typography>
                            </Box>
                        </Box>

                        {/* Milestones List */}
                        {post.milestones && post.milestones.length > 0 && (
                            <Box sx={{ mt: 3 }}>
                                <Typography variant="subtitle2" mb={1} textAlign="center" color="rgba(255,255,255,0.8)">
                                    📍 Key Milestones
                                </Typography>
                                <Box display="flex" flexWrap="wrap" gap={1.5} justifyContent="center">
                                    {post.milestones.map((milestone, idx) => (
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
                                            <Typography fontSize="0.85rem" fontWeight="bold" color="#ff9800">
                                                {milestone.title}
                                            </Typography>
                                            <Typography fontSize="0.75rem" color="rgba(255,255,255,0.7)">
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
                        )}
                    </Box>

                    <Divider sx={{ width: "60%", mx: "auto", my: 3 }} />

                    {/* About Content */}
                    <Typography variant="h5" fontWeight="bold" mb={3}>About this project</Typography>
                    <Box
                        sx={{
                            px: 4,
                            py: 3,
                            borderRadius: 2,
                            fontSize: "1rem",
                            color: "#fff",
                            lineHeight: 1.8,
                            mb: 4,
                            mx: "auto",
                            maxWidth: 650,
                            boxShadow: 1,
                            ...glassStyle,
                            textAlign: 'left'
                        }}
                    >
                        {post.description ? renderFormattedHTML(post.description) : "No description provided."}
                    </Box>

                    <Divider sx={{ width: "60%", mx: "auto", my: 3 }} />

                    {post.documents?.length > 0 ? (
                        <Box display="flex" flexWrap="wrap" gap={2} justifyContent="center" mt={2}>
                            {post.documents.map((docPath, index) => (
                                <Button
                                    key={index}
                                    variant="contained"
                                    color="primary"
                                    endIcon={<span role="img" aria-label="pdf">📄</span>}
                                    onClick={() => window.open(`${import.meta.env.VITE_BACKEND_URL || ""}/media/${docPath}`, "_blank")}
                                    sx={{
                                        whiteSpace: "normal",
                                        wordBreak: "break-word",
                                        textAlign: "center",
                                        px: 2,
                                        py: 1,
                                        minWidth: 140,
                                        flex: { xs: "1 1 100%", sm: "1 1 auto" },
                                    }}
                                >
                                    Document {index + 1}
                                </Button>
                            ))}
                        </Box>
                    ) : (
                        <Typography color="text.secondary" textAlign="center" fontWeight="bold">
                            No documents uploaded for this project.
                        </Typography>
                    )}

                    {/* Delete Project Button for Owner */}
                    {currentUser && post.username === currentUser.username && (
                        <Box display="flex" justifyContent="center" mt={4}>
                            <Button
                                variant="contained"
                                color="error"
                                startIcon={<Delete />}
                                onClick={handleDeleteProject}
                                sx={{
                                    bgcolor: 'rgba(211, 47, 47, 0.9)',
                                    '&:hover': { bgcolor: '#d32f2f' }
                                }}
                            >
                                Delete Project
                            </Button>
                        </Box>
                    )}
                </Box>
            )}

            {activeTab === "members" && (
                <Box sx={{ mt: 1 }}>
                    <Typography variant="h4" mb={1}>Apply for this project</Typography>

                    {isApplicationClosed && (
                        <Paper sx={{ p: 2, bgcolor: 'rgba(211, 47, 47, 0.1)', border: '1px solid #ef5350', mb: 3 }}>
                            <Typography color="error" fontWeight="bold" textAlign="center">
                                ⚠️ Applications for this project are closed (Deadline: {applicationDeadline})
                            </Typography>
                        </Paper>
                    )}

                    <Box
                        display="flex"
                        flexDirection={{ xs: "column", sm: "row" }}
                        justifyContent="center"
                        alignItems="stretch"
                        gap={2}
                        mt={2}
                    >
                        <Button
                            fullWidth
                            variant="contained"
                            color="success"
                            disabled={isFull || applicationStatus.has_individual_application || applicationStatus.has_team_application || applicationStatus.loading || isApplicationClosed}
                            onClick={() => initiateApply("individual")}
                            sx={{
                                whiteSpace: "normal",
                                textAlign: "center",
                                px: 2,
                                py: 1,
                                minWidth: 120,
                            }}
                        >
                            {applicationStatus.has_individual_application ? "✓ ALREADY APPLIED" : "APPLY INDIVIDUALLY"}
                        </Button>
                        <Button
                            fullWidth
                            variant="contained"
                            color="info"
                            disabled={
                                isFull ||
                                !userTeamStatus.has_team ||
                                !userTeamStatus.is_leader ||
                                applicationStatus.has_any_application ||
                                applicationStatus.loading ||
                                isApplicationClosed
                            }
                            onClick={() => initiateApply("team")}
                            sx={{
                                whiteSpace: "normal",
                                textAlign: "center",
                                px: 2,
                                py: 1,
                                minWidth: 120,
                                color: '#fff'
                            }}
                        >
                            {applicationStatus.has_team_application
                                ? "✓ TEAM APPLIED"
                                : loadingTeamStatus
                                    ? "Loading..."
                                    : !userTeamStatus.has_team
                                        ? "APPLY AS A TEAM (no team)"
                                        : !userTeamStatus.is_leader
                                            ? "ONLY LEADER CAN APPLY"
                                            : `APPLY AS TEAM: ${userTeamStatus.team_name}`}
                        </Button>
                    </Box>

                    {applicationStatus.has_individual_application && (
                        <Box mt={2} textAlign="center">
                            <Typography color="info.main" fontWeight="bold">
                                ✓ You have already applied individually to this project!
                            </Typography>
                            <Button
                                variant="outlined"
                                color="error"
                                size="small"
                                sx={{ mt: 1 }}
                                onClick={async () => {
                                    if (!window.confirm("Are you sure you want to withdraw your application?")) return;
                                    try {
                                        const res = await axios.delete(`/api/applications/posts/${post.id}/withdraw/`, {
                                            headers: { Authorization: `Bearer ${token}` }
                                        });
                                        alert("Your application has been withdrawn!");
                                        checkApplicationStatus();
                                    } catch (err) {
                                        alert(err.response?.data?.error || "Error withdrawing application.");
                                    }
                                }}
                            >
                                🗑️ Withdraw Application
                            </Button>
                        </Box>
                    )}

                    {applicationStatus.has_team_application && (
                        <Box mt={2} textAlign="center">
                            <Typography color="info.main" fontWeight="bold">
                                ✓ Your team has already applied to this project!
                            </Typography>
                            {userTeamStatus.is_leader && (
                                <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    sx={{ mt: 1 }}
                                    onClick={async () => {
                                        if (!window.confirm("Are you sure you want to withdraw the team application?")) return;
                                        try {
                                            const res = await axios.delete(`/api/applications/posts/${post.id}/withdraw-team/`, {
                                                headers: { Authorization: `Bearer ${token}` }
                                            });
                                            alert("Team application has been withdrawn!");
                                            checkApplicationStatus();
                                        } catch (err) {
                                            alert(err.response?.data?.error || "Error withdrawing application.");
                                        }
                                    }}
                                >
                                    🗑️ Withdraw Team Application
                                </Button>
                            )}
                        </Box>
                    )}

                    {!userTeamStatus.has_team && !loadingTeamStatus && !applicationStatus.has_any_application && (
                        <Typography mt={2} color="warning.main" textAlign="center">
                            💡 You are not part of a team. Create or join a team to apply as a team!
                        </Typography>
                    )}

                    <Typography mt={3}>
                        Already accepted members: {individuals} out of {post.size}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        (Includes individual applicants and team members)
                    </Typography>

                    <Box mt={2} sx={{ backgroundColor: "rgba(255,255,255,0.15)", height: 10, borderRadius: 5 }}>
                        <Box
                            sx={{
                                backgroundColor: individuals >= post.size ? "#e57373" : "#81c784",
                                width: `${Math.min((individuals / post.size) * 100, 100)}%`,
                                height: "100%",
                                borderRadius: 5,
                                transition: "width 0.5s ease",
                            }}
                        />
                    </Box>

                    {individuals >= post.size && (
                        <Typography mt={2} color="error">
                            Team is full. Applications are closed.
                        </Typography>
                    )}
                </Box>
            )}

            {activeTab === "participants" && (
                <Box sx={{ mt: 4 }}>
                    <Typography variant="h4" mb={2}>Individual Applicants</Typography>
                    {loadingParticipants ? (
                        <Typography>Loading...</Typography>
                    ) : participants.length === 0 ? (
                        <Typography>No individual applicants yet.</Typography>
                    ) : (
                        participants.map((participant, index) => {
                            const username = participant.username;
                            return (
                                <Box key={index} sx={{
                                    display: "flex",
                                    flexDirection: { xs: "column", md: "row" },
                                    justifyContent: "space-between",
                                    alignItems: { xs: "flex-start", md: "center" },
                                    gap: 2,
                                    mb: 3,
                                    p: 2,
                                    border: "1px solid #444",
                                    borderRadius: 2,
                                    background: "rgba(255,255,255,0.05)"
                                }}>
                                    <Box textAlign="left" sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography variant="h6" fontWeight="bold">{participant.numePrenume}</Typography>
                                        <Typography variant="body2" color="gray">@{username}</Typography>
                                        <Typography variant="body2" color="gray">{participant.email}</Typography>
                                        <Typography variant="caption" color="lightgray">Status: {participant.status}</Typography>
                                    </Box>

                                    {/* Buttons container - stacked layout */}
                                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, minWidth: { xs: "100%", md: "auto" } }}>
                                        {/* Row 1: Decision buttons */}
                                        <Box display="flex" gap={1} justifyContent={{ xs: "stretch", md: "flex-end" }}>
                                            <Box
                                                sx={{
                                                    flex: { xs: 1, md: "none" },
                                                    width: { md: 90 },
                                                    height: 36,
                                                    backgroundColor: participant.status === "accepted" ? "gray" : "#2e7d32",
                                                    color: "white",
                                                    fontWeight: "bold",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    borderRadius: 1,
                                                    cursor: participant.status === "accepted" ? "not-allowed" : "pointer",
                                                    opacity: participant.status === "accepted" ? 0.5 : 1,
                                                    pointerEvents: participant.status === "accepted" ? "none" : "auto",
                                                    fontSize: "0.875rem",
                                                    transition: "all 0.2s",
                                                    "&:hover": { backgroundColor: participant.status === "accepted" ? "gray" : "#1b5e20" }
                                                }}
                                                onClick={() => handleDecision(participant.user_id, "accept")}
                                            >
                                                ✓ Accept
                                            </Box>
                                            <Box
                                                sx={{
                                                    flex: { xs: 1, md: "none" },
                                                    width: { md: 90 },
                                                    height: 36,
                                                    backgroundColor: participant.status === "rejected" ? "gray" : "#c62828",
                                                    color: "white",
                                                    fontWeight: "bold",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    borderRadius: 1,
                                                    cursor: participant.status === "rejected" ? "not-allowed" : "pointer",
                                                    opacity: participant.status === "rejected" ? 0.5 : 1,
                                                    pointerEvents: participant.status === "rejected" ? "none" : "auto",
                                                    fontSize: "0.875rem",
                                                    transition: "all 0.2s",
                                                    "&:hover": { backgroundColor: participant.status === "rejected" ? "gray" : "#b71c1c" }
                                                }}
                                                onClick={() => handleDecision(participant.user_id, "reject")}
                                            >
                                                ✗ Reject
                                            </Box>
                                        </Box>

                                        {/* Row 2: Action buttons */}
                                        <Box display="flex" gap={1} justifyContent={{ xs: "stretch", md: "flex-end" }}>
                                            <Box
                                                sx={{
                                                    flex: { xs: 1, md: "none" },
                                                    width: { md: 70 },
                                                    height: 36,
                                                    backgroundColor: participant.cv ? "#1565c0" : "#666",
                                                    color: "white",
                                                    fontWeight: 500,
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    borderRadius: 1,
                                                    cursor: participant.cv ? "pointer" : "not-allowed",
                                                    opacity: participant.cv ? 1 : 0.5,
                                                    pointerEvents: participant.cv ? "auto" : "none",
                                                    fontSize: "0.8rem",
                                                    transition: "all 0.2s",
                                                    "&:hover": { backgroundColor: participant.cv ? "#0d47a1" : "#666" }
                                                }}
                                                onClick={() => {
                                                    if (participant.cv) {
                                                        const base = import.meta.env.VITE_BACKEND_URL || "";
                                                        window.open(`${base}${participant.cv}`, "_blank");
                                                    }
                                                }}
                                            >
                                                📄 CV
                                            </Box>

                                            {participant.answers && participant.answers.length > 0 && (
                                                <Box
                                                    sx={{
                                                        flex: { xs: 1, md: "none" },
                                                        width: { md: 90 },
                                                        height: 36,
                                                        backgroundColor: "#0277bd",
                                                        color: "white",
                                                        fontWeight: 500,
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        borderRadius: 1,
                                                        cursor: "pointer",
                                                        fontSize: "0.8rem",
                                                        transition: "all 0.2s",
                                                        "&:hover": { backgroundColor: "#01579b" }
                                                    }}
                                                    onClick={() => setViewAnswersDialog({
                                                        open: true,
                                                        answers: participant.answers,
                                                        applicantName: participant.numePrenume
                                                    })}
                                                >
                                                    💬 Answers
                                                </Box>
                                            )}

                                            <Box
                                                sx={{
                                                    flex: { xs: 1, md: "none" },
                                                    width: { md: 70 },
                                                    height: 36,
                                                    backgroundColor: "#6a1b9a",
                                                    color: "white",
                                                    fontWeight: 500,
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    borderRadius: 1,
                                                    cursor: "pointer",
                                                    fontSize: "0.8rem",
                                                    transition: "all 0.2s",
                                                    "&:hover": { backgroundColor: "#4a148c" }
                                                }}
                                                onClick={() => setProfileDialog({ open: true, userId: participant.user_id })}
                                            >
                                                👤 Profil
                                            </Box>
                                        </Box>
                                    </Box>
                                </Box>
                            );
                        })
                    )}

                    <Divider sx={{ my: 4, borderColor: "rgba(255,255,255,0.2)" }} />

                    <Typography variant="h4" mb={2}>Team Applicants</Typography>
                    {teamParticipants.length === 0 ? (
                        <Typography>No team applicants yet.</Typography>
                    ) : (
                        teamParticipants.map((teamApp, index) => (
                            <Box key={index} sx={{
                                mb: 4,
                                p: 3,
                                border: "2px solid #1976d2",
                                borderRadius: 2,
                                background: "rgba(25, 118, 210, 0.1)"
                            }}>
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                    <Box>
                                        <Typography variant="h5" fontWeight="bold" color="#90caf9">
                                            🏆 {teamApp.team_name}
                                        </Typography>
                                        <Typography variant="body2" color="gray">
                                            Applied by: {teamApp.applied_by_name} (@{teamApp.applied_by_username})
                                        </Typography>
                                        <Typography variant="caption" color="lightgray">
                                            Status: {teamApp.status}
                                        </Typography>
                                    </Box>
                                    <Box display="flex" gap={2}>
                                        <Box
                                            sx={{
                                                width: 100,
                                                height: 40,
                                                backgroundColor: teamApp.status === "accepted" ? "gray" : "green",
                                                color: "white",
                                                fontWeight: "bold",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                borderRadius: 2,
                                                cursor: teamApp.status === "accepted" ? "not-allowed" : "pointer",
                                                opacity: teamApp.status === "accepted" ? 0.5 : 1,
                                                pointerEvents: teamApp.status === "accepted" ? "none" : "auto",
                                            }}
                                            onClick={() => handleTeamDecision(teamApp.team, "accept")}
                                        >
                                            Accept
                                        </Box>
                                        <Box
                                            sx={{
                                                width: 100,
                                                height: 40,
                                                backgroundColor: teamApp.status === "rejected" ? "gray" : "#7C0018",
                                                color: "white",
                                                fontWeight: "bold",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                borderRadius: 2,
                                                cursor: teamApp.status === "rejected" ? "not-allowed" : "pointer",
                                                opacity: teamApp.status === "rejected" ? 0.5 : 1,
                                                pointerEvents: teamApp.status === "rejected" ? "none" : "auto",
                                            }}
                                            onClick={() => handleTeamDecision(teamApp.team, "reject")}
                                        >
                                            Reject
                                        </Box>
                                    </Box>

                                    {teamApp.answers && teamApp.answers.length > 0 && (
                                        <Box
                                            sx={{
                                                width: 140,
                                                height: 40,
                                                backgroundColor: "#0288d1",
                                                color: "white",
                                                fontWeight: "bold",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                borderRadius: 2,
                                                cursor: "pointer",
                                            }}
                                            onClick={() => setViewAnswersDialog({
                                                open: true,
                                                answers: teamApp.answers,
                                                applicantName: teamApp.team_name
                                            })}
                                        >
                                            💬 Answers
                                        </Box>
                                    )}
                                </Box>

                                <Divider sx={{ my: 2, borderColor: "rgba(255,255,255,0.2)" }} />

                                <Typography variant="h6" mb={1}>Team Members:</Typography>
                                {teamApp.team_members?.map((member, idx) => (
                                    <Box key={idx} sx={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        p: 1.5,
                                        mb: 1,
                                        borderRadius: 1,
                                        background: "rgba(255,255,255,0.05)",
                                        border: "1px solid rgba(255,255,255,0.1)"
                                    }}>
                                        <Box>
                                            <Typography variant="body1" fontWeight="bold">
                                                {member.numePrenume} {member.is_leader && "👑"}
                                            </Typography>
                                            <Typography variant="body2" color="gray">
                                                @{member.username} • {member.email}
                                            </Typography>
                                        </Box>
                                        <Box display="flex" gap={1}>
                                            {member.cv && (
                                                <Box
                                                    sx={{
                                                        px: 2,
                                                        py: 1,
                                                        backgroundColor: "#1976d2",
                                                        color: "white",
                                                        fontWeight: "bold",
                                                        borderRadius: 1,
                                                        cursor: "pointer",
                                                        fontSize: "0.875rem"
                                                    }}
                                                    onClick={() => {
                                                        const base = import.meta.env.VITE_BACKEND_URL || "";
                                                        window.open(`${base}${member.cv}`, "_blank");
                                                    }}
                                                >
                                                    📄 View CV
                                                </Box>
                                            )}
                                            <Box
                                                sx={{
                                                    px: 2,
                                                    py: 1,
                                                    backgroundColor: "#7b1fa2",
                                                    color: "white",
                                                    fontWeight: "bold",
                                                    borderRadius: 1,
                                                    cursor: "pointer",
                                                    fontSize: "0.875rem"
                                                }}
                                                onClick={() => setProfileDialog({ open: true, userId: member.user_id })}
                                            >
                                                👤 Profil
                                            </Box>
                                        </Box>
                                    </Box>
                                ))}
                            </Box>
                        ))
                    )}
                </Box>
            )}

            <Dialog
                open={applyDialogOpen}
                onClose={() => setApplyDialogOpen(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>
                    {pendingApplyType === "team" ? "Team Application Questions" : "Individual Application Questions"}
                </DialogTitle>
                <DialogContent>
                    <Typography gutterBottom color="text.secondary" mb={2}>
                        Please answer the following questions to complete your {pendingApplyType === "team" ? "team" : "individual"} application.
                    </Typography>
                    {(pendingApplyType === "team"
                        ? (post.team_application_questions || [])
                        : (post.application_questions || [])
                    ).map((q, idx) => (
                        <Box key={idx} mb={2}>
                            <Typography variant="subtitle2" gutterBottom>{q.text}</Typography>
                            <TextField
                                fullWidth
                                multiline
                                minRows={1}
                                maxRows={2}
                                variant="outlined"
                                value={applyAnswers[q.text] || ""}
                                onChange={(e) => setApplyAnswers({
                                    ...applyAnswers,
                                    [q.text]: e.target.value
                                })}
                                sx={{
                                    "& .MuiOutlinedInput-root": {
                                        padding: "12px",
                                    }
                                }}
                            />
                        </Box>
                    ))}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setApplyDialogOpen(false)}>Cancel</Button>
                    <Button
                        onClick={handleDialogSubmit}
                        variant="contained"
                        disabled={Object.values(applyAnswers).some(a => !a.trim())}
                        sx={{
                            backgroundColor: "white",
                            color: "black",
                            fontWeight: "bold",
                            "&:hover": {
                                backgroundColor: "#e0e0e0"
                            },
                            "&.Mui-disabled": {
                                backgroundColor: "white",
                                color: "#666666", // Dark gray for disabled text
                                opacity: 0.7
                            }
                        }}
                    >
                        Submit Application
                    </Button>

                </DialogActions>
            </Dialog>

            {/* View Answers Dialog (For Initiator) */}
            <Dialog
                open={viewAnswersDialog.open}
                onClose={() => setViewAnswersDialog({ ...viewAnswersDialog, open: false })}
                fullWidth
                maxWidth="sm"
                PaperProps={{
                    sx: {
                        background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                        color: '#fff',
                        border: '1px solid rgba(255, 255, 255, 0.1)'
                    }
                }}
            >
                <DialogTitle sx={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)' }}>
                    Answers from {viewAnswersDialog.applicantName}
                </DialogTitle>
                <DialogContent dividers sx={{ borderColor: "rgba(255, 255, 255, 0.1)" }}>
                    {viewAnswersDialog.answers && viewAnswersDialog.answers.length > 0 ? (
                        viewAnswersDialog.answers.map((item, index) => (
                            <Box key={index} mb={2}>
                                <Typography variant="subtitle2" color="#90caf9" fontWeight="bold" sx={{ mb: 0.5 }}>
                                    {item.question}
                                </Typography>
                                <Paper
                                    variant="outlined"
                                    sx={{
                                        p: 2,
                                        bgcolor: "rgba(255, 255, 255, 0.05)",
                                        borderColor: "rgba(255, 255, 255, 0.1)",
                                        color: "#e0e0e0"
                                    }}
                                >
                                    <Typography variant="body1">
                                        {item.answer || "No answer provided."}
                                    </Typography>
                                </Paper>
                            </Box>
                        ))
                    ) : (
                        <Typography color="text.secondary">No answers found.</Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setViewAnswersDialog({ ...viewAnswersDialog, open: false })} sx={{ color: "#fff" }}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>

            {/* User Profile Dialog */}
            <UserProfileDialog
                open={profileDialog.open}
                onClose={() => setProfileDialog({ open: false, userId: null })}
                userId={profileDialog.userId}
            />
        </Box >
    );
};

export default Postari;
