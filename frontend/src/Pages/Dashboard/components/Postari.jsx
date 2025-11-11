import React, {useEffect, useState} from "react";
import {
    Box,
    Typography,
    Paper,
    IconButton,
    Button,
    Divider,
} from "@mui/material";
import { ThumbUpAlt, Favorite } from "@mui/icons-material";
import axios from "axios";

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
    }, []);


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

    const handleApply = async (ideaId, type) => {
        try {
            await axios.post(`/api/applications/posts/apply/${ideaId}/`, {}, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
                },
            });
            alert("Aplicarea a fost trimisă cu succes!");
            // Refresh application status
            await checkApplicationStatus();
        } catch (err) {
            console.error("Eroare la aplicare:", err);
            alert("A apărut o eroare la aplicare. Verifică dacă ai deja aplicat sau dacă ești autentificat.");
        }
    };

    const handleTeamApply = async (ideaId) => {
        try {
            await axios.post(`/api/applications/posts/apply-team/${ideaId}/`, {}, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            alert(`Echipa ta "${userTeamStatus.team_name}" a aplicat cu succes la acest proiect!`);
            // Refresh application status
            await checkApplicationStatus();
        } catch (err) {
            console.error("Eroare la aplicarea ca echipă:", err);
            const errorMsg = err.response?.data?.error || "A apărut o eroare la aplicarea ca echipă.";
            alert(errorMsg);
        }
    };

    return (
        <Box
            sx={{
                maxWidth: 700, width: "100%", mx: "auto", ...glassStyle
            }}
        >


        {activeTab === "information" && (
                <>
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
                    <Box display="flex" alignItems="center" justifyContent="space-around" gap={2} mb={3}>
                        <Typography>{post.start}</Typography>
                        <Box sx={{ flexGrow: 1, height: 2, bgcolor: "#90caf9", mx: 2 }} />
                        <Typography>{post.end}</Typography>
                    </Box>

                    <Box display="flex" justifyContent="space-around" gap={4} mt={1}>
                        <IconButton color="primary"><ThumbUpAlt /></IconButton>
                        <IconButton color="primary"><span style={{ fontSize: 24 }}>💬</span></IconButton>
                        <IconButton color="primary"><Favorite /></IconButton>
                    </Box>
                </>
            )}

            {activeTab === "about" && (
                <Box sx={{ mt: 4 }}>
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
                </Box>
            )}

            {activeTab === "members" && (
                <Box sx={{ mt: 1 }}>
                    <Typography variant="h4" mb={1}>Apply for this project</Typography>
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
                            disabled={isFull || applicationStatus.has_individual_application || applicationStatus.has_team_application || applicationStatus.loading}
                            onClick={() => handleApply(post.id, "individual")}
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
                            disabled={isFull || !userTeamStatus.has_team || loadingTeamStatus || applicationStatus.has_team_application || applicationStatus.has_individual_application || applicationStatus.loading}
                            onClick={() => handleTeamApply(post.id)}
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
                                    : userTeamStatus.has_team 
                                        ? `APPLY AS TEAM: ${userTeamStatus.team_name}` 
                                        : "APPLY AS A TEAM (no team)"}
                        </Button>
                    </Box>

                    {applicationStatus.has_individual_application && (
                        <Typography mt={2} color="info.main" textAlign="center" fontWeight="bold">
                            ✓ Ai aplicat deja individual la acest proiect!
                        </Typography>
                    )}

                    {applicationStatus.has_team_application && (
                        <Typography mt={2} color="info.main" textAlign="center" fontWeight="bold">
                            ✓ Echipa ta a aplicat deja la acest proiect!
                        </Typography>
                    )}

                    {!userTeamStatus.has_team && !loadingTeamStatus && !applicationStatus.has_any_application && (
                        <Typography mt={2} color="warning.main" textAlign="center">
                            💡 Nu ești parte dintr-o echipă. Creează sau alătură-te unei echipe pentru a aplica ca echipă!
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
                                justifyContent: "space-between",
                                alignItems: "center",
                                mb: 3,
                                p: 2,
                                border: "1px solid #444",
                                borderRadius: 2,
                                background: "rgba(255,255,255,0.05)"
                            }}>
                                <Box textAlign="left">
                                    <Typography variant="h6" fontWeight="bold">{participant.numePrenume}</Typography>
                                    <Typography variant="body2" color="gray">@{username}</Typography>
                                    <Typography variant="body2" color="gray">{participant.email}</Typography>
                                    <Typography variant="caption" color="lightgray">Status: {participant.status}</Typography>
                                </Box>

                                <Box display="flex" gap={2}>
                                    <Box
                                        sx={{
                                            width: 100,
                                            height: 40,
                                            backgroundColor: participant.status === "accepted" ? "gray" : "green",
                                            color: "white",
                                            fontWeight: "bold",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            borderRadius: 2,
                                            cursor: participant.status === "accepted" ? "not-allowed" : "pointer",
                                            opacity: participant.status === "accepted" ? 0.5 : 1,
                                            pointerEvents: participant.status === "accepted" ? "none" : "auto",
                                        }}
                                        onClick={() => handleDecision(participant.user_id, "accept")}
                                    >
                                        Accept
                                    </Box>
                                    <Box
                                        sx={{
                                            width: 100,
                                            height: 40,
                                            backgroundColor: participant.status === "rejected" ? "gray" : "#7C0018",
                                            color: "white",
                                            fontWeight: "bold",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            borderRadius: 2,
                                            cursor: participant.status === "rejected" ? "not-allowed" : "pointer",
                                            opacity: participant.status === "rejected" ? 0.5 : 1,
                                            pointerEvents: participant.status === "rejected" ? "none" : "auto",
                                        }}
                                        onClick={() => handleDecision(participant.user_id, "reject")}
                                    >
                                        Reject
                                    </Box>
                                    <Box
                                        sx={{
                                            width: 110,
                                            height: 40,
                                            backgroundColor: participant.cv ? "#1976d2" : "gray",
                                            color: "white",
                                            fontWeight: "bold",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            borderRadius: 2,
                                            cursor: participant.cv ? "pointer" : "not-allowed",
                                            opacity: participant.cv ? 1 : 0.5,
                                            pointerEvents: participant.cv ? "auto" : "none",
                                        }}
                                        onClick={() => {
                                            if (participant.cv) {
                                                const base = import.meta.env.VITE_BACKEND_URL || "";
                                                window.open(`${base}${participant.cv}`, "_blank");
                                            }
                                        }}
                                    >
                                        📄 View CV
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
                                    </Box>
                                ))}
                            </Box>
                        ))
                    )}
                </Box>
            )}
        </Box>
    );
};

export default Postari;
