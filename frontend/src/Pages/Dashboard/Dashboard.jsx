import * as React from "react";
import { alpha } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import AddIcon from "@mui/icons-material/Add";
import { Dialog, DialogContent, Chip, Card, CardActionArea, CardContent, CircularProgress, ToggleButton, ToggleButtonGroup, Accordion, AccordionSummary, AccordionDetails, FormControl, InputLabel, Select, MenuItem, OutlinedInput, FormControlLabel, Switch } from "@mui/material";
import {
    CalendarToday,
    Business,
    ArrowBack,
    RocketLaunch,
    Groups,
    TaskAlt,
    ErrorOutline,
    InfoOutlined,
    LocalFlorist,
    Factory,
    Palette,
    DirectionsCar,
    Public,
    HelpOutline,
    ArrowForwardIos,
    ExpandMore as ExpandMoreIcon,
    Category as CategoryIcon
} from "@mui/icons-material";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { useTheme, useMediaQuery } from "@mui/material";
import { motion } from "framer-motion";
import AppNavbar from "./components/AppNavbar.jsx";
import Header from "./components/Header.jsx";
import SideMenu from "./components/SideMenu.jsx";
import AppTheme from "../../Customization/shared-theme/AppTheme.jsx";
import Postari from "./components/Postari.jsx";
import TopBarButtons from "./components/postcard/postcardMUI/TopBarButtons.jsx";
import PostCardMUI from "./components/postcard/postcardMUI/PostCardMUI.jsx";
import PendingProjectsPopup from "./components/PendingProjectsPopup.jsx";
import MyProfile from "./components/MyProfile.jsx";
import { SearchProvider, useSearch } from "./components/Search.jsx";
import { NotificationProvider } from "./components/NotificationContext.jsx";
import CreateTeam from "./components/Team/CreateTeam.jsx";
import JoinTeam from "./components/Team/JoinTeam.jsx";
import TeamPage from "./components/Team/TeamPage.jsx";
import TeamAbout from "./components/Team/TeamAbout.jsx";
import RegistrationsView from "./components/RegistrationsView.jsx";
import ActionCenterSidePanel from "./components/ActionCenterSidePanel.jsx";
import RoleSelectionDialog from "./components/RoleSelectionDialog.jsx";
import { API_BASE } from "../Auth/Utilities/contants.js";

import {
    chartsCustomizations,
    dataGridCustomizations,
    datePickersCustomizations,
    treeViewCustomizations,
} from "./theme/customizations/index.jsx";

const xThemeComponents = {
    ...chartsCustomizations,
    ...dataGridCustomizations,
    ...datePickersCustomizations,
    ...treeViewCustomizations,
};

import SideMenuMobile from "./components/SideMenuMobile.jsx";
import { CreateDialogProvider, useCreateDialog } from "./CreateDialogContext.jsx";
import CallCreateDialog from "./components/CallCreateDialog.jsx";
import {
    APPLY_TO_PROJECTS_PERMISSION,
    CREATE_TEAMS_PERMISSION,
    VIEW_DASHBOARD_HOME_STUDENT_PERMISSION,
    VIEW_TEAM_WORKSPACE_PERMISSION,
} from "./components/menuConfig.jsx";
import { UVT_FACULTY_STUDY_YEARS, getFacultyLabel } from "./components/postcard/postcardMUI/utils/uvtFacultiesData.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import { authFetch } from "../Auth/Utilities/authFetch.jsx";
import { getFacultyLogoUrl, getCategoryLogoFilename } from "../../utils/getFacultyLogoUrl.js";

// helper pentru preview
const stripHtml = (html) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    const text = tmp.textContent || tmp.innerText || "";
    return text.length > 80 ? text.substring(0, 80) + "..." : text;
};

const getParentCallDetails = (post) => {
    if (!post) return null;
    if (post.uvt_category_details && typeof post.uvt_category_details === 'object') return post.uvt_category_details;
    if (post.uvt_category && typeof post.uvt_category === 'object') return post.uvt_category;
    return null;
};

const hasParentCall = (post) => {
    if (!post) return false;
    if (post.item_type === 'call') return true;
    if (getParentCallDetails(post)) return true;
    return typeof post.uvt_category === 'number' && post.uvt_category > 0;
};

const normalizeFilterValue = (value) => (value || '').toString().trim().toLowerCase().replace(/\s+/g, ' ');

const getAcademicContexts = (user) => {
    if (!user) return [];
    const contexts = [];
    const mainFaculty = (user.faculty || '').trim();
    if (mainFaculty) {
        contexts.push({
            faculty: mainFaculty,
            study_type: (user.study_type || '').trim(),
            specialization: (user.specialization || '').trim(),
            study_year: user.study_year != null && user.study_year !== undefined ? String(user.study_year).trim() : '',
        });
    }
    const others = Array.isArray(user.other_contexts) ? user.other_contexts : [];
    for (const raw of others) {
        if (typeof raw !== 'string' || !raw.trim()) continue;
        const parts = raw.split('|');
        const faculty = parts[0]?.trim();
        if (!faculty) continue;
        contexts.push({
            faculty,
            study_type: (parts[1] || '').trim(),
            specialization: (parts[3] || '').trim(),
            study_year: (parts[5] || '').trim(),
        });
    }
    return contexts;
};

const hasCompleteAcademicContext = (user) => !!(
    (user?.faculty && String(user.faculty).trim())
    && (user?.study_type && String(user.study_type).trim())
    && (user?.study_program && String(user.study_program).trim())
    && (user?.specialization && String(user.specialization).trim())
    && (user?.study_year != null && user?.study_year !== undefined && String(user.study_year).trim() !== '')
);

const buildCallRestriction = (post) => {
    const parentCall = getParentCallDetails(post);
    if (!parentCall) return null;
    const restrictionFaculty = (parentCall.restriction_faculty || '').trim();
    const restrictionStudyType = (parentCall.restriction_study_type || '').trim();
    const restrictionSpecializations = Array.isArray(parentCall.restriction_specializations) ? parentCall.restriction_specializations : [];
    const restrictionStudyYears = Array.isArray(parentCall.restriction_study_years) ? parentCall.restriction_study_years : [];
    const hasRestrictions = Boolean(
        (restrictionFaculty && restrictionFaculty.toUpperCase() !== 'ALL_UVT')
        || restrictionStudyType
        || restrictionSpecializations.length
        || restrictionStudyYears.length
    );
    if (!hasRestrictions) return null;
    return {
        faculty: restrictionFaculty && restrictionFaculty.toUpperCase() !== 'ALL_UVT' ? restrictionFaculty : '',
        study_type: restrictionStudyType,
        specializations: restrictionSpecializations,
        years: restrictionStudyYears,
    };
};

const getPostRestrictions = (post) => {
    const rawRestrictions = Array.isArray(post?.uvt_restrictions)
        ? post.uvt_restrictions
        : (post?.uvt_restrictions && typeof post.uvt_restrictions === 'object' ? [post.uvt_restrictions] : []);

    return rawRestrictions
        .filter((restriction) => restriction && typeof restriction === 'object')
        .map((restriction) => ({
            faculty: (restriction.faculty || '').trim(),
            study_type: (restriction.study_type || '').trim(),
            specializations: Array.isArray(restriction.specializations) ? restriction.specializations : [],
            years: Array.isArray(restriction.years)
                ? restriction.years
                : (Array.isArray(restriction.study_years) ? restriction.study_years : []),
        }))
        .filter((restriction) => Boolean(
            restriction.faculty
            || restriction.study_type
            || restriction.specializations.length
            || restriction.years.length
        ));
};

const getPostFacultyDomains = (post) => {
    const faculties = [];
    const callFaculty = (buildCallRestriction(post)?.faculty || '').trim();
    if (callFaculty) {
        faculties.push(callFaculty);
    }

    getPostRestrictions(post).forEach((restriction) => {
        const faculty = (restriction.faculty || '').trim();
        if (faculty && faculty.toUpperCase() !== 'ALL_UVT') {
            faculties.push(faculty);
        }
    });

    return [...new Set(faculties)];
};

const restrictionMatchesContext = (restriction, context) => {
    if (!restriction || !context) return false;
    const faculty = normalizeFilterValue(restriction.faculty);
    const studyType = normalizeFilterValue(restriction.study_type);
    const specializationSet = (restriction.specializations || []).map(normalizeFilterValue).filter(Boolean);
    const yearsSet = (restriction.years || []).map((value) => String(value).trim()).filter(Boolean);

    if (faculty && normalizeFilterValue(context.faculty) !== faculty) return false;
    if (studyType && normalizeFilterValue(context.study_type) !== studyType) return false;
    if (specializationSet.length && !specializationSet.includes(normalizeFilterValue(context.specialization))) return false;
    if (yearsSet.length && !yearsSet.includes(String(context.study_year || '').trim())) return false;
    return true;
};

const postHasStudentProfileRestrictions = (post) => Boolean(buildCallRestriction(post) || getPostRestrictions(post).length);

const postMatchesStudentProfile = (post, user) => {
    if (!postHasStudentProfileRestrictions(post)) return true;
    const contexts = getAcademicContexts(user);
    if (!contexts.length) return false;

    const callRestriction = buildCallRestriction(post);
    if (callRestriction && !contexts.some((context) => restrictionMatchesContext(callRestriction, context))) {
        return false;
    }

    const postRestrictions = getPostRestrictions(post);
    if (!postRestrictions.length) {
        return true;
    }

    return postRestrictions.some((restriction) => contexts.some((context) => restrictionMatchesContext(restriction, context)));
};

const getApplicationDeadline = (post) => {
    const milestones = Array.isArray(post?.milestones) ? post.milestones : [];
    const explicitDeadline = milestones.find((milestone) => milestone && typeof milestone === 'object' && milestone.is_deadline);
    return explicitDeadline?.date || post?.end || null;
};

const isChallengeOpenForApplication = (post) => {
    if (!post || post.item_type === 'call') return false;
    const now = new Date();
    const deadline = getApplicationDeadline(post);
    if (deadline) {
        const deadlineDate = new Date(deadline);
        deadlineDate.setHours(0, 0, 0, 0);
        const today = new Date(now);
        today.setHours(0, 0, 0, 0);
        if (today > deadlineDate) {
            return false;
        }
    }
    if (post?.end) {
        const endOfDay = new Date(post.end);
        endOfDay.setHours(23, 59, 59, 999);
        if (now > endOfDay) {
            return false;
        }
    }
    return true;
};

const canUserApplyToChallenge = (post, user, canApplyToProjects) => {
    if (!post || post.item_type === 'call' || !canApplyToProjects) return false;
    if (!isChallengeOpenForApplication(post)) return false;
    if (user?.role === 'initiator' && (post.username === user.username || post.actual_poster_username === user.username)) {
        return false;
    }
    if (hasParentCall(post) && user?.role === 'initiator' && !hasCompleteAcademicContext(user)) {
        return false;
    }
    return postMatchesStudentProfile(post, user);
};

const getCategoryIcon = (category) => {
    const iconStyle = { fontSize: 24 };
    const icons = {
        "Agriculture and Food Industry": <LocalFlorist sx={{ ...iconStyle, color: '#4caf50' }} />,
        "Energy Efficiency and Sustainable Construction": <Factory sx={{ ...iconStyle, color: '#ff9800' }} />,
        "Cultural and Creative Industries": <Palette sx={{ ...iconStyle, color: '#9c27b0' }} />,
        "Manufacturing and Processing Industry": <Factory sx={{ ...iconStyle, color: '#2196f3' }} />,
        "IT&C and Automotive": <DirectionsCar sx={{ ...iconStyle, color: '#f44336' }} />,
        "Tourism, Health and Quality of Life": <Public sx={{ ...iconStyle, color: '#00bcd4' }} />,
    };
    return icons[category] || <RocketLaunch sx={{ ...iconStyle, color: '#2196f3' }} />;
};

const UvtCategoryIcon = ({ logoPath }) => {
    const [imgFailed, setImgFailed] = useState(false);
    React.useEffect(() => {
        setImgFailed(false);
    }, [logoPath]);
    if (!logoPath || imgFailed) return <RocketLaunch sx={{ fontSize: 48, color: "#33A749" }} />;
    return (
        <Box sx={{ width: 48, height: 48, flexShrink: 0 }}>
            <Box
                component="img"
                src={logoPath}
                alt=""
                onError={() => setImgFailed(true)}
                sx={{
                    maxWidth: 48,
                    maxHeight: 48,
                    objectFit: "contain",
                    filter: logoPath.includes('/media/') ? 'none' : "brightness(0) invert(1)",
                }}
            />
        </Box>
    );
};

const PostPreviewCard = React.memo(({ title, onSelect, post, statusBadge, startDate, endDate, applicationStatus, partnerInstitution, createdAt, hideActiveStatus = false, showUvtLabel = false, showNeededParticipants = true, compactCard = false }) => {
    const today = new Date();
    const parentCall = getParentCallDetails(post);
    const categoryLabel = post?.domain || 'N/A';
    today.setHours(0, 0, 0, 0);
    const milestonesList = Array.isArray(post?.milestones) ? post.milestones : [];
    const deadlineMilestone = milestonesList.find(m => m && typeof m === "object" && m.is_deadline);
    const registrationDeadline = deadlineMilestone?.date ?? endDate;
    const deadlineD = registrationDeadline ? new Date(registrationDeadline) : null;
    if (deadlineD) deadlineD.setHours(0, 0, 0, 0);
    const isRegistrationClosed = deadlineD ? today > deadlineD : false;
    const end = endDate ? new Date(endDate) : null;
    if (end) end.setHours(0, 0, 0, 0);
    const isActive = end ? today <= end : true;
    const isRevisionBadge = (statusBadge || '').toLowerCase().includes('revision');

    const getStatusStyle = () => {
        if (!applicationStatus) return {
            bgcolor: 'transparent',
            color: 'transparent',
            border: 'none',
            display: 'none'
        };
        switch ((applicationStatus || '').toLowerCase()) {
            case 'accepted': return {
                bgcolor: '#2e7d32',
                color: '#ffffff',
                border: 'none',
                display: 'flex'
            };
            case 'confirmed': return {
                bgcolor: '#1b5e20',
                color: '#ffffff',
                border: 'none',
                display: 'flex'
            };
            case 'pending': return {
                bgcolor: '#455a64',
                color: '#ffffff',
                border: 'none',
                display: 'flex'
            };
            case 'rejected': return {
                bgcolor: '#800020',
                color: '#ffffff',
                border: 'none',
                display: 'flex'
            };
            case 'withdrawn': return {
                bgcolor: '#616161',
                color: '#ffffff',
                border: 'none',
                display: 'flex'
            };
            default: return {
                bgcolor: alpha('#9e9e9e', 0.8),
                color: '#ffffff',
                border: 'none',
                display: 'flex'
            };
        }
    };

    const statusStyle = getStatusStyle();

    const formatDate = (dateStr) => {
        if (!dateStr) return 'N/A';
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString('ro-RO');
        } catch (e) {
            return dateStr;
        }
    };

    return (
        <Card
            component={motion.div}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
            sx={(theme) => ({
                width: compactCard ? 260 : (showUvtLabel ? 310 : 280),
                maxWidth: '100%',
                height: compactCard ? 240 : (showUvtLabel ? 310 : 295),
                minHeight: compactCard ? 220 : (showUvtLabel ? 310 : 275),
                [theme.breakpoints.down('sm')]: { width: '100%', minWidth: 0, height: 'auto', minHeight: compactCard ? 210 : 250 },
                display: "flex",
                flexDirection: "column",
                borderRadius: '20px',
                position: "relative",
                overflow: 'hidden',
                background: theme.palette.mode === 'dark'
                    ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.8) 100%)'
                    : 'linear-gradient(135deg, rgba(255, 255, 255, 1) 0%, rgba(248, 250, 252, 1) 100%)',
                backdropFilter: 'blur(12px)',
                border: `1px solid ${alpha(theme.palette.divider, 0.65)}`,
                borderWidth: theme.palette.mode === 'dark' ? '1px' : '1.5px',
                boxShadow: theme.palette.mode === 'dark'
                    ? '0 4px 20px rgba(0,0,0,0.4)'
                    : '0 10px 30px rgba(0,0,0,0.08)',
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                "&:hover": {
                    boxShadow: '0 20px 40px rgba(0,0,0,0.12)',
                    borderColor: alpha('#4caf50', 0.85),
                    backgroundColor: alpha('#4caf50', 0.04), // Pale green hover
                },
            })}
        >
            <CardActionArea
                onClick={post && onSelect ? () => onSelect(post) : undefined}
                sx={{
                    height: "100%",
                    p: { xs: 2, sm: 2.5, md: 3 },
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: { xs: 1, sm: 1.5 },
                    position: 'relative',
                    "& .MuiCardActionArea-focusHighlight": {
                        display: "none",
                    },
                    "&:focus-visible": {
                        outline: "none",
                    }
                }}
            >
                {/* Pe home/categorie (compactCard=false): chip-uri în colț dreapta-sus, titlu mare – ca în poza 1. Pe applied/accepted/rejected: chip-uri pe un rând deasupra titlului. */}
                {compactCard ? (
                    <>
                        <Box sx={{
                            width: '100%',
                            display: 'flex',
                            flexDirection: 'row',
                            flexWrap: 'nowrap',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 0.5,
                            flexShrink: 0,
                            minHeight: 28
                        }}>
                            {!hideActiveStatus && (
                                <Box sx={{
                                    display: 'flex', alignItems: 'center', gap: 0.5,
                                    bgcolor: 'rgba(15, 23, 42, 0.8)', borderRadius: '20px', px: 1, py: 0.35,
                                    border: '1px solid rgba(255,255,255,0.15)', backdropFilter: 'blur(4px)', boxShadow: '0 2px 8px rgba(0,0,0,0.2)', flexShrink: 0
                                }}>
                                    <Box sx={{ width: 5, height: 5, borderRadius: '50%', bgcolor: isRegistrationClosed ? '#f44336' : isActive ? '#4caf50' : '#f44336' }} />
                                    <Typography sx={{ color: '#fff', fontSize: '0.5rem', fontWeight: 850, textTransform: 'uppercase', letterSpacing: 0.3 }}>
                                        {isRegistrationClosed ? 'Reg. Closed' : isActive ? 'Active' : 'Inactive'}
                                    </Typography>
                                </Box>
                            )}
                            {statusBadge && (
                                <Box sx={{
                                    display: 'flex', alignItems: 'center', gap: 0.5, borderRadius: '20px', px: 1, py: 0.35,
                                    background: isRevisionBadge ? 'linear-gradient(135deg, rgba(245, 124, 0, 0.95), rgba(211, 47, 47, 0.9))' : 'rgba(15, 23, 42, 0.7)',
                                    border: isRevisionBadge ? '1px solid rgba(255, 183, 77, 0.9)' : '1px solid rgba(255,255,255,0.1)',
                                    backdropFilter: 'blur(4px)',
                                    boxShadow: isRevisionBadge ? '0 0 0 1px rgba(255,255,255,0.06), 0 6px 18px rgba(245,124,0,0.28)' : 'none',
                                    flexShrink: 1, minWidth: 0, maxWidth: '45%'
                                }}>
                                    {isRevisionBadge && <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#fff3e0', boxShadow: '0 0 8px rgba(255,243,224,0.9)' }} />}
                                    <Typography sx={{ color: '#fff', fontSize: '0.5rem', fontWeight: 800, textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{isRevisionBadge ? 'Revision' : statusBadge}</Typography>
                                </Box>
                            )}
                            {showUvtLabel && hasParentCall(post) && (
                                <Box sx={{
                                    display: 'flex', alignItems: 'center', borderRadius: '20px', px: 1, py: 0.35,
                                    bgcolor: 'rgba(51, 167, 73, 0.35)', border: '1px solid rgba(51, 167, 73, 0.5)', backdropFilter: 'blur(4px)', flexShrink: 0
                                }}>
                                    <Typography sx={{ color: '#fff', fontSize: '0.5rem', fontWeight: 800, textTransform: 'uppercase' }}>CALL</Typography>
                                </Box>
                            )}
                        </Box>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: { xs: '1rem', sm: '1.15rem' }, lineHeight: 1.35, mt: 0.5, mb: { xs: 0.5, sm: 1 }, width: '100%', minHeight: '2.6em', flexShrink: 0 }}>
                            {title}
                        </Typography>
                    </>
                ) : (
                    <>
                        <Box sx={{
                            width: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: { xs: 'center', sm: 'flex-end' },
                            justifyContent: 'flex-start',
                            gap: 0.5,
                            flexShrink: 0,
                            minHeight: statusBadge && !hideActiveStatus ? 64 : 32
                        }}>
                            {!hideActiveStatus && (
                                <Box sx={{
                                    display: 'flex', alignItems: 'center', gap: 0.8,
                                    bgcolor: 'rgba(15, 23, 42, 0.8)', borderRadius: '20px', px: 1.5, py: 0.5,
                                    border: '1px solid rgba(255,255,255,0.15)', backdropFilter: 'blur(4px)', boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                                }}>
                                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: isRegistrationClosed ? '#f44336' : isActive ? '#4caf50' : '#f44336' }} />
                                    <Typography sx={{ color: '#fff', fontSize: '0.6rem', fontWeight: 850, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                        {isRegistrationClosed ? 'Registration Closed' : isActive ? 'Active' : 'Inactive'}
                                    </Typography>
                                </Box>
                            )}
                            {statusBadge && (
                                <Box sx={{
                                    display: 'flex', alignItems: 'center', gap: 0.8,
                                    background: isRevisionBadge ? 'linear-gradient(135deg, rgba(245, 124, 0, 0.95), rgba(211, 47, 47, 0.9))' : 'rgba(15, 23, 42, 0.7)', borderRadius: '20px', px: 1.2, py: 0.4,
                                    border: isRevisionBadge ? '1px solid rgba(255, 183, 77, 0.9)' : '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(4px)',
                                    boxShadow: isRevisionBadge ? '0 0 0 1px rgba(255,255,255,0.06), 0 6px 18px rgba(245,124,0,0.24)' : 'none'
                                }}>
                                    {isRevisionBadge && <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#fff3e0', boxShadow: '0 0 8px rgba(255,243,224,0.9)' }} />}
                                    <Typography sx={{ color: '#fff', fontSize: '0.55rem', fontWeight: 800, textTransform: 'uppercase' }}>{isRevisionBadge ? 'Under revision' : statusBadge}</Typography>
                                </Box>
                            )}
                            {showUvtLabel && hasParentCall(post) && (
                                <Box sx={{
                                    display: 'flex', alignItems: 'center', gap: 0.8,
                                    bgcolor: 'rgba(51, 167, 73, 0.35)', borderRadius: '20px', px: 1.2, py: 0.4,
                                    border: '1px solid rgba(51, 167, 73, 0.5)', backdropFilter: 'blur(4px)'
                                }}>
                                    <Typography sx={{ color: '#fff', fontSize: '0.55rem', fontWeight: 800, textTransform: 'uppercase' }}>CALL</Typography>
                                </Box>
                            )}
                        </Box>
                        <Typography variant="h5" sx={{
                            fontWeight: 800,
                            color: 'text.primary',
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            fontSize: { xs: '1.1rem', sm: '1.25rem' },
                            lineHeight: 1.35,
                            mt: 0.5,
                            mb: { xs: 0.5, sm: 1 },
                            width: '100%',
                            minHeight: '2.8em',
                            flexShrink: 0
                        }}>
                            {title}
                        </Typography>
                    </>
                )}

                <Stack spacing={{ xs: 0.5, sm: 0.8 }} sx={{ width: '100%', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0, maxWidth: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', color: 'primary.main', flexShrink: 0 }}>
                            {getCategoryIcon(categoryLabel)}
                        </Box>
                        <Typography
                            variant="caption"
                            sx={{
                                color: 'text.secondary',
                                fontWeight: 600,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                maxWidth: '220px'
                            }}
                        >
                            {categoryLabel}
                        </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CalendarToday sx={{ fontSize: 13, color: 'primary.main' }} />
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            Posted at: {formatDate(createdAt)}
                        </Typography>
                    </Box>

                    {partnerInstitution && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.25, maxWidth: '100%' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, minWidth: 0, maxWidth: '100%' }}>
                                <Business sx={{ fontSize: 13, color: 'primary.main' }} />
                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: 'text.primary',
                                        fontWeight: 700,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        maxWidth: '220px'
                                    }}
                                >
                                    {partnerInstitution}
                                </Typography>
                            </Box>
                        </Box>
                    )}

                    {hasParentCall(post) && parentCall?.name && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0, maxWidth: '100%' }}>
                            <CategoryIcon sx={{ fontSize: 12, color: 'text.secondary', flexShrink: 0 }} />
                            <Typography
                                variant="caption"
                                sx={{
                                    color: 'text.secondary',
                                    fontSize: '0.7rem',
                                    fontWeight: 600,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    maxWidth: '220px'
                                }}
                            >
                                {parentCall.name}
                            </Typography>
                        </Box>
                    )}

                    {showNeededParticipants && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Groups sx={{ fontSize: 13, color: 'primary.main' }} />
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                Needed participants: {post?.nr_max_de_utilizatori ?? post?.size ?? '—'}
                            </Typography>
                        </Box>
                    )}
                </Stack>

                <Box sx={{ mt: 'auto', width: '100%', display: statusStyle.display, flexDirection: 'column', alignItems: 'center', gap: 0, mb: 0 }}>
                    <Typography
                        variant="caption"
                        sx={{
                            fontSize: '0.55rem', // Smaller label
                            fontWeight: 600,
                            color: 'text.secondary',
                            opacity: 0.85,
                            letterSpacing: 0.3,
                            mb: 0.2 // Minimal margin
                        }}
                    >
                        Your status for this project:
                    </Typography>
                    <Box sx={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        py: 0.3, // VERY Compact padding
                        borderRadius: '30px',
                        bgcolor: statusStyle.bgcolor,
                        border: statusStyle.border
                    }}>
                        <Typography variant="caption" sx={{ fontWeight: 900, color: statusStyle.color, textTransform: 'uppercase', fontSize: '0.65rem', letterSpacing: 1 }}>
                            {applicationStatus}
                        </Typography>
                    </Box>
                    {(applicationStatus === 'accepted' && post?.remaining_seconds != null && post.remaining_seconds > 0) && (
                        <Typography variant="body2" sx={{ mt: 0.75, color: 'warning.main', fontWeight: 600, fontSize: '0.8rem' }}>
                            Time left to confirm: {(() => {
                                const sec = post.remaining_seconds;
                                const h = Math.floor(sec / 3600);
                                const m = Math.floor((sec % 3600) / 60);
                                return h > 0 ? `${h}h ${m}m` : `${m}m`;
                            })()}
                        </Typography>
                    )}
                </Box>
            </CardActionArea>
        </Card>
    );
});

PostPreviewCard.displayName = 'PostPreviewCard';

function DashboardContent(props) {
    const {
        createMode,
        createKey,
        createTarget,
        createPayload,
        openDialog,
        closeDialog,
    } = useCreateDialog();
    const [adminSelectedPost, setAdminSelectedPost] = React.useState(null);
    const [selectedPost, setSelectedPost] = React.useState(null);
    const [activeTab, setActiveTab] = React.useState("about");
    const location = useLocation();
    const { searchTerm, searchType, statusFilter, setStatusFilter } = useSearch();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
    const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
    const toggleMobileDrawer = (open) => () => setMobileDrawerOpen(open);
    const [reportDialogOpen, setReportDialogOpen] = React.useState(false);
    const [posts, setPosts] = React.useState({
        home: [],
        applied: [],
        accepted: [],
        rejected: [],
        myIdeas: [],
        myCalls: [],
        uvtCollective: [],
    });
    const [uvtCategories, setUvtCategories] = React.useState([]);
    const [uvtCategoriesLoading, setUvtCategoriesLoading] = React.useState(false);
    const uvtCategoriesFetchedRef = React.useRef(false);
    const mainScrollRef = React.useRef(null);
    const { categorySlug } = useParams();
    const navigate = useNavigate();
    const [challengeCategoryFilter, setChallengeCategoryFilter] = useState('all');
    const [challengeFacultyDomainFilter, setChallengeFacultyDomainFilter] = useState('all');
    const [challengeTopicFilter, setChallengeTopicFilter] = useState('');
    const [openApplicableOnly, setOpenApplicableOnly] = useState(false);
    const [filtersExpanded, setFiltersExpanded] = useState(false);
    const isActionCenterPath = location.pathname === "/action-center" || location.pathname === "/registrations";

    useEffect(() => {
        if (selectedPost) {
            setActiveTab("about");
        }
    }, [selectedPost]);

    // Reset scroll to top when changing page (especially on mobile)
    useEffect(() => {
        window.scrollTo(0, 0);
        mainScrollRef.current?.scrollTo?.({ top: 0, left: 0 });
    }, [location.pathname]);

    // Close post dialog when navigating away from dashboard
    useEffect(() => {
        if (location.pathname !== "/dashboard" && location.pathname !== "/my-ideas" && location.pathname !== "/my-calls") {
            setSelectedPost(null);
        }
    }, [location.pathname]);

    const [userData, setUserData] = useState(null);
    const [showRoleSelection, setShowRoleSelection] = useState(false);

    useEffect(() => {
        authFetch("/auth/me/", { method: "GET" })
            .then((res) => res.json())
            .then((data) => {
                setUserData(data);
                if (data.needs_role_selection) {
                    setShowRoleSelection(true);
                } else {
                    setShowRoleSelection(false);
                }
            })
            .catch((err) => console.error("User fetch error:", err));
    }, []);

    const handleRoleSelected = (updatedUserData) => {
        setUserData(updatedUserData);
        setShowRoleSelection(false);
        window.dispatchEvent(new CustomEvent('userRoleUpdated', { detail: updatedUserData }));
    };

    const role = userData?.role || "";
    const permissions = userData?.permissions || [];
    const canCreateProject = permissions.includes("create_posts");
    const canCreateCall = permissions.includes("create_calls");
    const canViewCallInterface = permissions.includes("view_admin_calls");
    const canManageAnyRegistrations = permissions.includes("manage_any_registrations");
    const canViewAnyRegistrations = permissions.includes("view_any_registrations");
    const canViewDashboardHomeStudent = permissions.includes(VIEW_DASHBOARD_HOME_STUDENT_PERMISSION);
    const canApplyToProjects = permissions.includes(APPLY_TO_PROJECTS_PERMISSION);
    const canUseApplicationPanels = canApplyToProjects && !["call_owner", "initiator", "admin", "sub_admin"].includes(role);
    const canCreateTeams = permissions.includes(CREATE_TEAMS_PERMISSION);
    const canViewTeamWorkspace = permissions.includes(VIEW_TEAM_WORKSPACE_PERMISSION) && role !== "call_owner" && role !== "initiator";

    useEffect(() => {
        if (!userData) {
            return;
        }

        if (location.pathname === "/dashboard" && !canViewDashboardHomeStudent) {
            navigate("/profile", { replace: true });
            return;
        }

        if (["/applied-projects", "/accepted-projects", "/rejected-projects"].includes(location.pathname) && !canUseApplicationPanels) {
            navigate(canViewDashboardHomeStudent ? "/dashboard" : "/profile", { replace: true });
            return;
        }

        if (location.pathname.startsWith("/team") && !canViewTeamWorkspace) {
            navigate(canViewDashboardHomeStudent ? "/dashboard" : "/profile", { replace: true });
        }
    }, [
        canUseApplicationPanels,
        canViewDashboardHomeStudent,
        canViewTeamWorkspace,
        location.pathname,
        navigate,
        userData,
    ]);

    const mapCallToPreview = useCallback((call) => ({
        id: `call-${call.id}`,
        call_id: call.id,
        item_type: 'call',
        title: call.name,
        description: call.description || '',
        partner_institution: 'Call',
        created_at: call.fixed_end_date || null,
        start: call.fixed_end_date || null,
        end: call.fixed_end_date || null,
        size: call.max_applications_per_applicant ?? null,
        enable_disable: true,
        isPending: false,
        uvt_category_details: call,
    }), []);

    const fetchAll = async () => {
        try {
            const ownedCallsPromise = canCreateCall
                ? authFetch('/posts/uvt-categories/admin/', { method: 'GET' })
                    .then((res) => (res.ok ? res.json() : []))
                    .catch(() => [])
                : Promise.resolve([]);
            const [postsRes, indsRes, myPostsRes, appsRes, ownedCallsData] = await Promise.all([
                fetch(`${API_BASE}/posts/public/`, {
                    headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` },
                }),
                fetch(`${API_BASE}/posts/industries/`),
                fetch(`${API_BASE}/posts/my-posts/`, {
                    headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` },
                }),
                fetch(`${API_BASE}/applications/posts/my-applications/`, {
                    headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` },
                }),
                ownedCallsPromise,
            ]);
            const [postsData, indsData, myPostsData, appsData] = await Promise.all([
                postsRes.json(),
                indsRes.json(),
                myPostsRes.json(),
                appsRes.json(),
            ]);

            const indMap = {};
            indsData.forEach((i) => (indMap[i.id] = i.label));
            const postMap = {};
            postsData.forEach((p) => {
                postMap[p.id] = {
                    id: p.id,
                    title: p.nume,
                    description: p.descriere,
                    domain: indMap[p.industrie] || "Necunoscut",
                    individuals: p.nr_de_utilizatori,
                    teams: 0,
                    size: p.nr_max_de_utilizatori,
                    post_type: p.post_type || 'idea',
                    start: p.data_inceput,
                    end: p.data_final,
                    username: p.username,
                    numePrenume: p.numePrenume,
                    documents: p.documents,
                    application_questions: p.application_questions || [],
                    team_application_questions: p.team_application_questions || [],
                    milestones: p.milestones || [],
                    contact_persons: p.contact_persons || [],
                    leadership_acknowledged: Boolean(p.leadership_acknowledged),
                    initiator_resources: p.initiator_resources || [],
                    university_resources: p.university_resources || [],
                    partner_institution: p.partner_institution || null,
                    initiator_institution: p.initiator_institution || null,
                    created_at: p.created_at || null,
                    actual_poster_username: p.actual_poster_username,
                    posted_by_delegate: p.posted_by_delegate,
                    posted_on_behalf_of_name: p.posted_on_behalf_of_name,
                    actual_poster_name: p.actual_poster_name,
                };
            });

            const myPostsParsed = myPostsData.map((p) => ({
                id: p.id,
                title: p.nume,
                description: p.descriere,
                domain: indMap[p.industrie] || "Necunoscut",
                individuals: p.nr_de_utilizatori,
                teams: 0,
                size: p.nr_max_de_utilizatori,
                post_type: p.post_type || 'idea',
                start: p.data_inceput,
                end: p.data_final,
                username: p.username,
                numePrenume: p.numePrenume,
                enable_disable: p.enable_disable,
                isPending: p.isPending,
                uvt_restrictions: p.uvt_restrictions || [],
                uvt_category: p.uvt_category ?? null,
                uvt_category_details: p.uvt_category_details ?? null,
                documents: p.documents,
                application_questions: p.application_questions || [],
                team_application_questions: p.team_application_questions || [],
                milestones: p.milestones || [],
                contact_persons: p.contact_persons || [],
                leadership_acknowledged: Boolean(p.leadership_acknowledged),
                initiator_resources: p.initiator_resources || [],
                university_resources: p.university_resources || [],
                partner_institution: p.partner_institution || null,
                initiator_institution: p.initiator_institution || null,
                created_at: p.created_at || null,
                actual_poster_username: p.actual_poster_username,
                posted_by_delegate: p.posted_by_delegate,
                posted_on_behalf_of_name: p.posted_on_behalf_of_name,
                actual_poster_name: p.actual_poster_name,
                 revision_requested: Boolean(p.revision_requested),
                 revision_note: p.revision_note || null,
                 revision_metadata: p.revision_metadata || null,
                }));

            const myIdeasParsed = myPostsParsed.filter((p) => p.post_type !== 'call');
            const myCallsParsed = (Array.isArray(ownedCallsData) ? ownedCallsData : []).map(mapCallToPreview);

            // Fetch all UVT collective posts the user has access to (one request; backend filters by academic eligibility). Search is client-side for instant filtering.
            let uvtCollectivePosts = [];
            const uvtMapById = {};
            const uvtUrl = `${API_BASE}/posts/uvt-collective/`;
            try {
                const uvtRes = await fetch(uvtUrl, {
                    headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` },
                });
                if (uvtRes.ok) {
                    const uvtData = await uvtRes.json();
                    uvtCollectivePosts = uvtData.map((p) => {
                        const entry = {
                            id: p.id,
                            title: p.nume,
                            description: p.descriere,
                            domain: indMap[p.industrie] || "Unknown",
                            individuals: p.nr_de_utilizatori,
                            teams: 0,
                            size: p.nr_max_de_utilizatori,
                            post_type: p.post_type || 'idea',
                            start: p.data_inceput,
                            end: p.data_final,
                            username: p.username,
                            numePrenume: p.numePrenume,
                            documents: p.documents,
                            application_questions: p.application_questions || [],
                            team_application_questions: p.team_application_questions || [],
                            milestones: p.milestones || [],
                            contact_persons: p.contact_persons || [],
                            leadership_acknowledged: Boolean(p.leadership_acknowledged),
                            initiator_resources: p.initiator_resources || [],
                            university_resources: p.university_resources || [],
                            partner_institution: p.partner_institution || null,
                            initiator_institution: p.initiator_institution || null,
                            created_at: p.created_at || null,
                            uvt_restrictions: p.uvt_restrictions || [],
                            uvt_category: p.uvt_category ?? null,
                            uvt_category_details: p.uvt_category_details ?? (typeof p.uvt_category === 'object' && p.uvt_category !== null ? p.uvt_category : null),
                        };
                        uvtMapById[entry.id] = entry;
                        return entry;
                    });
                }
            } catch (uvtErr) {
                console.log("UVT projects not available for this user");
            }

            const grouped = { applied: [], accepted: [], rejected: [] };
            const statusPriority = (s) => ({ confirmed: 5, accepted: 4, pending: 3, rejected: 2, withdrawn: 1 }[s] || 0);
            if (Array.isArray(appsData.applications)) {
                appsData.applications.forEach((a) => {
                    const base = postMap[a.idea_id] || uvtMapById[a.idea_id];
                    if (!base) return;

                    if (statusPriority(a.status) > statusPriority(base.status)) {
                        base.status = a.status;
                        base.remaining_seconds = a.remaining_seconds;
                        base.accepted_at = a.accepted_at;
                    }

                    const entry = {
                        ...base,
                        status: a.status,
                        applied_at: a.applied_at,
                        accepted_at: a.accepted_at || null,
                        remaining_seconds: a.remaining_seconds,
                        acceptance_deadline_utc: a.acceptance_deadline_utc,
                        acceptance_deadline_hours: a.acceptance_deadline_hours,
                        application_type: a.application_type || "individual",
                        team_name: a.team_name || null
                    };
                    if (a.status === "pending" || a.status === "withdrawn") grouped.applied.push(entry);
                    else if (a.status === "accepted" || a.status === "confirmed") grouped.accepted.push(entry);
                    else if (a.status === "rejected") grouped.rejected.push(entry);
                });
            }

            const newPosts = {
                home: Object.values(postMap),
                applied: grouped.applied,
                accepted: grouped.accepted,
                rejected: grouped.rejected,
                myIdeas: myIdeasParsed,
                myCalls: myCallsParsed,
                uvtCollective: uvtCollectivePosts,
            };
            setPosts(newPosts);
            return newPosts;
        } catch (e) {
            console.error(e);
            return null;
        }
    };

    React.useEffect(() => {
        fetchAll();
    }, [location.pathname, canCreateCall, mapCallToPreview]);

    // Fetch UVT categories when on UVT projects pages
    React.useEffect(() => {
        if (location.pathname === "/uvt-projects" || location.pathname.startsWith("/uvt-projects/category/")) {
            uvtCategoriesFetchedRef.current = false;
            setUvtCategoriesLoading(true);
            authFetch(canViewCallInterface ? "/posts/uvt-categories/admin/" : "/posts/uvt-categories/", { method: "GET" })
                .then((res) => res.json())
                .then((data) => setUvtCategories(Array.isArray(data) ? data : []))
                .catch(() => setUvtCategories([]))
                .finally(() => {
                    setUvtCategoriesLoading(false);
                    uvtCategoriesFetchedRef.current = true;
                });
        }
    }, [location.pathname, canViewCallInterface]);

    // Redirect to /uvt-projects only if category slug does not exist (after categories have loaded)
    React.useEffect(() => {
        if (!location.pathname.startsWith("/uvt-projects/category/")) return;
        if (uvtCategoriesLoading || !uvtCategoriesFetchedRef.current) return;
        const slug = location.pathname.replace("/uvt-projects/category/", "").split("/")[0];
        if (!slug) {
            navigate("/uvt-projects", { replace: true });
            return;
        }
        const isValid = slug === "uncategorized" || uvtCategories.some((c) => c.slug === slug);
        if (!isValid) {
            navigate("/uvt-projects", { replace: true });
        }
    }, [location.pathname, uvtCategories, uvtCategoriesLoading, navigate]);

    const getPageTitle = () => {
        if (location.pathname.startsWith("/uvt-projects/category/")) {
            const slug = location.pathname.replace("/uvt-projects/category/", "").split("/")[0];
            if (slug === "uncategorized") return "Calls: Uncategorized";
            const cat = uvtCategories.find((c) => c.slug === slug);
            return cat ? `Calls: ${cat.name}` : "Calls";
        }
        switch (location.pathname) {
            case "/applied-projects":
                return "Applied Projects";
            case "/accepted-projects":
                return "Accepted Projects";
            case "/rejected-projects":
                return "Rejected Projects";
            case "/new-projects":
                return "Pending Projects";
            case "/my-ideas":
                return "My Ideas";
            case "/my-calls":
                return "My Calls";
            case "/action-center":
                return "Action center";
            case "/registrations":
                return "Registrations";
            case "/profile":
                return "My Profile";
            case "/team":
                return "Team";
            case "/uvt-projects":
                return "Calls";
            default:
                return "Home";
        }
    };

    const canUseChallengeFilters = location.pathname === "/dashboard";

    const challengeFilterSource = useMemo(() => {
        if (location.pathname === "/uvt-projects" || location.pathname.startsWith("/uvt-projects/category/")) {
            return posts.uvtCollective;
        }
        if (location.pathname === "/dashboard") {
            return posts.home;
        }
        return [];
    }, [location.pathname, posts.home, posts.uvtCollective]);

    const challengeCategoryOptions = useMemo(() => (
        [...new Set(challengeFilterSource.map((post) => (post?.domain || '').trim()).filter(Boolean))].sort((left, right) => left.localeCompare(right))
    ), [challengeFilterSource]);

    const facultyDomainOptions = useMemo(() => (
        Object.keys(UVT_FACULTY_STUDY_YEARS || {})
            .filter((faculty) => faculty !== 'ERASMUS')
            .sort((left, right) => getFacultyLabel(left).localeCompare(getFacultyLabel(right)))
    ), []);

    const activeChallengeFilterCount = useMemo(() => (
        [
            challengeCategoryFilter !== 'all',
            challengeFacultyDomainFilter !== 'all',
            Boolean(challengeTopicFilter.trim()),
            openApplicableOnly,
        ].filter(Boolean).length
    ), [challengeCategoryFilter, challengeFacultyDomainFilter, challengeTopicFilter, openApplicableOnly]);

    const hasChallengeFiltersActive = canUseChallengeFilters && activeChallengeFilterCount > 0;

    useEffect(() => {
        if (hasChallengeFiltersActive) {
            setFiltersExpanded(true);
        }
    }, [hasChallengeFiltersActive]);

    const calendarMilestones = useMemo(() => {
        const statusPriority = { pending: 1, accepted: 2, confirmed: 3 };
        const trackedChallenges = new Map();

        [...posts.applied, ...posts.accepted].forEach((post) => {
            if (!post || post.item_type === 'call') return;

            const status = (post.status || '').toLowerCase();
            if (!Object.prototype.hasOwnProperty.call(statusPriority, status)) return;

            const existing = trackedChallenges.get(post.id);
            const existingPriority = existing ? (statusPriority[(existing.status || '').toLowerCase()] || 0) : 0;
            const nextPriority = statusPriority[status] || 0;

            if (!existing || nextPriority >= existingPriority) {
                trackedChallenges.set(post.id, post);
            }
        });

        return Array.from(trackedChallenges.values()).flatMap((post) => {
            const milestones = Array.isArray(post?.milestones)
                ? post.milestones
                : (post?.milestones && typeof post.milestones === 'object' ? [post.milestones] : []);

            return milestones
                .filter((milestone) => milestone && typeof milestone === 'object' && milestone.date)
                .map((milestone, index) => ({
                    id: `${post.id}-${index}-${milestone.date}`,
                    date: milestone.date,
                    title: milestone.title || (milestone.is_deadline ? 'Application deadline' : 'Milestone'),
                    challengeTitle: post.title || 'Challenge',
                    status: (post.status || '').toLowerCase(),
                    isDeadline: Boolean(milestone.is_deadline),
                }));
        });
    }, [posts.accepted, posts.applied]);

    const filteredPosts = useMemo(() => {
        let list;
        if (location.pathname === "/applied-projects") list = [...posts.applied, ...posts.accepted, ...posts.rejected].sort((a, b) => a.id - b.id);
        else if (location.pathname === "/accepted-projects") list = posts.accepted;
        else if (location.pathname === "/rejected-projects") list = posts.rejected;
        else if (location.pathname === "/my-ideas") list = posts.myIdeas;
        else if (location.pathname === "/my-calls") list = posts.myCalls;
        else if (location.pathname === "/uvt-projects") {
            list = (searchTerm || hasChallengeFiltersActive) ? posts.uvtCollective : []; // With search or filters: show challenge results; without: show call cards.
        } else if (location.pathname.startsWith("/uvt-projects/category/")) {
            const slug = location.pathname.replace("/uvt-projects/category/", "").split("/")[0];
            list = posts.uvtCollective.filter((p) =>
                slug === "uncategorized"
                    ? !p.uvt_category || !p.uvt_category.slug
                    : p.uvt_category && p.uvt_category.slug === slug
            );
        } else list = posts.home;

        if (canUseChallengeFilters) {
            if (challengeCategoryFilter !== 'all') {
                list = list.filter((post) => normalizeFilterValue(post?.domain) === normalizeFilterValue(challengeCategoryFilter));
            }
            if (challengeFacultyDomainFilter !== 'all') {
                list = list.filter((post) => getPostFacultyDomains(post).some((faculty) => normalizeFilterValue(faculty) === normalizeFilterValue(challengeFacultyDomainFilter)));
            }
            if (challengeTopicFilter.trim()) {
                const topicTerm = challengeTopicFilter.trim().toLowerCase();
                list = list.filter((post) => [post?.title, post?.description].some((value) => (value || '').toLowerCase().includes(topicTerm)));
            }
            if (openApplicableOnly) {
                list = list.filter((post) => canUserApplyToChallenge(post, userData, canApplyToProjects));
            }
        }

        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            if (searchType === 'title') {
                list = list.filter((p) => (p.title || '').toLowerCase().includes(term));
            } else if (searchType === 'category') {
                list = list.filter((p) => (p.domain || '').toLowerCase().includes(term));
            }
        }
        if ((location.pathname === "/my-ideas" || location.pathname === "/my-calls") && statusFilter !== "all") {
            list = list.filter((p) => {
                switch (statusFilter) {
                    case "accepted":
                        return p.enable_disable && !p.isPending;
                    case "pending":
                        return !p.enable_disable && p.isPending;
                    case "rejected":
                        return !p.enable_disable && !p.isPending;
                    default:
                        return true;
                }
            });
        }
        return [...list].sort((a, b) => {
            const da = a.created_at ? new Date(a.created_at).getTime() : 0;
            const db = b.created_at ? new Date(b.created_at).getTime() : 0;
            return db - da;
        });
    }, [posts, location.pathname, searchTerm, searchType, statusFilter, hasChallengeFiltersActive, canUseChallengeFilters, challengeCategoryFilter, challengeFacultyDomainFilter, challengeTopicFilter, openApplicableOnly, canApplyToProjects]);

    const handleCardSelect = useCallback(
        (post) => {
            if (post?.item_type === 'call') {
                navigate('/dashboard/admin');
                return;
            }
            if (location.pathname === "/new-projects") {
                setAdminSelectedPost(post);
            } else {
                setSelectedPost(post);
            }
        },
        [location.pathname, navigate]
    );

    return (
        <AppTheme {...props} themeComponents={xThemeComponents}>
            <CssBaseline enableColorScheme />
            <Box sx={{ display: "flex" }}>
                {isMobile ? (
                    <SideMenuMobile
                        open={mobileDrawerOpen}
                        toggleDrawer={toggleMobileDrawer}
                    />
                ) : (
                    <SideMenu />
                )}

                <AppNavbar title={getPageTitle()} onOpenReportDialog={() => setReportDialogOpen(true)} />
                <Box
                    ref={mainScrollRef}
                    component="main"
                    sx={(theme) => ({
                        flexGrow: 1,
                        background: theme.palette.mode === 'dark'
                            ? 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)'
                            : 'linear-gradient(180deg, #f8f9fa 0%, #e9ecef 100%)',
                        overflow: "auto",
                        minHeight: '100vh',
                        pt: { xs: 10, sm: 8, md: 0 },
                    })}
                >
                    <Stack
                        spacing={{ xs: 1.25, md: 2 }}
                        sx={{
                            alignItems: isActionCenterPath ? "stretch" : "center",
                            mx: { xs: 1.5, sm: 2, md: 3 },
                            pb: { xs: 3, md: 5 },
                            mt: {
                                xs: (location.pathname === "/my-ideas" || location.pathname === "/my-calls") ? 2 : 1,
                                md: 0
                            }
                        }}
                    >
                        <Header
                            title={getPageTitle()}
                            calendarMilestones={calendarMilestones}
                            reportDialogOpen={reportDialogOpen}
                            onCloseReportDialog={() => setReportDialogOpen(false)}
                            onOpenReportDialog={() => setReportDialogOpen(true)}
                            showUtilityControls={!isActionCenterPath}
                        />

                        {(location.pathname === "/my-ideas" || location.pathname === "/my-calls") && (
                            <Box sx={{ width: "100%", maxWidth: 1200, alignSelf: { xs: "center", md: "flex-start" }, display: "flex", justifyContent: { xs: "center", md: "flex-start" }, py: { xs: 0.5, md: 0 } }}>
                                <ToggleButtonGroup
                                    value={statusFilter}
                                    exclusive
                                    onChange={(e, newValue) => newValue && setStatusFilter(newValue)}
                                    aria-label="project status filter"
                                    size="small"
                                    sx={{
                                        bgcolor: "background.paper",
                                        "& .MuiToggleButton-root": { px: { xs: 1.25, sm: 2 }, py: { xs: 0.5, sm: 0.75 }, textTransform: "none", fontSize: { xs: "0.8rem", sm: "inherit" } },
                                        "& .MuiToggleButton-root.Mui-selected": {
                                            bgcolor: statusFilter === "accepted" ? "success.main" : statusFilter === "pending" ? "warning.main" : statusFilter === "rejected" ? "error.main" : "primary.main",
                                            color: "white",
                                        },
                                    }}
                                >
                                    <ToggleButton value="all">All</ToggleButton>
                                    <ToggleButton value="accepted">Published</ToggleButton>
                                    <ToggleButton value="pending">Pending</ToggleButton>
                                    <ToggleButton value="rejected">Rejected</ToggleButton>
                                </ToggleButtonGroup>
                            </Box>
                        )}

                        {canUseChallengeFilters && (
                            <Accordion
                                expanded={filtersExpanded}
                                onChange={(_, expanded) => setFiltersExpanded(expanded)}
                                disableGutters
                                elevation={0}
                                sx={{
                                    width: '100%',
                                    maxWidth: 1200,
                                    alignSelf: { xs: 'stretch', md: 'center' },
                                    borderRadius: 3,
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    bgcolor: (palette) => palette.palette.mode === 'dark' ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255,255,255,0.92)',
                                    backdropFilter: 'blur(10px)',
                                    overflow: 'hidden',
                                    '&:before': { display: 'none' },
                                }}
                            >
                                <AccordionSummary
                                    expandIcon={<ExpandMoreIcon />}
                                    sx={{
                                        px: { xs: 1.5, sm: 2 },
                                        '& .MuiAccordionSummary-content': {
                                            my: 1.5,
                                        },
                                    }}
                                >
                                    <Stack
                                        direction={{ xs: 'column', sm: 'row' }}
                                        spacing={0.5}
                                        justifyContent="space-between"
                                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                                        sx={{ width: '100%', pr: 1 }}
                                    >
                                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                                            Challenge filters
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {activeChallengeFilterCount
                                                ? `${activeChallengeFilterCount} active`
                                                : 'Filter by category, faculty domain, topic, or open availability'}
                                        </Typography>
                                    </Stack>
                                </AccordionSummary>
                                <AccordionDetails sx={{ pt: 0, px: { xs: 1.5, sm: 2 }, pb: { xs: 1.5, sm: 2 } }}>
                                    <Stack spacing={1.25}>
                                        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.25} useFlexGap flexWrap="wrap">
                                            <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 180 }, flex: '1 1 180px' }}>
                                                <InputLabel>Category</InputLabel>
                                                <Select
                                                    value={challengeCategoryFilter}
                                                    label="Category"
                                                    onChange={(event) => setChallengeCategoryFilter(event.target.value)}
                                                >
                                                    <MenuItem value="all">All categories</MenuItem>
                                                    {challengeCategoryOptions.map((option) => (
                                                        <MenuItem key={option} value={option}>{option}</MenuItem>
                                                    ))}
                                                </Select>
                                            </FormControl>

                                            <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 260 }, flex: '1 1 260px' }}>
                                                <InputLabel>UVT faculty domain</InputLabel>
                                                <Select
                                                    value={challengeFacultyDomainFilter}
                                                    label="UVT faculty domain"
                                                    onChange={(event) => setChallengeFacultyDomainFilter(event.target.value)}
                                                >
                                                    <MenuItem value="all">All faculty domains</MenuItem>
                                                    {facultyDomainOptions.map((faculty) => (
                                                        <MenuItem key={faculty} value={faculty}>{getFacultyLabel(faculty)}</MenuItem>
                                                    ))}
                                                </Select>
                                            </FormControl>

                                            <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 220 }, flex: '1 1 220px' }}>
                                                <InputLabel shrink={Boolean(challengeTopicFilter)}>Topic</InputLabel>
                                                <OutlinedInput
                                                    value={challengeTopicFilter}
                                                    label="Topic"
                                                    onChange={(event) => setChallengeTopicFilter(event.target.value)}
                                                    placeholder="Search topic, title, or keywords"
                                                />
                                            </FormControl>
                                        </Stack>

                                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }}>
                                            <FormControlLabel
                                                control={<Switch checked={openApplicableOnly} onChange={(event) => setOpenApplicableOnly(event.target.checked)} />}
                                                label="Only open challenges I can apply to"
                                                sx={{ m: 0 }}
                                            />
                                            {hasChallengeFiltersActive && (
                                                <Button
                                                    onClick={() => {
                                                        setChallengeCategoryFilter('all');
                                                        setChallengeFacultyDomainFilter('all');
                                                        setChallengeTopicFilter('');
                                                        setOpenApplicableOnly(false);
                                                    }}
                                                    sx={{ textTransform: 'none' }}
                                                >
                                                    Clear filters
                                                </Button>
                                            )}
                                        </Stack>
                                    </Stack>
                                </AccordionDetails>
                            </Accordion>
                        )}

                        <Box sx={{ width: "100%" }}>
                            {isActionCenterPath ? (
                                <Box
                                    sx={{
                                        width: '100%',
                                        display: 'grid',
                                        alignItems: 'start',
                                        gap: 2,
                                        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 360px' },
                                    }}
                                >
                                    <RegistrationsView permissions={permissions} />
                                    <ActionCenterSidePanel calendarMilestones={calendarMilestones} />
                                </Box>
                            ) : location.pathname === "/profile" ? (
                                <Box sx={{ ml: { xs: 0, md: 8 } }}>
                                    <MyProfile />
                                </Box>
                            ) : location.pathname === "/uvt-projects" && (searchTerm || hasChallengeFiltersActive) ? (
                                <Box display="flex" flexWrap="wrap" gap={{ xs: 1.5, sm: 2 }} justifyContent="space-around" sx={{ width: "100%" }}>
                                    {filteredPosts.length === 0 ? (
                                        <Typography variant="h6" color="text.secondary">
                                            No challenges match the current filters.
                                        </Typography>
                                    ) : (
                                        filteredPosts.map((p) => {
                                            const isAppliedSection = location.pathname === "/applied-projects" || location.pathname === "/accepted-projects" || location.pathname === "/rejected-projects";
                                            const statusBadge = isAppliedSection && p.application_type === "team" ? `Team: ${p.team_name}` : null;
                                            return (
                                                <PostPreviewCard
                                                    key={`${p.id}-${p.application_type || 'default'}`}
                                                    title={p.title}
                                                    statusBadge={statusBadge}
                                                    startDate={p.start}
                                                    endDate={p.end}
                                                    createdAt={p.created_at}
                                                    applicationStatus={p.status}
                                                    partnerInstitution={p.initiator_institution || p.partner_institution}
                                                    post={p}
                                                    onSelect={handleCardSelect}
                                                    hideActiveStatus={false}
                                                    showUvtLabel={isAppliedSection}
                                                    showNeededParticipants={false}
                                                    compactCard={true}
                                                />
                                            );
                                        })
                                    )}
                                </Box>
                            ) : location.pathname === "/uvt-projects" ? (
                                <Box display="flex" flexWrap="wrap" gap={2} justifyContent="center" sx={{ maxWidth: 1200, mx: "auto" }}>
                                    {uvtCategoriesLoading ? (
                                        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, width: "100%", py: 8 }}>
                                            <CircularProgress size={48} sx={{ color: "primary.main" }} />
                                            <Typography variant="body1" color="text.secondary">
                                                Loading calls...
                                            </Typography>
                                        </Box>
                                    ) : (
                                        [...uvtCategories]
                                            .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999) || (a.name || "").localeCompare(b.name || ""))
                                            .filter((cat) => {
                                                if (cat.slug === "uncategorized") {
                                                    const hasUncategorizedProjects = posts.uvtCollective.some((p) => !p.uvt_category || !p.uvt_category.slug);
                                                    return hasUncategorizedProjects;
                                                }
                                                return true;
                                            })
                                            .map((cat) => (
                                                <Card
                                                    key={cat.slug}
                                                    component={motion.div}
                                                    initial={{ opacity: 0, y: 12 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ duration: 0.3 }}
                                                    whileHover={{ scale: 1.02 }}
                                                    whileTap={{ scale: 0.98 }}
                                                    sx={{
                                                        minWidth: 240,
                                                        maxWidth: 320,
                                                        flex: "1 1 240px",
                                                        background: (t) =>
                                                            t.palette.mode === "dark"
                                                                ? "linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%)"
                                                                : "linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(248,250,252,1) 100%)",
                                                        border: "1px solid",
                                                        borderColor: "rgba(51, 167, 73, 0.25)",
                                                        borderRadius: 3,
                                                        overflow: "hidden",
                                                    }}
                                                >
                                                    <CardActionArea
                                                        onClick={() => navigate(`/uvt-projects/category/${cat.slug}`)}
                                                        sx={{ p: 2, height: "100%", display: "flex", flexDirection: "column", alignItems: "stretch" }}
                                                    >
                                                        <CardContent sx={{ flexGrow: 1, display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                                                            <UvtCategoryIcon
                                                                logoPath={cat.logo_url || getFacultyLogoUrl(getCategoryLogoFilename(cat))}
                                                            />
                                                            <Box sx={{ minWidth: 0 }}>
                                                                <Typography variant="h6" fontWeight={600} color="text.primary">
                                                                    {cat.name}
                                                                </Typography>
                                                                {!!cat.description && (
                                                                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                                        {cat.description}
                                                                    </Typography>
                                                                )}
                                                            </Box>
                                                        </CardContent>
                                                        <Box sx={{ width: "100%", pl: 2, pr: 1, pb: 1, pt: 0.5, display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                                                            <Typography variant="body2" color="primary" fontWeight={500}>
                                                                Open call
                                                            </Typography>
                                                            <ArrowForwardIos sx={{ fontSize: 14, ml: 0.5 }} />
                                                        </Box>
                                                    </CardActionArea>
                                                </Card>
                                            ))
                                    )}
                                </Box>
                            ) : location.pathname === "/team" ? (
                                <TeamPage canCreateTeams={canCreateTeams} />
                            ) : location.pathname === "/team/create" ? (
                                <Box sx={{ px: 3, py: 2 }}>
                                    <CreateTeam disabled={!canCreateTeams} disabledMessage="You do not have permission to create teams." />
                                </Box>
                            ) : location.pathname === "/team/join" ? (
                                <Box sx={{ px: 3, py: 2 }}>
                                    <JoinTeam />
                                </Box>
                            ) : location.pathname === "/team/about" ? (
                                <Box sx={{ px: 3, py: 2 }}>
                                    <TeamAbout />
                                </Box>
                            ) : (
                                <>
                                    {location.pathname.startsWith("/uvt-projects/category/") && (() => {
                                        const slug = location.pathname.replace("/uvt-projects/category/", "").split("/")[0];
                                        const cat = slug === "uncategorized" ? null : uvtCategories.find((c) => c.slug === slug);
                                        if (!cat && slug !== "uncategorized") return null;
                                        return (
                                            <Stack
                                                spacing={2}
                                                sx={{
                                                    width: "100%",
                                                    mx: "auto",
                                                    mb: 3,
                                                }}
                                            >
                                                <Button
                                                            variant="text"
                                                            startIcon={<ArrowBack />}
                                                            onClick={() => navigate('/uvt-projects')}
                                                            sx={{
                                                                alignSelf: 'flex-start',
                                                                px: 0.5,
                                                                textTransform: 'none',
                                                                fontWeight: 700,
                                                            }}
                                                        >
                                                            Back to calls
                                                        </Button>
                                                <Box
                                                    sx={{
                                                        borderRadius: 2,
                                                        border: "1px solid",
                                                        borderColor: "rgba(51, 167, 73, 0.35)",
                                                        bgcolor: (t) => t.palette.mode === "dark" ? "rgba(30, 41, 59, 0.6)" : "rgba(232, 245, 233, 0.5)",
                                                        p: { xs: 2, sm: 2.5 },
                                                    }}
                                                >
                                                    <Stack spacing={2}>
                                                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }}>
                                                            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                                                                {cat ? <UvtCategoryIcon logoPath={cat.logo_url || getFacultyLogoUrl(getCategoryLogoFilename(cat))} /> : <RocketLaunch sx={{ fontSize: 40, color: '#33A749' }} />}
                                                                <Box sx={{ minWidth: 0 }}>
                                                                    <Typography variant="h4" fontWeight={700} color="text.primary">
                                                                        {slug === 'uncategorized' ? 'Uncategorized projects' : cat.name}
                                                                    </Typography>
                                                                    {slug === 'uncategorized' ? (
                                                                        <Typography variant="body2" color="text.secondary">
                                                                            Projects without a specific call.
                                                                        </Typography>
                                                                    ) : (
                                                                        !!cat.description && (
                                                                            <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
                                                                                {cat.description}
                                                                            </Typography>
                                                                        )
                                                                    )}
                                                                </Box>
                                                            </Stack>
                                                            {cat && canCreateProject && (
                                                                <Button
                                                                    variant="contained"
                                                                    startIcon={<AddIcon />}
                                                                    onClick={() => openDialog('project', { initialData: { uvt_category: cat.slug } })}
                                                                    sx={{
                                                                        borderRadius: 999,
                                                                        px: 2.5,
                                                                        py: 1.1,
                                                                        textTransform: 'none',
                                                                        fontWeight: 700,
                                                                    }}
                                                                >
                                                                    Add a project to this call
                                                                </Button>
                                                            )}
                                                        </Stack>
                                                        {cat && (
                                                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} useFlexGap flexWrap="wrap">
                                                                {cat.owner_name && <Chip label={`Coordinator: ${cat.owner_name}`} color="primary" variant="outlined" />}
                                                                {(cat.learning_outcomes || (Array.isArray(cat.learning_outcomes_pool) && cat.learning_outcomes_pool.length > 0)) && <Chip label="Learning outcomes available" color="success" variant="outlined" />}
                                                            </Stack>
                                                        )}
                                                        {cat?.learning_outcomes && (
                                                            <Box sx={{ borderRadius: 2, px: 2, py: 1.5, bgcolor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                                                <Typography variant="subtitle2" fontWeight={700} color="text.primary" sx={{ mb: 0.5 }}>
                                                                    Learning outcomes
                                                                </Typography>
                                                                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
                                                                    {cat.learning_outcomes}
                                                                </Typography>
                                                            </Box>
                                                        )}
                                                        {Array.isArray(cat?.learning_outcomes_pool) && cat.learning_outcomes_pool.length > 0 && (
                                                            <Box sx={{ borderRadius: 2, px: 2, py: 1.5, bgcolor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                                                <Typography variant="subtitle2" fontWeight={700} color="text.primary" sx={{ mb: 1 }}>
                                                                    ESCO learning outcomes pool
                                                                </Typography>
                                                                <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                                                                    {cat.learning_outcomes_pool.map((item, index) => (
                                                                        <Chip key={`${item?.uri || item?.label}-${index}`} size="small" label={item?.label || item?.uri || 'Outcome'} />
                                                                    ))}
                                                                </Stack>
                                                            </Box>
                                                        )}
                                                    </Stack>
                                                </Box>

                                                <Box
                                                    sx={{
                                                        borderRadius: 2,
                                                        border: "1px solid",
                                                        borderColor: "rgba(51, 167, 73, 0.35)",
                                                        bgcolor: (t) => t.palette.mode === "dark" ? "rgba(30, 41, 59, 0.6)" : "rgba(232, 245, 233, 0.5)",
                                                        overflow: "hidden",
                                                    }}
                                                >
                                                <Accordion
                                                    disableGutters
                                                    elevation={0}
                                                    sx={{
                                                        bgcolor: "transparent",
                                                        "&:before": { display: "none" },
                                                        "& .MuiAccordionSummary-root": { minHeight: 48 },
                                                        "& .MuiAccordionSummary-content": { my: 1 },
                                                    }}
                                                >
                                                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                                        <Typography variant="subtitle1" fontWeight={700} sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                                            <InfoOutlined fontSize="small" />
                                                            {slug === "uncategorized" ? 'Call rules' : 'Call rules'}
                                                        </Typography>
                                                    </AccordionSummary>
                                                    <AccordionDetails sx={{ pt: 0, px: 2, pb: 2 }}>
                                                        {slug === "uncategorized" ? (
                                                            <Typography variant="body2" color="text.secondary">Projects without a specific call.</Typography>
                                                        ) : (
                                                            <Stack spacing={1.5} sx={{ "& .MuiTypography-body2": { color: "text.secondary" } }}>
                                                                <Typography variant="body2">
                                                                    <strong>Application mode:</strong>{" "}
                                                                    {cat.application_mode === "individual_only" ? "Individual only" : cat.application_mode === "team_only" ? "Team only" : "Individual and team"}
                                                                </Typography>
                                                                {cat.team_size_restrictions && cat.min_team_size != null && cat.max_team_size != null && (
                                                                    <Typography variant="body2">
                                                                        <strong>Team size to apply:</strong> Teams must have between {cat.min_team_size} and {cat.max_team_size} members (inclusive) to apply in this call.
                                                                    </Typography>
                                                                )}
                                                                {(cat.restriction_faculty != null && cat.restriction_faculty !== "") && (
                                                                    <Typography variant="body2">
                                                                        <strong>Eligible faculty:</strong> {cat.restriction_faculty === "ALL_UVT" || !cat.restriction_faculty ? "All (UVT)" : cat.restriction_faculty}
                                                                    </Typography>
                                                                )}
                                                                {(cat.restriction_study_type != null && cat.restriction_study_type !== "") && (
                                                                    <Typography variant="body2"><strong>Study type:</strong> {cat.restriction_study_type}</Typography>
                                                                )}
                                                                {(Array.isArray(cat.restriction_specializations) && cat.restriction_specializations.length > 0) && (
                                                                    <Typography variant="body2"><strong>Specializations:</strong> {cat.restriction_specializations.join(", ")}</Typography>
                                                                )}
                                                                {(Array.isArray(cat.restriction_study_years) && cat.restriction_study_years.length > 0) && (
                                                                    <Typography variant="body2"><strong>Years:</strong> {cat.restriction_study_years.join(", ")}</Typography>
                                                                )}
                                                                {cat.max_applications_per_applicant != null && cat.max_applications_per_applicant !== "" && (
                                                                    <Typography variant="body2">
                                                                        <strong>Application limit:</strong> You can apply to at most {cat.max_applications_per_applicant} project(s) in this call (individual + team applications).
                                                                    </Typography>
                                                                )}
                                                                {cat.acceptance_deadline_hours != null && cat.acceptance_deadline_hours !== "" && Number(cat.acceptance_deadline_hours) > 0 && (
                                                                    <Typography variant="body2" sx={{ color: "warning.main", fontWeight: 600 }}>
                                                                        <strong>Confirm acceptance:</strong> After you are accepted for a project, you have {cat.acceptance_deadline_hours} hours to confirm your place.
                                                                        {cat.max_confirm_acceptance_projects != null && cat.max_confirm_acceptance_projects !== "" && (
                                                                            <> In this call you can confirm at most {cat.max_confirm_acceptance_projects} project{Number(cat.max_confirm_acceptance_projects) !== 1 ? 's' : ''}.</>
                                                                        )}
                                                                        {' '}If you do not confirm within this time, the offer will be withdrawn and you may be rejected.
                                                                    </Typography>
                                                                )}
                                                            </Stack>
                                                        )}
                                                    </AccordionDetails>
                                                </Accordion>
                                                </Box>
                                            </Stack>
                                        );
                                    })()}
                                <Box display="flex" flexWrap="wrap" gap={{ xs: 1.5, sm: 2 }} justifyContent="space-around" sx={{ width: "100%" }}>
                                    {filteredPosts.length === 0 ? (
                                        <Typography variant="h6" color="text.secondary">
                                            {hasChallengeFiltersActive
                                                ? "No challenges match the current filters."
                                                : searchTerm
                                                ? "No projects match your search."
                                                : location.pathname.startsWith("/uvt-projects/category/")
                                                    ? "No projects in this call."
                                                    : "No projects available for this section."}
                                        </Typography>
                                    ) : (
                                        filteredPosts.map((p) => {
                                            const isMyIdeas = location.pathname === "/my-ideas" || location.pathname === "/my-calls";
                                            const isAppliedSection = location.pathname === "/applied-projects" ||
                                                location.pathname === "/accepted-projects" ||
                                                location.pathname === "/rejected-projects";

                                            let statusBadge = null;
                                            if (isMyIdeas) {
                                                statusBadge = p.enable_disable && !p.isPending
                                                    ? "Published"
                                                        : p.revision_requested
                                                            ? "Revision requested"
                                                            : !p.enable_disable && p.isPending
                                                                ? "Pending"
                                                                : "Rejected";
                                            } else if (isAppliedSection && p.application_type === "team") {
                                                statusBadge = `Team: ${p.team_name}`;
                                            }

                                            const showUvtLabel = isMyIdeas || isAppliedSection;
                                            return (
                                                <PostPreviewCard
                                                    key={`${p.id}-${p.application_type || 'default'}`}
                                                    title={p.title}
                                                    statusBadge={statusBadge}
                                                    startDate={p.start}
                                                    endDate={p.end}
                                                    createdAt={p.created_at}
                                                    applicationStatus={p.status}
                                                    partnerInstitution={p.initiator_institution || p.partner_institution}
                                                    post={p}
                                                    onSelect={handleCardSelect}
                                                    hideActiveStatus={isMyIdeas}
                                                    showUvtLabel={showUvtLabel}
                                                    showNeededParticipants={!isAppliedSection}
                                                    compactCard={isAppliedSection || isMyIdeas}
                                                />
                                            );
                                        })
                                    )}
                                </Box>
                                </>
                            )}
                        </Box>
                    </Stack>
                </Box>
            </Box>

            {!isMobile && location.pathname !== "/profile" && (canCreateProject || canCreateCall) && (
                <Box sx={{ position: "fixed", bottom: 24, right: 24, zIndex: 1300 }}>
                    <Stack spacing={1.25} alignItems="flex-end">
                        {canCreateCall && (
                            <Button
                                onClick={() => openDialog("call")}
                                startIcon={<AddIcon />}
                                sx={{
                                    px: 3,
                                    py: 1.5,
                                    borderRadius: 999,
                                    background: 'linear-gradient(135deg, #fb8c00 0%, #f57c00 50%, #ef6c00 100%)',
                                    boxShadow: '0 4px 16px rgba(245, 124, 0, 0.25)',
                                    fontWeight: 700,
                                    textTransform: "none",
                                    color: 'white',
                                    '&:hover': {
                                        background: 'linear-gradient(135deg, #ffa726 0%, #fb8c00 50%, #f57c00 100%)',
                                        boxShadow: '0 6px 20px rgba(245, 124, 0, 0.32)',
                                    },
                                }}
                            >
                                Add call
                            </Button>
                        )}
                        {canCreateProject && (
                            <Button
                                onClick={() => openDialog("project")}
                                startIcon={<AddIcon />}
                                sx={{
                                    px: 3,
                                    py: 1.5,
                                    borderRadius: 999,
                                    background: 'linear-gradient(135deg, #2196f3 0%, #1976d2 50%, #0d47a1 100%)',
                                    boxShadow: '0 4px 16px rgba(0, 172, 255, 0.2)',
                                    fontWeight: 700,
                                    textTransform: "none",
                                    color: 'white',
                                    '&:hover': {
                                        background: 'linear-gradient(135deg, #42a5f5 0%, #1e88e5 50%, #1565c0 100%)',
                                        boxShadow: '0 6px 20px rgba(0, 172, 255, 0.3)',
                                    },
                                }}
                            >
                                Add project
                            </Button>
                        )}
                    </Stack>
                </Box>
            )}

            {createMode && createTarget === "project" && (
                <PostCardMUI
                    key={`create-dialog-${createKey}`}
                    initialData={createPayload?.initialData}
                    mode="create"
                    post={{}}
                    open={createMode}
                    onClose={closeDialog}
                    onSubmit={closeDialog}
                />
            )}

            {createMode && createTarget === "call" && (
                <CallCreateDialog
                    key={`create-dialog-${createTarget}-${createKey}`}
                    open={createMode}
                    onClose={closeDialog}
                    onCreated={(createdCall) => {
                        setUvtCategories((prev) => ([
                            ...prev.filter((category) => category.id !== createdCall.id),
                            createdCall,
                        ].sort((left, right) => {
                            const orderDelta = (left.order ?? 0) - (right.order ?? 0);
                            return orderDelta !== 0 ? orderDelta : (left.name || '').localeCompare(right.name || '');
                        })));
                    }}
                />
            )}

            {selectedPost && selectedPost.id && (
                <Dialog
                    open
                    onClose={() => setSelectedPost(null)}
                    maxWidth="lg"
                    fullWidth
                    PaperProps={{
                        sx: {
                            background: 'linear-gradient(145deg, rgba(10, 18, 34, 0.98) 0%, rgba(13, 23, 42, 0.98) 55%, rgba(8, 14, 28, 0.98) 100%)',
                            borderRadius: { xs: 2.5, sm: 3 },
                            border: '1px solid rgba(255,255,255,0.1)',
                            boxShadow: '0 28px 64px rgba(0,0,0,0.55), 0 0 0 1px rgba(86,200,255,0.14)',
                            height: { xs: "92vh", sm: "88vh" },
                            maxWidth: { xs: "96vw", sm: "1200px" },
                            overflow: 'hidden',
                        }
                    }}
                    BackdropProps={{
                        sx: {
                            backgroundColor: 'rgba(3, 8, 20, 0.75)',
                            backdropFilter: 'blur(8px)',
                        }
                    }}
                >
                    <DialogContent
                        sx={{
                            p: 0,
                            height: "100%",
                            width: "100%",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            position: "relative",
                            textAlign: "center",
                            overflowX: "hidden",
                            background: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0) 24%)',
                        }}
                    >
                        <TopBarButtons
                            activeTab={activeTab}
                            setActiveTab={setActiveTab}
                            onClose={() => setSelectedPost(null)}
                            title={selectedPost?.title || selectedPost?.name || `Challenge #${selectedPost?.id || ''}`}
                            activeColor="primary"
                            isOwner={userData && selectedPost && userData.username === selectedPost.username}
                            isAdmin={canManageAnyRegistrations}
                            isSubAdmin={!canManageAnyRegistrations && canViewAnyRegistrations}
                        />
                        <Box
                            sx={{
                                width: "100%",
                                height: "100%",
                                overflowY: "auto",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                p: { xs: 1.5, sm: 3 },
                                textAlign: "center",
                                background: 'radial-gradient(120% 80% at 100% -10%, rgba(86,200,255,0.12) 0%, rgba(86,200,255,0) 60%)',
                            }}
                        >
                            <Postari
                                posts={[selectedPost]}
                                activeTab={activeTab}
                                colorButtons="primary"
                                canManageParticipants={canManageAnyRegistrations || !!(userData && selectedPost && (userData.username === selectedPost.username || userData.username === selectedPost.actual_poster_username))}
                                onApplySuccess={fetchAll}
                                onEditSuccess={(updatedPostFromEdit) => {
                                    fetchAll().then((newPosts) => {
                                        if (updatedPostFromEdit?.id && newPosts) {
                                            const id = updatedPostFromEdit.id;
                                            const found =
                                                newPosts.myIdeas?.find((p) => p.id === id) ||
                                                newPosts.myCalls?.find((p) => p.id === id) ||
                                                newPosts.home?.find((p) => p.id === id) ||
                                                newPosts.uvtCollective?.find((p) => p.id === id) ||
                                                newPosts.applied?.find((p) => p.id === id) ||
                                                newPosts.accepted?.find((p) => p.id === id) ||
                                                newPosts.rejected?.find((p) => p.id === id);
                                            if (found) setSelectedPost(found);
                                            else setSelectedPost(null);
                                        } else {
                                            setSelectedPost(null);
                                        }
                                    });
                                }}
                            />
                        </Box>
                    </DialogContent>
                </Dialog>
            )}

            <RoleSelectionDialog
                open={showRoleSelection}
                userData={userData}
                onRoleSelected={handleRoleSelected}
                onClose={() => { }}
            />
        </AppTheme>
    );
}

export default function Dashboard(props) {
    return (
        <NotificationProvider>
            <SearchProvider>
                <CreateDialogProvider>
                    <DashboardContent {...props} />
                </CreateDialogProvider>
            </SearchProvider>
        </NotificationProvider>
    );
}