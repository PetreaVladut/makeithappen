import React, { useState, useEffect, useRef } from "react";
import {
    Box, Typography, Divider, Grid, CircularProgress, Alert, Paper, Stack, Tabs, Tab,
    Fade, IconButton, Snackbar, Tooltip, Dialog, DialogTitle, DialogContent, Link, Button, DialogActions
} from "@mui/material";
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import { useTheme, alpha } from "@mui/material/styles";
import { authFetch } from "../../../Auth/Utilities/authFetch";
import TeamAbout from "./TeamAbout";
import CreateTeam from "./CreateTeam";
import JoinTeam from "./JoinTeam";
import QRCodeStyling from "qr-code-styling";
import { useNavigate, useParams } from "react-router-dom";
import logo from '../../../../Assets/logo.png';

export default function TeamPage({ canCreateTeams = true }) {
    const theme = useTheme();
    const navigate = useNavigate();
    const { code: inviteCodeFromUrl } = useParams();

    const [teamData, setTeamData] = useState(null);
    const [userId, setUserId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [leaving, setLeaving] = useState(false);
    const [error, setError] = useState("");
    const [tabIndex, setTabIndex] = useState(canCreateTeams ? 0 : 1);
    const [copySuccess, setCopySuccess] = useState(false);
    const [addMembersOpen, setAddMembersOpen] = useState(false);
    const [qrFullscreenOpen, setQrFullscreenOpen] = useState(false);
    const qrRef = useRef(null);
    const qrFullscreenRef = useRef(null);
    const qrInstance = useRef(null);
    const qrFullscreenInstance = useRef(null);
    const [alreadyAutoJoined, setAlreadyAutoJoined] = useState(false);
    const [joining, setJoining] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
    const hasFetchedRef = useRef(false);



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
        // Prevent multiple fetches on mount
        if (hasFetchedRef.current) return;
        hasFetchedRef.current = true;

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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!canCreateTeams && tabIndex === 0) {
            setTabIndex(1);
        }
    }, [canCreateTeams, tabIndex]);


    const currentUser = teamData?.members?.find(m => m.user_id === userId);
    const joinUrl = `${window.location.origin}/team/join/${teamData?.code}`;

    const handleCopy = (textToCopy) => {
        navigator.clipboard.writeText(textToCopy);
        setCopySuccess(true);
    };


    const handleOpenAddMembers = () => {
        setAddMembersOpen(true);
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
        if (addMembersOpen && teamData) {
            setTimeout(() => generateQr(), 100);
        }
    }, [addMembersOpen, teamData]);

    useEffect(() => {
        if (qrFullscreenOpen && teamData) {
            setTimeout(() => generateQrFullscreen(), 100);
        }
    }, [qrFullscreenOpen, teamData]);

    const generateQr = () => {
        if (!qrRef.current || !teamData?.code) return;

        const size = 240;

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
                imageSize: 0.35,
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
    };

    const generateQrFullscreen = () => {
        if (!qrFullscreenRef.current || !teamData?.code) return;
        const size = Math.min(window.innerWidth, window.innerHeight) * 0.7;

        const options = {
            width: size,
            height: size,
            type: "svg",
            data: joinUrl,
            image: logo,
            margin: 10,
            qrOptions: { errorCorrectionLevel: "Q" },
            imageOptions: { imageSize: 0.35, margin: 0, hideBackgroundDots: true, crossOrigin: "anonymous" },
            dotsOptions: { color: "#000", type: "rounded" },
            backgroundOptions: { color: "#fff" },
            cornersSquareOptions: { type: "extra-rounded", color: "#000" },
            cornersDotOptions: { type: "dot", color: "#000" },
        };

        if (!qrFullscreenInstance.current) {
            qrFullscreenInstance.current = new QRCodeStyling(options);
        } else {
            qrFullscreenInstance.current.update(options);
        }
        qrFullscreenRef.current.innerHTML = "";
        qrFullscreenInstance.current.append(qrFullscreenRef.current);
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

    if (loading) {
        return (
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minHeight: '60vh',
                    gap: 2,
                }}
            >
                <CircularProgress
                    size={60}
                    thickness={4}
                    sx={{
                        color: theme.palette.primary.main,
                        animationDuration: '800ms',
                    }}
                />
                <Typography
                    variant="h6"
                    color="text.secondary"
                    sx={{ fontWeight: 500 }}
                >
                    Loading team information...
                </Typography>
            </Box>
        );
    }

    const createJoinCardSx = {
        p: 3,
        width: '100%',
        height: 300,
        minHeight: 300,
        maxHeight: 300,
        flexShrink: 0,
        boxSizing: 'border-box',
        borderRadius: '20px',
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        background: theme.palette.mode === 'dark'
            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.8) 100%)'
            : 'linear-gradient(135deg, rgba(255, 255, 255, 1) 0%, rgba(248, 250, 252, 1) 100%)',
        backdropFilter: 'blur(12px)',
        border: `1px solid ${alpha(theme.palette.divider, 0.15)}`,
        boxShadow: theme.palette.mode === 'dark'
            ? '0 4px 20px rgba(0,0,0,0.4)'
            : '0 10px 30px rgba(0,0,0,0.08)',
    };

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

                {teamData ? (
                    <Fade in timeout={500}>
                        <Box sx={{ mb: 6 }}>
                            <TeamAbout
                                teamData={teamData}
                                setTeamData={setTeamData}
                                userId={userId}
                                onLeave={() => setLeaveDialogOpen(true)}
                                leaving={leaving}
                                onCopyCode={handleCopy}
                                onAddMembers={handleOpenAddMembers}
                            />
                        </Box>
                    </Fade>
                ) : (
                    <>
                        <Tabs
                            value={tabIndex}
                            onChange={(_, val) => setTabIndex(val)}
                            sx={{ mb: 2 }}
                            indicatorColor="primary"
                            textColor="primary"
                            centered
                        >
                            <Tab icon={<GroupAddIcon />} iconPosition="start" label="Create Team" disabled={!canCreateTeams} />
                            <Tab icon={<MeetingRoomIcon />} iconPosition="start" label="Join Team" />
                        </Tabs>

                        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                            <Paper elevation={0} sx={{ ...createJoinCardSx, maxWidth: 600, width: '100%' }}>
                                    {tabIndex === 0 ? (
                                        <>
                                            <Stack direction="row" alignItems="center" spacing={1} mb={0.5}>
                                                <GroupAddIcon color="primary" />
                                                <Typography variant="subtitle1" fontWeight={600}>Create Team</Typography>
                                            </Stack>
                                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                                Create a new team, then share the invitation code or link with members so they can join.
                                            </Typography>
                                            {!canCreateTeams && (
                                                <Alert severity="info" sx={{ mb: 2 }}>
                                                    You do not have permission to create teams.
                                                </Alert>
                                            )}
                                            <CreateTeam
                                                onCreated={() => {
                                                    fetchData();
                                                    setSuccessMessage("Team created successfully!");
                                                }}
                                                disabled={!!teamData || !canCreateTeams}
                                                disabledMessage={canCreateTeams ? undefined : "You do not have permission to create teams."}
                                            />
                                        </>
                                    ) : (
                                        <>
                                            <Stack direction="row" alignItems="center" spacing={1} mb={0.5}>
                                                <MeetingRoomIcon color="primary" />
                                                <Typography variant="subtitle1" fontWeight={600}>Join Team</Typography>
                                            </Stack>
                                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                                Enter the 6-character code you received from your team to join.
                                            </Typography>
                                            <JoinTeam onJoined={fetchData} disabled={!!teamData} inviteCodeFromUrl={inviteCodeFromUrl} />
                                        </>
                                    )}
                            </Paper>
                        </Box>
                    </>
                )}

                {/* Delete / Leave team confirmation */}
                <Dialog
                    open={leaveDialogOpen}
                    onClose={() => !leaving && setLeaveDialogOpen(false)}
                    maxWidth="xs"
                    fullWidth
                    PaperProps={{
                        sx: {
                            borderRadius: '20px',
                            overflow: 'hidden',
                            background: theme.palette.mode === 'dark'
                                ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.98) 0%, rgba(30, 41, 59, 0.95) 100%)'
                                : 'linear-gradient(135deg, rgba(255, 255, 255, 1) 0%, rgba(248, 250, 252, 1) 100%)',
                            border: `1px solid ${alpha(theme.palette.divider, 0.15)}`,
                            boxShadow: theme.palette.mode === 'dark' ? '0 4px 20px rgba(0,0,0,0.4)' : '0 10px 30px rgba(0,0,0,0.08)',
                        },
                    }}
                >
                    <DialogTitle sx={{ fontWeight: 600 }}>
                        {currentUser?.is_founder ? 'Delete team?' : 'Leave team?'}
                    </DialogTitle>
                    <DialogContent>
                        <Typography color="text.secondary">
                            {currentUser?.is_founder
                                ? 'Are you sure you want to delete this team? All members will lose access. This cannot be undone.'
                                : 'Are you sure you want to leave this team? You will need a new invitation to rejoin.'}
                        </Typography>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, py: 2 }}>
                        <Button onClick={() => setLeaveDialogOpen(false)} disabled={leaving}>
                            Cancel
                        </Button>
                        <Button
                            variant="contained"
                            color={currentUser?.is_founder ? 'error' : 'primary'}
                            onClick={async () => {
                                setLeaveDialogOpen(false);
                                await handleLeaveTeam();
                            }}
                            disabled={leaving}
                        >
                            {leaving ? 'Processing...' : currentUser?.is_founder ? 'Delete team' : 'Leave team'}
                        </Button>
                    </DialogActions>
                </Dialog>

                <Snackbar
                    open={copySuccess}
                    autoHideDuration={3000}
                    onClose={() => setCopySuccess(false)}
                    message="Copied to clipboard!"
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                />

                <Dialog
                    open={addMembersOpen}
                    onClose={() => setAddMembersOpen(false)}
                    maxWidth="sm"
                    fullWidth
                    PaperProps={{
                        sx: {
                            borderRadius: '20px',
                            overflow: 'hidden',
                            background: theme.palette.mode === 'dark'
                                ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.98) 0%, rgba(30, 41, 59, 0.95) 100%)'
                                : 'linear-gradient(135deg, rgba(255, 255, 255, 1) 0%, rgba(248, 250, 252, 1) 100%)',
                            border: `1px solid ${alpha(theme.palette.divider, 0.15)}`,
                            boxShadow: theme.palette.mode === 'dark'
                                ? '0 4px 20px rgba(0,0,0,0.4)'
                                : '0 10px 30px rgba(0,0,0,0.08)',
                        },
                    }}
                >
                    <DialogTitle sx={{ fontWeight: 600 }}>Add members</DialogTitle>
                    <DialogContent dividers sx={{ borderColor: alpha(theme.palette.divider, 0.15) }}>
                        <Stack spacing={3}>
                            <Typography variant="body2" color="text.secondary">
                                Share the link or QR code with people you want to add. They can join your team from the <strong>Join Team</strong> tab or by opening the link below.
                            </Typography>

                            <Box>
                                <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }} gutterBottom display="block">
                                    Invitation link
                                </Typography>
                                <Box
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 1,
                                        px: 2,
                                        py: 1.5,
                                        borderRadius: '12px',
                                        background: theme.palette.mode === 'dark'
                                            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.6) 0%, rgba(30, 41, 59, 0.5) 100%)'
                                            : 'linear-gradient(135deg, rgba(248, 250, 252, 1) 0%, rgba(241, 245, 249, 1) 100%)',
                                        border: `1px solid ${alpha(theme.palette.divider, 0.15)}`,
                                    }}
                                >
                                    <Typography variant="body2" sx={{ userSelect: 'text', flex: 1, wordBreak: 'break-all' }}>
                                        {joinUrl}
                                    </Typography>
                                    <Tooltip title="Copy link">
                                        <IconButton onClick={() => handleCopy(joinUrl)} size="small" color="primary">
                                            <ContentCopyIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </Box>
                            </Box>

                            <Box>
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                        QR code
                                    </Typography>
                                    <Button
                                        variant="outlined"
                                        startIcon={<FullscreenIcon />}
                                        onClick={() => setQrFullscreenOpen(true)}
                                        size="small"
                                    >
                                        Show QR fullscreen for easier scanning
                                    </Button>
                                </Box>
                                <Box
                                    ref={qrRef}
                                    sx={{
                                        width: 240,
                                        height: 240,
                                        mx: 'auto',
                                        borderRadius: '12px',
                                        background: theme.palette.mode === 'dark'
                                            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.6) 0%, rgba(30, 41, 59, 0.5) 100%)'
                                            : 'linear-gradient(135deg, rgba(255, 255, 255, 1) 0%, rgba(248, 250, 252, 1) 100%)',
                                        border: `1px solid ${alpha(theme.palette.divider, 0.15)}`,
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                    }}
                                />
                            </Box>
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, py: 2 }}>
                        <Button variant="contained" onClick={() => setAddMembersOpen(false)}>Close</Button>
                    </DialogActions>
                </Dialog>

                <Dialog
                    open={qrFullscreenOpen}
                    onClose={() => setQrFullscreenOpen(false)}
                    fullScreen
                    PaperProps={{
                        sx: {
                            background: theme.palette.mode === 'dark'
                                ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)'
                                : 'linear-gradient(180deg, #f8f9fa 0%, #e9ecef 100%)',
                        },
                    }}
                >
                    <DialogTitle sx={{ fontWeight: 600, textAlign: 'center' }}>Scan to join team</DialogTitle>
                    <DialogContent
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            alignItems: 'center',
                        }}
                    >
                        <Box
                            ref={qrFullscreenRef}
                            sx={{
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                            }}
                        />
                    </DialogContent>
                    <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
                        <Button variant="contained" onClick={() => setQrFullscreenOpen(false)}>Close</Button>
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