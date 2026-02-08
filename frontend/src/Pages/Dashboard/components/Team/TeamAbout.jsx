// TeamAbout.jsx (Enhanced with founder-only View All button)
import React, { useState } from "react";
import {
    Box, Typography, Avatar, Card, CardContent, Grid,
    Chip, Button, Stack, Tooltip, Paper, Divider, Dialog,
    DialogTitle, DialogContent, DialogActions, IconButton
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import TransferWithinAStationIcon from '@mui/icons-material/TransferWithinAStation';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import VisibilityIcon from '@mui/icons-material/Visibility';
import GroupIcon from '@mui/icons-material/Group';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { authFetch } from '../../../Auth/Utilities/authFetch';

export default function TeamAbout({
                                      teamData,
                                      setTeamData, // ✅ new
                                      userId,
                                      onLeave,
                                      onCopyCode,
                                      onAddMembers,
                                      leaving,
                                  }) {

    const [selectedMember, setSelectedMember] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [showAllModal, setShowAllModal] = useState(false);
    const [kickingMemberId, setKickingMemberId] = useState(null);
    const [kickConfirmOpen, setKickConfirmOpen] = useState(false);
    const [memberToKick, setMemberToKick] = useState(null);
    const [transferConfirmOpen, setTransferConfirmOpen] = useState(false);
    const [memberToTransfer, setMemberToTransfer] = useState(null);
    const theme = useTheme();

    if (!teamData || !userId) return null;

    const me = teamData.members.find((m) => m.user_id === userId);
    const isFounder = me?.is_founder;
    const isLeader = me?.is_leader;

    const groupMembers = (members) => {
        const founder = members.find((m) => m.is_founder);
        const leaders = members.filter((m) => m.is_leader && !m.is_founder);
        const others = members.filter((m) => !m.is_leader && !m.is_founder);
        return { founder, leaders, others };
    };

    const { founder, leaders, others } = groupMembers(teamData.members);

    const handleKickMember = async (userId) => {
        if (!userId) return;
        setKickingMemberId(userId);
        setKickConfirmOpen(false);
        setMemberToKick(null);
        try {
            const res = await authFetch("/posts/team/kick/", {
                method: "POST",
                body: JSON.stringify({ user_id: userId }),
            });
            if (res.ok) {
                await new Promise(resolve => setTimeout(resolve, 300));
                setTeamData(prev => ({
                    ...prev,
                    members: prev.members.filter(m => m.user_id !== userId)
                }));
            } else {
                const err = await res.json();
                alert(err.error || "Failed to remove member.");
            }
        } catch (e) {
            alert("Unexpected error while removing member.");
        } finally {
            setKickingMemberId(null);
        }
    };



    const handleTransfer = async (targetId) => {
        if (!targetId) return;
        setProcessing(true);
        setTransferConfirmOpen(false);
        setMemberToTransfer(null);
        try {
            const res = await authFetch("/posts/team/transfer-founder/", {
                method: "POST",
                body: JSON.stringify({ user_id: targetId }),
            });
            if (res.ok) window.location.reload();
            else alert("Failed to transfer leadership.");
        } finally {
            setProcessing(false);
        }
    };

    const renderMemberCard = (member) => {
        const isYou = member.user_id === userId;
        const roleChips = [
            member.is_founder && <Chip key="founder" label="Founder" color="success" size="small" />,
            member.is_leader && !member.is_founder && <Chip key="leader" label="Leader" color="warning" size="small" />,
            <Chip key="role" label={member.role} size="small" color="info" sx={{ textTransform: "capitalize" }} />,
            member.cv_link && (
                <Chip
                    key="cv"
                    label="CV"
                    clickable
                    onClick={() => window.open(member.cv_link, '_blank', 'noopener,noreferrer')}
                    size="small"
                    color="secondary"
                />
            )
        ];

        return (
            <Grid
                item
                xs={12}
                sm={6}
                md={4}
                key={member.user_id}
                sx={{
                    transition: 'opacity 0.3s ease-in-out, transform 0.3s ease-in-out',
                    opacity: kickingMemberId === member.user_id ? 0 : 1,
                    transform: kickingMemberId === member.user_id ? 'scale(0.95)' : 'scale(1)',
                    pointerEvents: kickingMemberId === member.user_id ? 'none' : 'auto',
                }}
            >
                <Card
                    elevation={0}
                    sx={(theme) => ({
                        transition: "0.3s",
                        position: 'relative',
                        borderRadius: '20px',
                        overflow: 'hidden',
                        background: theme.palette.mode === 'dark'
                            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.8) 100%)'
                            : 'linear-gradient(135deg, rgba(255, 255, 255, 1) 0%, rgba(248, 250, 252, 1) 100%)',
                        backdropFilter: 'blur(12px)',
                        border: `1px solid ${alpha(theme.palette.divider, 0.15)}`,
                        boxShadow: theme.palette.mode === 'dark'
                            ? '0 4px 20px rgba(0,0,0,0.4)'
                            : '0 10px 30px rgba(0,0,0,0.08)',
                        '&:hover': {
                            boxShadow: theme.palette.mode === 'dark' ? '0 8px 28px rgba(0,0,0,0.5)' : '0 20px 40px rgba(0,0,0,0.12)',
                            borderColor: alpha(theme.palette.primary.main, 0.4),
                        },
                    })}
                >
                    <CardContent>
                        <Stack direction="row" spacing={2} alignItems="center" mb={2}>
                            <Avatar src={member.profile_image || undefined}>
                                {!member.profile_image && member.username?.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box>
                                <Typography fontWeight={isYou ? "bold" : 500}>
                                    {member.numePrenume || member.username}
                                    {isYou && (
                                        <Chip
                                            label="You"
                                            size="small"
                                            color="info"
                                            sx={{ ml: 1 }}
                                        />
                                    )}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {member.email}
                                </Typography>
                            </Box>
                        </Stack>
                        <Stack direction="row" flexWrap="wrap" spacing={1}>
                            {roleChips}
                        </Stack>
                        <Stack direction="row" spacing={1} mt={2}>
                            {member.cv_link && (
                                <Tooltip title="View Details">
                                    <IconButton size="small" onClick={() => setSelectedMember(member)}>
                                        <VisibilityIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            )}
                            {isLeader && !member.is_founder && member.user_id !== userId && (
                                <>
                                    <Tooltip title="Transfer Leadership">
                                        <IconButton size="small" color="primary" onClick={() => { setMemberToTransfer(member); setTransferConfirmOpen(true); }}>
                                            <TransferWithinAStationIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Kick Member">
                                        <IconButton size="small" color="error" onClick={() => { setMemberToKick(member); setKickConfirmOpen(true); }}>
                                            <RemoveCircleOutlineIcon fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </>
                            )}
                        </Stack>
                    </CardContent>
                </Card>
            </Grid>
        );
    };

    return (
        <Box>
            <Paper
                elevation={0}
                sx={(theme) => ({
                    p: 3,
                    mb: 4,
                    borderRadius: '20px',
                    overflow: 'hidden',
                    background: theme.palette.mode === 'dark'
                        ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.8) 100%)'
                        : 'linear-gradient(135deg, rgba(255, 255, 255, 1) 0%, rgba(248, 250, 252, 1) 100%)',
                    backdropFilter: 'blur(12px)',
                    border: `1px solid ${alpha(theme.palette.divider, 0.15)}`,
                    borderLeft: `4px solid ${theme.palette.primary.main}`,
                    boxShadow: theme.palette.mode === 'dark'
                        ? '0 4px 20px rgba(0,0,0,0.4)'
                        : '0 10px 30px rgba(0,0,0,0.08)',
                })}
            >
                <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
                    <Box flex={1} minWidth={0}>
                        <Typography variant="h5" sx={{ fontWeight: 400 }}>
                            <Box component="span" sx={{ fontWeight: 700 }}>Your Team: </Box>
                            {teamData.team}
                        </Typography>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                                Use this code to invite members:
                            </Typography>
                            <Typography
                                component="span"
                                variant="body2"
                                sx={{
                                    fontFamily: 'monospace',
                                    fontWeight: 600,
                                    letterSpacing: 1,
                                    color: 'text.primary',
                                }}
                            >
                                {teamData.code}
                            </Typography>
                            <Tooltip title="Copy code">
                                <IconButton
                                    size="small"
                                    onClick={() => onCopyCode(teamData.code)}
                                    sx={{ p: 0.5 }}
                                >
                                    <ContentCopyIcon sx={{ fontSize: 18 }} />
                                </IconButton>
                            </Tooltip>
                        </Stack>
                    </Box>
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                        <Tooltip title="Invite members via code, link or QR">
                            <Button
                                variant="outlined"
                                startIcon={<PersonAddIcon />}
                                onClick={onAddMembers}
                                color="primary"
                                size="medium"
                            >
                                Add members
                            </Button>
                        </Tooltip>
                        {isFounder && (
                            <Tooltip title="View full team details">
                                <Button variant="outlined" startIcon={<GroupIcon />} onClick={() => setShowAllModal(true)}>
                                    View All
                                </Button>
                            </Tooltip>
                        )}
                        <Button
                            variant="outlined"
                            color="error"
                            onClick={onLeave}
                            disabled={leaving}
                        >
                            {leaving ? "Processing..." : isFounder ? "Delete Team" : "Leave Team"}
                        </Button>
                    </Stack>
                </Box>
            </Paper>

            <Typography variant="h6" gutterBottom>Founder</Typography>

            <Grid container spacing={3} mb={3}>{founder && renderMemberCard(founder)}</Grid>

            {leaders.length > 0 && (
                <>
                    <Typography variant="h6" gutterBottom>Leaders</Typography>
                    <Grid container spacing={3} mb={3}>{leaders.map(renderMemberCard)}</Grid>
                </>
            )}

            {others.length > 0 && (
                <>
                    <Typography variant="h6" gutterBottom>Members</Typography>
                    <Grid container spacing={3}>{others.map(renderMemberCard)}</Grid>
                </>
            )}

            {/* CV/Contact Modal */}
            <Dialog
                open={Boolean(selectedMember?.username)}
                onClose={() => setSelectedMember(null)}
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
                        boxShadow: theme.palette.mode === 'dark' ? '0 4px 20px rgba(0,0,0,0.4)' : '0 10px 30px rgba(0,0,0,0.08)',
                    },
                }}
            >
                <DialogTitle>Member Details</DialogTitle>
                <DialogContent dividers sx={{ borderColor: alpha(theme.palette.divider, 0.15) }}>
                    {selectedMember && (
                        <>
                            <Typography variant="subtitle1" gutterBottom>
                                {selectedMember.numePrenume || selectedMember.username}
                            </Typography>
                            <Typography variant="body2" gutterBottom>Email: {selectedMember.email}</Typography>
                            <Typography variant="body2" gutterBottom>Role: {selectedMember.role}</Typography>
                            {selectedMember.cv_link && (
                                <Typography variant="body2">
                                    CV: <a href={selectedMember.cv_link} target="_blank" rel="noopener noreferrer">Download</a>
                                </Typography>
                            )}
                        </>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setSelectedMember(null)}>Close</Button>
                </DialogActions>
            </Dialog>

            {/* View All Modal for Founder */}
            <Dialog
                open={showAllModal}
                onClose={() => setShowAllModal(false)}
                maxWidth="md"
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
                <DialogTitle>Full Team Details</DialogTitle>
                <DialogContent dividers sx={{ borderColor: alpha(theme.palette.divider, 0.15) }}>
                    {teamData.members.map((m) => (
                        <Box key={m.user_id} mb={2}>
                            <Typography fontWeight="bold">{m.numePrenume || m.username}</Typography>
                            <Typography variant="body2">Email: {m.email}</Typography>
                            <Typography variant="body2">Role: {m.role}</Typography>
                            {m.cv_link && (
                                <Typography variant="body2">CV: <a href={m.cv_link} target="_blank" rel="noopener noreferrer">Download</a></Typography>
                            )}
                            <Divider sx={{ my: 2 }} />
                        </Box>
                    ))}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setShowAllModal(false)}>Close</Button>
                </DialogActions>
            </Dialog>
            {/* Kick member confirmation */}
            <Dialog
                open={kickConfirmOpen}
                onClose={() => { setKickConfirmOpen(false); setMemberToKick(null); }}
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
                <DialogTitle>Remove team member</DialogTitle>
                <DialogContent>
                    <Typography color="text.secondary">
                        Are you sure you want to remove {memberToKick ? (memberToKick.numePrenume || memberToKick.username) : 'this member'} from the team? They will lose access.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => { setKickConfirmOpen(false); setMemberToKick(null); }}>Cancel</Button>
                    <Button color="error" variant="contained" disabled={kickingMemberId !== null} onClick={() => memberToKick && handleKickMember(memberToKick.user_id)}>
                        {kickingMemberId ? 'Removing...' : 'Remove'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Transfer leadership confirmation */}
            <Dialog
                open={transferConfirmOpen}
                onClose={() => { setTransferConfirmOpen(false); setMemberToTransfer(null); }}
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
                <DialogTitle>Transfer leadership</DialogTitle>
                <DialogContent>
                    <Typography color="text.secondary">
                        Are you sure you want to transfer leadership to {memberToTransfer ? (memberToTransfer.numePrenume || memberToTransfer.username) : 'this user'}? They will become the team founder.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => { setTransferConfirmOpen(false); setMemberToTransfer(null); }}>Cancel</Button>
                    <Button color="primary" variant="contained" disabled={processing} onClick={() => memberToTransfer && handleTransfer(memberToTransfer.user_id)}>
                        {processing ? 'Transferring...' : 'Transfer'}
                    </Button>
                </DialogActions>
            </Dialog>

        </Box>
    );
}
