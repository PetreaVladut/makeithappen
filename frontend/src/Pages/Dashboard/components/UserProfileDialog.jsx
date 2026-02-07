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
import MenuBookIcon from "@mui/icons-material/MenuBook";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import StarIcon from "@mui/icons-material/Star";
import axios from "axios";
import { API_BASE } from "../../Auth/Utilities/contants.js";
import { getFirstPartOfFirstName, getShortDisplayName } from "../../../utils/nameUtils.js";

const glassStyle = {
    background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
    borderRadius: '16px',
    color: '#fff',
};

const UserProfileDialog = ({ open, onClose, userId, showAcademicData = true }) => {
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
            const res = await axios.get(`${API_BASE}/auth/user-profile/${userId}/`, {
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

                        {/* Education - University/Faculty hidden for classic projects (GDPR); Position shown for all */}
                        <Typography variant="h6" mb={2} color="#90caf9">
                            <SchoolIcon sx={{ mr: 0.5, color: '#2196f3' }} />
                            Education
                        </Typography>
                        <Stack spacing={1.5} mb={3}>
                            <Box display="flex" alignItems="center" gap={1}>
                                <BusinessIcon sx={{ color: '#90caf9' }} />
                                <Typography>
                                    <strong>University:</strong> {profile.university || "Not specified"}
                                </Typography>
                            </Box>
                            {/* Faculty - only for UVT Projects (GDPR: academic data) */}
                            {showAcademicData && !(profile.study_type || profile.study_program || profile.specialization || profile.study_year) && (
                                <Box display="flex" alignItems="center" gap={1}>
                                    <SchoolIcon sx={{ color: '#90caf9' }} />
                                    <Typography>
                                        <strong>Faculty:</strong> {profile.faculty || "Not specified"}
                                    </Typography>
                                </Box>
                            )}
                            <Box display="flex" alignItems="center" gap={1}>
                                <WorkIcon sx={{ color: '#90caf9' }} />
                                <Typography>
                                    <strong>Position:</strong> {profile.position || "Not specified"}
                                </Typography>
                            </Box>
                        </Stack>

                        {/* Academic Info (e-UVT students) - hidden for classic projects (GDPR) */}
                        {showAcademicData && (profile.faculty || profile.study_type || profile.study_program || profile.specialization || profile.study_year) && (
                            <Box
                                sx={{
                                    mb: 3,
                                    p: 2,
                                    borderRadius: 3,
                                    background: 'linear-gradient(135deg, rgba(25, 118, 210, 0.2) 0%, rgba(156, 39, 176, 0.15) 100%)',
                                    border: '1px solid rgba(25, 118, 210, 0.3)',
                                }}
                            >
                                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                                    <Box
                                        sx={{
                                            width: 28,
                                            height: 28,
                                            borderRadius: '50%',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            background: 'linear-gradient(135deg, #1976d2 0%, #9c27b0 100%)',
                                        }}
                                    >
                                        <SchoolIcon sx={{ fontSize: '1rem', color: '#fff' }} />
                                    </Box>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#fff' }}>
                                        Academic Info
                                    </Typography>
                                    <Box
                                        sx={{
                                            px: 0.8,
                                            py: 0.2,
                                            borderRadius: 1,
                                            bgcolor: 'rgba(0, 200, 83, 0.2)',
                                            border: '1px solid rgba(0, 200, 83, 0.4)',
                                        }}
                                    >
                                        <Typography variant="caption" sx={{ color: '#00c853', fontWeight: 600, fontSize: '0.6rem' }}>
                                            e-UVT
                                        </Typography>
                                    </Box>
                                </Stack>
                                
                                <Stack spacing={1.5}>
                                    {profile.study_year && (
                                        <Stack direction="row" alignItems="center" spacing={1.5}>
                                            <Box
                                                sx={{
                                                    minWidth: 40,
                                                    height: 40,
                                                    borderRadius: 2,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
                                                    boxShadow: '0 4px 12px rgba(25, 118, 210, 0.4)',
                                                }}
                                            >
                                                <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '1rem' }}>
                                                    {profile.study_year}
                                                </Typography>
                                            </Box>
                                            <Box>
                                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.65rem' }}>
                                                    YEAR
                                                </Typography>
                                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#fff', lineHeight: 1.2, fontSize: '0.85rem' }}>
                                                    {profile.study_type || 'University Studies'}
                                                </Typography>
                                            </Box>
                                        </Stack>
                                    )}
                                    
                                    {profile.faculty && (
                                        <Box sx={{ 
                                            p: 1.2, 
                                            borderRadius: 2, 
                                            bgcolor: 'rgba(255,255,255,0.05)',
                                            border: '1px solid rgba(255,255,255,0.1)',
                                        }}>
                                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                                Faculty
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 600, color: '#fff', fontSize: '0.85rem' }}>
                                                {profile.faculty}
                                            </Typography>
                                        </Box>
                                    )}
                                    
                                    {profile.study_program && (
                                        <Box sx={{ 
                                            p: 1.2, 
                                            borderRadius: 2, 
                                            bgcolor: 'rgba(255,255,255,0.05)',
                                            border: '1px solid rgba(255,255,255,0.1)',
                                        }}>
                                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                                Program
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 600, color: '#fff', fontSize: '0.85rem' }}>
                                                {profile.study_program}
                                            </Typography>
                                        </Box>
                                    )}
                                    
                                    {profile.specialization && (
                                        <Box sx={{ 
                                            p: 1.2, 
                                            borderRadius: 2, 
                                            bgcolor: 'rgba(255,255,255,0.05)',
                                            border: '1px solid rgba(255,255,255,0.1)',
                                        }}>
                                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                                Specialization
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 600, color: '#fff', fontSize: '0.85rem' }}>
                                                {profile.specialization}
                                            </Typography>
                                        </Box>
                                    )}
                                </Stack>
                            </Box>
                        )}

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
