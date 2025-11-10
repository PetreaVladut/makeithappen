import React, { useState, useEffect, useRef } from "react";
import {
    Box, Typography, Divider, Grid, CircularProgress, Alert, Collapse, Paper, Stack, Tabs, Tab,
    Fade, IconButton, Snackbar, Tooltip, Dialog, DialogTitle, DialogContent, Link, Button, DialogActions
} from "@mui/material";
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import QrCodeIcon from '@mui/icons-material/QrCode';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import { useTheme } from "@mui/material/styles";
import { authFetch } from "../../../Auth/Utilities/authFetch";
import TeamAbout from "./TeamAbout";
import CreateTeam from "./CreateTeam";
import JoinTeam from "./JoinTeam";
import QRCodeStyling from "qr-code-styling";
import { useNavigate, useParams } from "react-router-dom";
import logo from '../../../../Assets/logo.png';

export default function TeamPage() {
    const theme = useTheme();
    const navigate = useNavigate();
    const { code: inviteCodeFromUrl } = useParams();

    const [teamData, setTeamData] = useState(null);
    const [userId, setUserId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [leaving, setLeaving] = useState(false);
    const [error, setError] = useState("");
    const [showTeamInfo, setShowTeamInfo] = useState(false);
    const [tabIndex, setTabIndex] = useState(0);
    const [copySuccess, setCopySuccess] = useState(false);
    const [qrOpen, setQrOpen] = useState(false);
    const [fullscreen, setFullscreen] = useState(false);
    const qrRef = useRef(null);
    const qrInstance = useRef(null);
    const [alreadyAutoJoined, setAlreadyAutoJoined] = useState(false);
    const [joining, setJoining] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");



    const fetchData = async () => {
        setLoading(true);
        try {
            const [meRes, teamRes] = await Promise.all([
                authFetch("/auth/me/", { method: "GET" }),
                authFetch("/posts/team/about/", { method: "GET" }),
            ]);
            const meData = await meRes.json();
            const teamDataRaw = await teamRes.json();
            setUserId(meData.id);
            setTeamData(teamRes.ok ? teamDataRaw : null);
        } catch {
            setError("Could not fetch team.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const fetchAndMaybeJoin = async () => {
            setLoading(true);

            try {
                const meRes = await authFetch("/auth/me/", { method: "GET" });
                const meData = await meRes.json();

                const teamRes = await authFetch("/posts/team/about/", { method: "GET" });
                const teamDataRaw = await teamRes.json();

                // ✅ If user already in a team, skip auto-join logic
                if (teamRes.ok) {
                    setUserId(meData.id);
                    setTeamData(teamDataRaw);
                    setLoading(false);
                    return;
                }

                setUserId(meData.id);
                setTeamData(null);
            } catch {
                setError("Could not fetch team.");
            } finally {
                setLoading(false);
            }
        };

        fetchAndMaybeJoin();
    }, [inviteCodeFromUrl]);


    const currentUser = teamData?.members?.find(m => m.user_id === userId);
    const joinUrl = `${window.location.origin}/team/join/${teamData?.code}`;

    const handleCopy = (textToCopy) => {
        navigator.clipboard.writeText(textToCopy);
        setCopySuccess(true);
    };


    const handleOpenQr = () => {
        setQrOpen(true);
    };

    const [fadeOutTeam, setFadeOutTeam] = useState(false);

    const handleLeaveTeam = async () => {
        if (!currentUser) return;

        setLeaving(true);
        const endpoint = currentUser.is_founder ? "/posts/team/delete/" : "/posts/team/leave/";
        const method = currentUser.is_founder ? "DELETE" : "POST";

        try {
            const res = await authFetch(endpoint, { method });
            if (res.ok) {
                setFadeOutTeam(true); // start fade-out animation
                await new Promise(res => setTimeout(res, 400));
                setTeamData(null);
                await fetchData(); // ✅ re-fetch to reset UI and allow Create/Join
                setFadeOutTeam(false);
            } else {
                alert("Failed to leave or delete team.");
            }
        } catch (e) {
            console.error("Error deleting team:", e);
        } finally {
            setLeaving(false);
        }
    };


    useEffect(() => {
        if (qrOpen && teamData) {
            setTimeout(() => generateQr(), 100);
        }
    }, [qrOpen, fullscreen, teamData]);

    const generateQr = () => {
        if (!qrRef.current || !teamData?.code) return;

        const screenWidth = window.innerWidth;
        const screenHeight = window.innerHeight;
        const size = fullscreen ? Math.floor(Math.min(screenWidth, screenHeight) * 0.7) : 280;

        const options = {
            width: size,
            height: size,
            type: "svg",
            data: joinUrl,
            image: logo,
            margin: 10,
            qrOptions: {
                errorCorrectionLevel: "Q"
            },
            imageOptions: {
                imageSize: fullscreen ? 0.5 : 0.35,
                margin: 0,
                hideBackgroundDots: true,
                crossOrigin: "anonymous"
            },
            dotsOptions: {
                color: "#000",
                type: "rounded"
            },
            backgroundOptions: {
                color: "#fff"
            },
            cornersSquareOptions: {
                type: "extra-rounded",
                color: "#000"
            },
            cornersDotOptions: {
                type: "dot",
                color: "#000"
            }
        };

        if (!qrInstance.current) {
            qrInstance.current = new QRCodeStyling(options);
        } else {
            qrInstance.current.update(options);
        }

        qrRef.current.innerHTML = "";
        qrInstance.current.append(qrRef.current);

        if (joining) return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '70vh' }}>
                <CircularProgress size={48} thickness={5} />
                <Typography sx={{ ml: 2 }}>Joining team...</Typography>
            </Box>
        );

    };

    if (joining) return (
        <Box
            sx={{
                height: '100vh',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                bgcolor: theme.palette.background.default,
                textAlign: 'center',
                px: 3,
            }}
        >
            <CircularProgress
                size={70}
                thickness={4.5}
                sx={{
                    color: theme.palette.primary.main,
                    mb: 3,
                    animationDuration: '800ms',
                }}
            />
            <Typography
                variant="h5"
                fontWeight="bold"
                color="primary"
                sx={{ mb: 1 }}
            >
                Joining your team...
            </Typography>
            <Typography
                variant="body2"
                color="text.secondary"
                maxWidth="sm"
            >
                We're setting things up. Hang tight while we connect you with your new teammates!
            </Typography>
        </Box>
    );

    if (error) return <Alert severity="error" sx={{ my: 3 }}>{error}</Alert>;

    return (
        <Fade in={!fadeOutTeam} timeout={400}>
            <Box sx={{ px: { xs: 2, md: 5 }, py: 4 }}>
                <Stack spacing={1} mb={2}>
                    <Typography variant="h4" fontWeight="bold">Team Management</Typography>
                    <Typography variant="body1" color="text.secondary">
                        View your current team, leave or manage it, or create or join a new team.
                    </Typography>
                </Stack>

                <Divider sx={{ mb: 4 }} />

                {teamData && (
                    <>
                        <Collapse in={showTeamInfo}>
                            <Paper elevation={3} sx={{
                                p: 3, mb: 4, borderRadius: 3,
                                borderLeft: `6px solid ${theme.palette.primary.main}`,
                                backgroundColor: theme.palette.mode === 'dark' ? '#1d2128' : '#ffffff',
                                color: theme.palette.text.primary,
                                transition: 'all 0.3s ease-in-out',
                                boxShadow: theme.palette.mode === 'dark' ? 3 : 2,
                            }}>
                                <Stack direction="row" alignItems="center" justifyContent="space-between">
                                    <Box>
                                        <Typography variant="h6" gutterBottom>About Your Team</Typography>
                                        <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>
                                            Team Name: <strong>{teamData.team}</strong><br />
                                            Team Code: <strong>{teamData.code}</strong><br />
                                            Members: <strong>{teamData.members.length}</strong><br />
                                            Role: <strong>{currentUser?.is_founder ? "Founder" : currentUser?.is_leader ? "Leader" : "Member"}</strong>
                                        </Typography>
                                    </Box>
                                    <Stack direction="row" spacing={1}>
                                        <Tooltip title="Copy team code">
                                            <IconButton onClick={() => handleCopy(teamData.code)} color="primary">
                                                <ContentCopyIcon />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Show QR Code">
                                            <IconButton onClick={handleOpenQr} color="secondary">
                                                <QrCodeIcon />
                                            </IconButton>
                                        </Tooltip>
                                    </Stack>
                                </Stack>
                            </Paper>
                        </Collapse>

                        <Fade in timeout={500}>
                            <Box sx={{ mb: 6 }}>
                                <TeamAbout
                                    teamData={teamData}
                                    setTeamData={setTeamData} // ✅ Add this
                                    userId={userId}
                                    onLeave={handleLeaveTeam}
                                    leaving={leaving}
                                    showInfo={showTeamInfo}
                                    onToggleInfo={() => setShowTeamInfo(prev => !prev)}
                                />

                            </Box>
                        </Fade>
                    </>
                )}

                <Tabs
                    value={tabIndex}
                    onChange={(_, val) => setTabIndex(val)}
                    sx={{ mb: 2 }}
                    indicatorColor="primary"
                    textColor="primary"
                    centered
                >
                    <Tab icon={<GroupAddIcon />} iconPosition="start" label="Create Team" />
                    <Tab icon={<MeetingRoomIcon />} iconPosition="start" label="Join Team" />
                </Tabs>

                <Grid container spacing={4}>
                    <Grid item xs={12}>
                        {tabIndex === 0 ? (
                            <Fade in timeout={400}>
                                <Paper elevation={3} sx={{ p: 3 }}>
                                    <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                                        <GroupAddIcon color="primary" />
                                        <Typography variant="subtitle1" fontWeight={600}>Create Team</Typography>
                                    </Stack>
                                    <CreateTeam
                                        onCreated={() => {
                                            fetchData();
                                            setSuccessMessage("Team created successfully!");
                                        }}
                                        disabled={!!teamData}
                                    />
                                </Paper>
                            </Fade>
                        ) : (
                            <Fade in timeout={400}>
                                <Paper elevation={3} sx={{ p: 3 }}>
                                    <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                                        <MeetingRoomIcon color="primary" />
                                        <Typography variant="subtitle1" fontWeight={600}>Join Team</Typography>
                                    </Stack>
                                    <JoinTeam onJoined={fetchData} disabled={!!teamData} inviteCodeFromUrl={inviteCodeFromUrl}  />
                                </Paper>
                            </Fade>
                        )}
                    </Grid>
                </Grid>

                <Snackbar
                    open={copySuccess}
                    autoHideDuration={3000}
                    onClose={() => setCopySuccess(false)}
                    message="Team invite link copied!"
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                />

                <Dialog open={qrOpen} onClose={() => setQrOpen(false)} fullScreen={fullscreen}>
                    <DialogTitle sx={{ fontWeight: 600, textAlign: 'center' }}>Scan to Join Team</DialogTitle>
                    <DialogContent
                        sx={{
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "center",
                            alignItems: "center",
                            height: fullscreen ? "100vh" : "auto",
                            py: fullscreen ? 0 : 3,
                            px: fullscreen ? 0 : 2,
                            gap: 2,
                            bgcolor: theme.palette.background.default,
                        }}
                    >
                        <Box
                            ref={qrRef}
                            sx={{
                                width: fullscreen ? '90vmin' : '400px',
                                height: fullscreen ? '75vmin' : '320px',
                                maxWidth: '100%',
                                borderRadius: 4,
                                backgroundColor: theme.palette.background.paper,
                                boxShadow: fullscreen ? 8 : 3,
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                transition: 'all 0.3s ease-in-out',
                            }}
                        />

                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                px: 2,
                                py: 1,
                                borderRadius: 2,
                                maxWidth: '90%',
                                width: '100%',
                                bgcolor:
                                    theme.palette.mode === 'dark'
                                        ? 'rgba(255, 255, 255, 0.05)'
                                        : 'rgba(0, 0, 0, 0.05)',
                                border: '1px solid',
                                borderColor: theme.palette.divider,
                            }}
                        >
                            <Typography
                                variant="body2"
                                sx={{
                                    userSelect: 'text',
                                    flexGrow: 1,
                                    color: theme.palette.text.primary,
                                    wordBreak: 'break-all',
                                }}
                            >
                                {joinUrl}
                            </Typography>
                            <Tooltip title="Copy full invite link">
                                <IconButton onClick={() => handleCopy(joinUrl)} size="small" color="primary">
                                    <ContentCopyIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        </Box>
                    </DialogContent>



                    <DialogActions sx={{ justifyContent: "center", pb: 2 }}>
                        <Button variant="outlined" onClick={() => setQrOpen(false)}>Close</Button>
                        <Button
                            variant="contained"
                            startIcon={<FullscreenIcon />}
                            onClick={() => {
                                setFullscreen(prev => !prev);
                                setQrOpen(false);
                                setTimeout(() => setQrOpen(true), 100);
                            }}
                        >
                            {fullscreen ? "Exit Fullscreen" : "Fullscreen"}
                        </Button>
                    </DialogActions>
                </Dialog>
                <Snackbar
                    open={!!successMessage}
                    autoHideDuration={3000}
                    onClose={() => setSuccessMessage("")}
                    message={successMessage}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                />

            </Box>

        </Fade>



    );
}