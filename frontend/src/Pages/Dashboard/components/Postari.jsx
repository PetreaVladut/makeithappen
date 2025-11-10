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
    const [loadingParticipants, setLoadingParticipants] = useState(false);
    const post = posts[0];
    const totalApplicants = individuals + teams;
    const isFull = totalApplicants >= post.size;

    const token = localStorage.getItem("accessToken");

    useEffect(() => {
        if (activeTab === "participants") {
            fetchParticipants();
        }
    }, [activeTab]);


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

            // await fetchParticipants(); de vazut aici ce si cum
        } catch (err) {
            console.error("Error during decision:", err);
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
            // setIndividuals((prev) => prev + 1);
        } catch (err) {
            console.error("Eroare la aplicare:", err);
            alert("A apărut o eroare la aplicare. Verifică dacă ai deja aplicat sau dacă ești autentificat.");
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
                            disabled={isFull}
                            onClick={() => handleApply(post.id, "individual")}
                            sx={{
                                whiteSpace: "normal",
                                textAlign: "center",
                                px: 2,
                                py: 1,
                                minWidth: 120,
                            }}
                        >
                            APPLY INDIVIDUALLY
                        </Button>
                        <Button
                            fullWidth
                            variant="contained"
                            color="info"
                            // disabled={isFull}
                            disabled={true}
                            sx={{
                                whiteSpace: "normal",
                                textAlign: "center",
                                px: 2,
                                py: 1,
                                minWidth: 120,
                                color: '#fff'
                            }}
                        >
                            APPLY AS A TEAM (soon!)
                        </Button>
                    </Box>

                    <Typography mt={3}>
                        Already accepted members: {totalApplicants} out of {post.size}
                    </Typography>

                    <Box mt={2} sx={{ backgroundColor: "rgba(255,255,255,0.15)", height: 10, borderRadius: 5 }}>
                        <Box
                            sx={{
                                backgroundColor: isFull ? "#e57373" : "#81c784",
                                width: `${(totalApplicants / post.size) * 100}%`,
                                height: "100%",
                                borderRadius: 5,
                                transition: "width 0.5s ease",
                            }}
                        />
                    </Box>

                    {isFull && (
                        <Typography mt={2} color="error">
                            Team is full. Applications are closed.
                        </Typography>
                    )}
                </Box>
            )}

            {activeTab === "participants" && (
                <Box sx={{ mt: 4 }}>
                    <Typography variant="h4" mb={2}>Applicants</Typography>
                    {loadingParticipants ? (
                        <Typography>Loading...</Typography>
                    ) : participants.length === 0 ? (
                        <Typography>No applicants yet.</Typography>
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
                                            pointerEvents: participant.cv ? "auto" : "none", // face să nu fie clickabil dacă nu există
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
                </Box>
            )}
        </Box>
    );
};

export default Postari;
