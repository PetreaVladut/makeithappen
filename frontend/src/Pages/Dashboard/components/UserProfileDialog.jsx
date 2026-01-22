import React, { useState, useEffect } from "react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Box,
    Typography,
    Avatar,
    Divider,
    CircularProgress,
    Chip,
    Stack,
    useTheme
} from "@mui/material";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import SchoolIcon from "@mui/icons-material/School";
import BusinessIcon from "@mui/icons-material/Business";
import GroupsIcon from "@mui/icons-material/Groups";
import WorkIcon from "@mui/icons-material/Work";
import DescriptionIcon from "@mui/icons-material/Description";
import PersonIcon from "@mui/icons-material/Person";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import StarIcon from "@mui/icons-material/Star";
import axios from "axios";
import { getFirstPartOfFirstName, getShortDisplayName } from "../../../utils/nameUtils.js";

const glassStyle = {
    background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
    borderRadius: '16px',
    color: '#fff',
};

const UserProfileDialog = ({ open, onClose, userId }) => {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const theme = useTheme();

    useEffect(() => {
        if (open && userId) {
            fetchProfile();
        }
    }, [open, userId]);

    const fetchProfile = async () => {
        setLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem("accessToken");
            const res = await axios.get(`/api/auth/user-profile/${userId}/`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            setProfile(res.data);
        } catch (err) {
            console.error("Error fetching user profile:", err);
            setError("Could not load user profile.");
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setProfile(null);
        setLoading(true);
        setError(null);
        onClose();
    };

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    ...glassStyle,
                    minHeight: 400,
                }
            }}
        >
            <DialogTitle sx={{ color: '#90caf9', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
                <PersonIcon sx={{ color: '#00bcd4' }} />
                User Profile
            </DialogTitle>
            <DialogContent>
                {loading ? (
                    <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
                        <CircularProgress sx={{ color: '#90caf9' }} />
                    </Box>
                ) : error ? (
                    <Typography color="error" textAlign="center">{error}</Typography>
                ) : profile && (
                    <Box>
                        {/* Header */}
                        <Box display="flex" alignItems="center" gap={3} mb={3}>
                            <Avatar
                                sx={{
                                    width: 80,
                                    height: 80,
                                    fontSize: '2rem',
                                    bgcolor: theme.palette.primary.main,
                                }}
                            >
                                {getFirstPartOfFirstName(profile.first_name)?.[0]}{profile.last_name?.[0]}
                            </Avatar>
                            <Box>
                                <Typography variant="h5" fontWeight="bold" color="white">
                                    {getShortDisplayName(profile.first_name, profile.last_name)}
                                </Typography>
                                <Typography variant="body2" color="gray">
                                    @{profile.username}
                                </Typography>
                            </Box>
                        </Box>

                        <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.2)' }} />

                        {/* Contact Info */}
                        <Typography variant="h6" mb={2} color="#90caf9" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <PhoneIcon sx={{ color: '#4caf50' }} />
                            Contact Information
                        </Typography>
                        <Stack spacing={1.5} mb={3}>
                            <Box display="flex" alignItems="center" gap={1}>
                                <EmailIcon sx={{ color: '#90caf9' }} />
                                <Typography>{profile.email || "—"}</Typography>
                            </Box>
                            <Box display="flex" alignItems="center" gap={1}>
                                <PhoneIcon sx={{ color: '#90caf9' }} />
                                <Typography>{profile.phone || "Not specified"}</Typography>
                            </Box>
                        </Stack>

                        {/* Education */}
                        <Typography variant="h6" mb={2} color="#90caf9">
                            <SchoolIcon sx={{ mr: 0.5, color: '#2196f3' }} />
                            Education
                        </Typography>
                        <Stack spacing={1.5} mb={3}>
                            <Box display="flex" alignItems="center" gap={1}>
                                <SchoolIcon sx={{ color: '#90caf9' }} />
                                <Typography>
                                    <strong>Faculty:</strong> {profile.faculty || "Not specified"}
                                </Typography>
                            </Box>
                            <Box display="flex" alignItems="center" gap={1}>
                                <BusinessIcon sx={{ color: '#90caf9' }} />
                                <Typography>
                                    <strong>University:</strong> {profile.university || "Not specified"}
                                </Typography>
                            </Box>
                            <Box display="flex" alignItems="center" gap={1}>
                                <WorkIcon sx={{ color: '#90caf9' }} />
                                <Typography>
                                    <strong>Position:</strong> {profile.position || "Not specified"}
                                </Typography>
                            </Box>
                        </Stack>

                        {/* CV */}
                        {profile.cv_url && (
                            <>
                                <Typography variant="h6" mb={2} color="#90caf9" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <DescriptionIcon sx={{ color: '#ff9800' }} />
                                    CV
                                </Typography>
                                <Button
                                    variant="contained"
                                    startIcon={<DescriptionIcon />}
                                    onClick={() => {
                                        const base = import.meta.env.VITE_BACKEND_URL || "";
                                        window.open(`${base}${profile.cv_url}`, "_blank");
                                    }}
                                    sx={{ mb: 3 }}
                                >
                                    View CV
                                </Button>
                            </>
                        )}

                        {/* Teams */}
                        {profile.teams && profile.teams.length > 0 && (
                            <>
                                <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.2)' }} />
                                <Typography variant="h6" mb={2} color="#90caf9">
                                    <GroupsIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                                    Teams
                                </Typography>
                                <Box display="flex" flexWrap="wrap" gap={1} mb={3}>
                                    {profile.teams.map((team, idx) => (
                                        <Chip
                                            key={idx}
                                            label={
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                    {team.team_name}
                                                    {team.is_leader && <WorkspacePremiumIcon sx={{ fontSize: 16, color: '#ffd700' }} />}
                                                    {team.is_founder && <StarIcon sx={{ fontSize: 16, color: '#ffc107' }} />}
                                                </Box>
                                            }
                                            sx={{
                                                bgcolor: 'rgba(25, 118, 210, 0.3)',
                                                color: '#fff',
                                                border: '1px solid rgba(25, 118, 210, 0.5)'
                                            }}
                                        />
                                    ))}
                                </Box>
                            </>
                        )}

                        {/* Accepted Projects */}
                        {profile.accepted_applications && profile.accepted_applications.length > 0 && (
                            <>
                                <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.2)' }} />
                                <Typography variant="h6" mb={2} color="#90caf9">
                                    <WorkIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                                    Accepted Projects
                                </Typography>
                                <Stack spacing={1}>
                                    {profile.accepted_applications.map((app, idx) => (
                                        <Box
                                            key={idx}
                                            sx={{
                                                p: 1.5,
                                                borderRadius: 1,
                                                bgcolor: 'rgba(129, 199, 132, 0.15)',
                                                border: '1px solid rgba(129, 199, 132, 0.3)'
                                            }}
                                        >
                                            <Typography variant="body1" fontWeight="bold">
                                                {app.project_name}
                                            </Typography>
                                            <Typography variant="caption" color="gray">
                                                {app.type === 'team' ? `With team: ${app.team_name}` : 'Individual'}
                                            </Typography>
                                        </Box>
                                    ))}
                                </Stack>
                            </>
                        )}
                    </Box>
                )}
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
                <Button onClick={handleClose} variant="outlined" sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>
                    Close
                </Button>
            </DialogActions>
        </Dialog >
    );
};

export default UserProfileDialog;
