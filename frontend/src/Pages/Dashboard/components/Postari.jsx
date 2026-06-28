import React, { useEffect, useState, useRef } from "react";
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
    Tooltip,
    CircularProgress,
    Stack,
    ToggleButtonGroup,
    ToggleButton,
    FormControlLabel,
    Checkbox,
    Radio,
    RadioGroup,
    FormControl,
    FormLabel,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow
} from "@mui/material";
import {
    ThumbUpAlt,
    Favorite,
    Delete,
    CheckCircle,
    LocationOn,
    LocalFlorist,
    Factory,
    Palette,
    DirectionsCar,
    Public,
    HelpOutline,
    Celebration,
    CheckCircleOutline,
    Cancel,
    Warning,
    Phone,
    School,
    Description,
    Person,
    RocketLaunch,
    Chat,
    Lightbulb,
    Search,
    Visibility,
    CalendarToday,
    Place,
    EmojiEvents,
    WorkspacePremium,
    Edit,
    FileDownload,
    Email,
    History as HistoryIcon
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import UserProfileDialog from "./UserProfileDialog";
import EditProjectWizard from "./postcard/postcardMUI/StepForm/EditProjectWizard";
import LeadershipResourcesSummary from "./postcard/postcardMUI/StepForm/LeadershipResourcesSummary.jsx";
import { getFacultyLabel, getSpecLabel } from "./postcard/postcardMUI/utils/uvtFacultiesData.js";
import { authFetch } from "../../Auth/Utilities/authFetch.jsx";
import { API_BASE, BASE_URL } from "../../Auth/Utilities/contants.js";

const getCategoryIcon = (category) => {
    const icons = {
        "Agriculture and Food Industry": <LocalFlorist sx={{ fontSize: 24, color: '#4caf50' }} />,
        "Energy Efficiency and Sustainable Construction": <Factory sx={{ fontSize: 24, color: '#ff9800' }} />,
        "Cultural and Creative Industries": <Palette sx={{ fontSize: 24, color: '#9c27b0' }} />,
        "Manufacturing and Processing Industry": <Factory sx={{ fontSize: 24, color: '#2196f3' }} />,
        "IT&C and Automotive": <DirectionsCar sx={{ fontSize: 24, color: '#f44336' }} />,
        "Tourism, Health and Quality of Life": <Public sx={{ fontSize: 24, color: '#00bcd4' }} />,
    };
    return icons[category] || <HelpOutline sx={{ fontSize: 24, color: '#757575' }} />;
};

const getParentCallDetails = (post) => {
    if (!post) return null;
    if (post.uvt_category_details && typeof post.uvt_category_details === 'object') return post.uvt_category_details;
    if (post.uvt_category && typeof post.uvt_category === 'object') return post.uvt_category;
    return null;
};

const hasParentCall = (post) => {
    if (!post) return false;
    if (getParentCallDetails(post)) return true;
    return typeof post.uvt_category === 'number' && post.uvt_category > 0;
};

const parseRevisionNote = (note) => {
    const text = (note || '').trim();
    if (!text) return { field: '', suggestion: '' };
    const fieldMatch = text.match(/Field:\s*(.*?)(?:\n|\r|$)/i);
    const suggestionMatch = text.match(/Suggested change:\s*([\s\S]*)/i);
    return {
        field: (fieldMatch?.[1] || '').trim(),
        suggestion: (suggestionMatch?.[1] || text).trim(),
    };
};

const decodeHtmlEntities = (value) => {
    if (!value) return '';
    if (typeof document === 'undefined') return String(value);
    const textarea = document.createElement('textarea');
    textarea.innerHTML = String(value);
    return textarea.value;
};

const stripRevisionHtml = (value) => decodeHtmlEntities(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const formatRevisionValue = (value) => {
    if (value === null || value === undefined || value === '') return 'Not set';
    if (typeof value === 'string') {
        const stripped = stripRevisionHtml(value);
        return stripped || 'Not set';
    }
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (Array.isArray(value)) {
        if (!value.length) return 'Not set';
        return value.map((item) => {
            if (typeof item === 'string') return item;
            if (item && typeof item === 'object') return Object.values(item).filter(Boolean).join(' | ');
            return String(item ?? '');
        }).filter(Boolean).join(' ; ');
    }
    if (typeof value === 'object') {
        return Object.entries(value).map(([key, item]) => `${key}: ${formatRevisionValue(item)}`).join(' | ');
    }
    return String(value);
};

const normalizeRevisionFeedback = (revisionMetadata, note) => {
    const metadata = revisionMetadata && typeof revisionMetadata === 'object' ? revisionMetadata : null;
    const changes = Array.isArray(metadata?.changes) ? metadata.changes.filter((entry) => entry && entry.field) : [];
    const mentions = Array.isArray(metadata?.mentions) ? metadata.mentions.filter(Boolean) : [];
    const comment = typeof metadata?.comment === 'string' ? metadata.comment.trim() : '';
    if (changes.length || mentions.length || comment) {
        return { changes, mentions, comment };
    }

    const legacy = parseRevisionNote(note);
    if (!legacy.field && !legacy.suggestion) {
        return { changes: [], mentions: [], comment: '' };
    }
    return {
        changes: [{
            field: 'legacy_note',
            label: legacy.field || 'Suggested change',
            before: null,
            after: legacy.suggestion || note || '',
        }],
        mentions: [],
        comment: '',
    };
};

const hasRevisionChange = (revisionFeedback, keys) => (
    Array.isArray(revisionFeedback?.changes) && revisionFeedback.changes.some((entry) => keys.includes(entry.field))
);

const getRevisionHighlightSx = (isActive) => (
    isActive
        ? {
            border: '1px solid rgba(255,183,77,0.65)',
            boxShadow: '0 0 0 1px rgba(255,183,77,0.18), 0 10px 24px rgba(245,124,0,0.12)',
            background: 'linear-gradient(135deg, rgba(255,152,0,0.12), rgba(255,255,255,0.04))',
        }
        : {}
);

const glassStyle = {
    background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
    borderRadius: '16px',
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
                color: '#33A749',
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
                borderBottom: '2px solid rgba(51, 167, 73, 0.3)',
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
                borderLeft: '4px solid rgba(51, 167, 73, 0.4)',
                paddingLeft: '1rem',
                margin: '1rem 0',
                fontStyle: 'italic',
                color: 'rgba(255, 255, 255, 0.8)'
            },
            '& a': {
                color: '#33A749',
                textDecoration: 'none',
                '&:hover': {
                    textDecoration: 'underline'
                }
            },
            '& strong': {
                color: '#C7DA2C',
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

const createEmptyFeedbackForm = () => ({
    involvement_description: "",
    activity_rating: "",
    learned_domain_specific: null,
    learned_domain_specific_details: "",
    learned_other_domain: null,
    learned_other_domain_details: "",
    mentorship_quality_rating: "",
    mentorship_description: "",
    project_results: "",
    innovation_potential: null,
});

const mapFeedbackToForm = (feedback) => ({
    involvement_description: feedback?.involvement_description || "",
    activity_rating: feedback?.activity_rating ? String(feedback.activity_rating) : "",
    learned_domain_specific: typeof feedback?.learned_domain_specific === "boolean" ? feedback.learned_domain_specific : null,
    learned_domain_specific_details: feedback?.learned_domain_specific_details || "",
    learned_other_domain: typeof feedback?.learned_other_domain === "boolean" ? feedback.learned_other_domain : null,
    learned_other_domain_details: feedback?.learned_other_domain_details || "",
    mentorship_quality_rating: feedback?.mentorship_quality_rating ? String(feedback.mentorship_quality_rating) : "",
    mentorship_description: feedback?.mentorship_description || "",
    project_results: feedback?.project_results || "",
    innovation_potential: typeof feedback?.innovation_potential === "boolean" ? feedback.innovation_potential : null,
});

const parseEndOfDay = (dateString) => {
    if (!dateString) return null;
    const parsed = new Date(`${dateString}T23:59:59`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getFirstApiError = (value) => {
    if (Array.isArray(value)) return value.join(" ");
    if (typeof value === "string") return value;
    return "";
};

const Postari = ({ posts, activeTab, onApplySuccess, onEditSuccess, canManageParticipants = true }) => {
    const navigate = useNavigate();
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
    const [profileIncompleteDialog, setProfileIncompleteDialog] = useState({ open: false, missingFields: [], incompleteMembers: [] });
    const [applicationSuccessDialog, setApplicationSuccessDialog] = useState({ open: false, message: "" });
    const [applicationErrorDialog, setApplicationErrorDialog] = useState({ open: false, message: "", details: "" });
    const [withdrawConfirmDialog, setWithdrawConfirmDialog] = useState({ open: false, type: null, onConfirm: null });
    const [withdrawResultDialog, setWithdrawResultDialog] = useState({ open: false, success: false, message: "" });
    const [confirmAcceptanceDialog, setConfirmAcceptanceDialog] = useState({ open: false, type: null, onConfirm: null });
    const [refuseAcceptanceDialog, setRefuseAcceptanceDialog] = useState({ open: false, type: null, onConfirm: null });
    const [applyButtonLoading, setApplyButtonLoading] = useState(null); // 'individual' | 'team' | null
    const applyInProgressRef = useRef(false); // blocare sincronă: evită al doilea click înainte de re-render
    const [applySubmitLoading, setApplySubmitLoading] = useState(false);
    const [confirmAcceptanceLoading, setConfirmAcceptanceLoading] = useState(false);
    const [refuseAcceptanceLoading, setRefuseAcceptanceLoading] = useState(false);
    const [withdrawConfirmLoading, setWithdrawConfirmLoading] = useState(false);
    const [exportExcelLoading, setExportExcelLoading] = useState(false);
    /** { type: 'individual'|'team', id: number|string } while Accept/Reject request is in progress */
    const [decisionLoading, setDecisionLoading] = useState(null);
    const [participantsStatusFilter, setParticipantsStatusFilter] = useState('all');
    const [exportDialogOpen, setExportDialogOpen] = useState(false);
    const [exportApplicationType, setExportApplicationType] = useState('all');
    const [exportStatuses, setExportStatuses] = useState(['pending', 'accepted', 'confirmed', 'rejected', 'withdrawn']);
    const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
    const [applicationHistory, setApplicationHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    /** When set, dialog shows only this applicant's history (from row History button). */
    const [selectedHistoryApplicant, setSelectedHistoryApplicant] = useState(null);

    // Config for delete functionality
    const [currentUser, setCurrentUser] = useState(null);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [successDialogOpen, setSuccessDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [deleteCodeSent, setDeleteCodeSent] = useState(false);
    const [deleteCode, setDeleteCode] = useState('');
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [errorDialogOpen, setErrorDialogOpen] = useState(false);
    const [errorDialogMessage, setErrorDialogMessage] = useState('');
    const [updatedPostAfterEdit, setUpdatedPostAfterEdit] = useState(null);
    const [feedbackDialog, setFeedbackDialog] = useState({
        open: false,
        loading: false,
        submitting: false,
        submitted: false,
        applicationType: null,
        error: "",
    });
    const [feedbackForm, setFeedbackForm] = useState(createEmptyFeedbackForm());
    const [feedbackErrors, setFeedbackErrors] = useState({});

    const showErrorDialog = (message) => {
        setErrorDialogMessage(message);
        setErrorDialogOpen(true);
    };

    const post = posts[0];
    const revisionFeedback = normalizeRevisionFeedback(post?.revision_metadata, post?.revision_note);
    const canReviewRevision = currentUser && (post.username === currentUser.username || post.actual_poster_username === currentUser.username);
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
        axios.get(`${API_BASE}/auth/me/`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setCurrentUser(res.data)).catch(err => console.error(err));
    }, []);




    // Calculate Application Deadline (milestones may be non-array from older data; single object -> wrap in array)
    const milestonesList = Array.isArray(post.milestones)
        ? post.milestones
        : post.milestones && typeof post.milestones === "object" && post.milestones !== null && !Array.isArray(post.milestones)
            ? [post.milestones]
            : [];
    const deadlineMilestone = milestonesList.find(m => m && typeof m === "object" && m.is_deadline);
    const applicationDeadline = deadlineMilestone?.date ?? post.end;

    // Normalize dates for accurate deadline comparison (End of day logic)
    const todayCheck = new Date();
    todayCheck.setHours(0, 0, 0, 0);
    const deadlineDate = new Date(applicationDeadline);
    deadlineDate.setHours(0, 0, 0, 0);

    // Closed only if today is STRICTLY AFTER deadline
    const isApplicationClosed = todayCheck > deadlineDate;
    const projectEndedAt = parseEndOfDay(post.end);
    const isProjectEnded = projectEndedAt ? new Date() > projectEndedAt : false;
    // Initiators: message shows for all on UVT; Apply buttons only if academic context + faculty matches project
    const hasUvtAcademicContext = !!(
        (currentUser?.faculty && String(currentUser.faculty).trim()) &&
        (currentUser?.study_type && String(currentUser.study_type).trim()) &&
        (currentUser?.study_program && String(currentUser.study_program).trim()) &&
        (currentUser?.specialization && String(currentUser.specialization).trim()) &&
        (currentUser?.study_year != null && currentUser?.study_year !== undefined && String(currentUser.study_year).trim() !== '')
    );
    const projectHasParentCall = hasParentCall(post);
    const isInitiatorOnUvtCollective = projectHasParentCall && currentUser?.role === "initiator";
    const normalizeFaculty = (s) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
    // User's faculties: main + from other_contexts (e.g. second faculty)
    const currentUserFaculties = (() => {
        const list = [];
        const main = (currentUser?.faculty || '').trim();
        if (main) list.push(main);
        const others = Array.isArray(currentUser?.other_contexts) ? currentUser.other_contexts : [];
        for (const raw of others) {
            if (typeof raw !== 'string' || !raw.trim()) continue;
            const faculty = raw.split('|')[0]?.trim();
            if (faculty) list.push(faculty);
        }
        return list;
    })();
    // Does initiator's faculty match this project? (any of user's faculties: main or other_contexts)
    const initiatorFacultyMatchesProject = (() => {
        if (!isInitiatorOnUvtCollective || currentUserFaculties.length === 0) return false;
        const catFaculty = (post.uvt_category_details?.restriction_faculty || '').trim();
        const categoryOpen = !catFaculty || catFaculty.toUpperCase() === 'ALL_UVT';
        if (!categoryOpen && !currentUserFaculties.some(f => normalizeFaculty(f) === normalizeFaculty(catFaculty))) return false;
        const restrictions = Array.isArray(post.uvt_restrictions) ? post.uvt_restrictions : (post.uvt_restrictions && typeof post.uvt_restrictions === 'object' ? [post.uvt_restrictions] : []);
        if (restrictions.length === 0) return true;
        for (const r of restrictions) {
            if (!r || typeof r !== 'object') continue;
            const rFaculty = (r.faculty || '').trim().toLowerCase();
            if (rFaculty && currentUserFaculties.some(f => normalizeFaculty(f) === normalizeFaculty(rFaculty))) return true;
        }
        return restrictions.every(r => !(r && typeof r === 'object' && (r.faculty || '').trim()));
    })();
    const initiatorCanApplyToThisUvt = isInitiatorOnUvtCollective && hasUvtAcademicContext && initiatorFacultyMatchesProject;
    const currentUserPermissions = Array.isArray(currentUser?.permissions) ? currentUser.permissions : [];
    const canApplyToProjects = currentUserPermissions.includes('apply_to_projects');
    const canEditAnyPost = currentUserPermissions.includes('edit_any_post');
    // UVT category application_mode: both | individual_only | team_only (from category settings)
    const applicationMode = projectHasParentCall ? (post.uvt_category_details?.application_mode ?? post.uvt_category?.application_mode ?? 'both') : 'both';
    const allowIndividualApply = !projectHasParentCall || applicationMode === 'both' || applicationMode === 'individual_only';
    const allowTeamApply = !projectHasParentCall || applicationMode === 'both' || applicationMode === 'team_only';
    // Initiators cannot apply to their own project; admins can apply to projects they created
    const isOwnerAndInitiator =
        currentUser?.role === "initiator" &&
        (post.username === currentUser?.username || post.actual_poster_username === currentUser?.username);
    // Derive "active" application from status so we always show status box + Withdraw when pending/accepted/confirmed
    const activeStatuses = ['pending', 'accepted', 'confirmed'];
    const hasActiveIndividualApplication = applicationStatus.individual_application_status && activeStatuses.includes(applicationStatus.individual_application_status);
    const hasActiveTeamApplication = applicationStatus.team_application_status && activeStatuses.includes(applicationStatus.team_application_status);
    const hasAnyActiveApplication = hasActiveIndividualApplication || hasActiveTeamApplication;
    const hasConfirmedIndividualApplication = applicationStatus.individual_application_status === 'confirmed';
    const hasConfirmedTeamApplication = applicationStatus.team_application_status === 'confirmed';
    const canOpenProjectFeedback = isProjectEnded && (hasConfirmedIndividualApplication || hasConfirmedTeamApplication);
    // Category limit: max projects you can confirm in this category; if reached, Apply is disabled
    const confirmLimitReached = projectHasParentCall
        && applicationStatus.category_max_confirm_acceptance != null
        && (applicationStatus.user_confirmed_count_in_category ?? 0) >= applicationStatus.category_max_confirm_acceptance;
    // UVT: when remaining_seconds = 0, user cannot apply elsewhere until auto-withdraw runs; disable Apply and Confirm/Refuse
    const hasExpiredAcceptedOffer = applicationStatus.has_expired_accepted_offer === true;
    const individualRemainingSeconds = post?.remaining_seconds ?? applicationStatus.remaining_seconds ?? 0;
    const teamRemainingSeconds = post?.remaining_seconds ?? applicationStatus.team_remaining_seconds ?? 0;
    const individualDeadlineExpired = applicationStatus.individual_application_status === 'accepted' && individualRemainingSeconds <= 0;
    const teamDeadlineExpired = applicationStatus.team_application_status === 'accepted' && teamRemainingSeconds <= 0;

    const validateFeedbackForm = () => {
        const nextErrors = {};

        if (!feedbackForm.involvement_description.trim()) nextErrors.involvement_description = "This answer is required.";
        if (!feedbackForm.activity_rating) nextErrors.activity_rating = "Select a rating from 1 to 5.";
        if (feedbackForm.learned_domain_specific === null) nextErrors.learned_domain_specific = "Select yes or no.";
        if (feedbackForm.learned_domain_specific && !feedbackForm.learned_domain_specific_details.trim()) {
            nextErrors.learned_domain_specific_details = "Please describe what you learned.";
        }
        if (feedbackForm.learned_other_domain === null) nextErrors.learned_other_domain = "Select yes or no.";
        if (feedbackForm.learned_other_domain && !feedbackForm.learned_other_domain_details.trim()) {
            nextErrors.learned_other_domain_details = "Please describe what you learned.";
        }
        if (!feedbackForm.mentorship_quality_rating) nextErrors.mentorship_quality_rating = "Select a rating from 1 to 5.";
        if (!feedbackForm.mentorship_description.trim()) nextErrors.mentorship_description = "This answer is required.";
        if (!feedbackForm.project_results.trim()) nextErrors.project_results = "This answer is required.";
        if (feedbackForm.innovation_potential === null) nextErrors.innovation_potential = "Select yes or no.";

        setFeedbackErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleFeedbackChange = (field, value) => {
        setFeedbackForm((prev) => {
            const next = { ...prev, [field]: value };
            if (field === 'learned_domain_specific' && value === false) {
                next.learned_domain_specific_details = '';
            }
            if (field === 'learned_other_domain' && value === false) {
                next.learned_other_domain_details = '';
            }
            return next;
        });
        setFeedbackErrors((prev) => {
            if (!prev[field] && !(field === 'learned_domain_specific' && prev.learned_domain_specific_details) && !(field === 'learned_other_domain' && prev.learned_other_domain_details)) {
                return prev;
            }
            const next = { ...prev };
            delete next[field];
            if (field === 'learned_domain_specific') delete next.learned_domain_specific_details;
            if (field === 'learned_other_domain') delete next.learned_other_domain_details;
            return next;
        });
    };

    const closeFeedbackDialog = () => {
        setFeedbackDialog((prev) => ({ ...prev, open: false, loading: false, submitting: false, error: "" }));
        setFeedbackErrors({});
    };

    const openFeedbackDialog = async () => {
        setFeedbackDialog({
            open: true,
            loading: true,
            submitting: false,
            submitted: false,
            applicationType: null,
            error: "",
        });
        setFeedbackErrors({});

        try {
            const response = await authFetch(`/applications/posts/${post.id}/feedback/`, { method: 'GET' });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.error || 'Feedback could not be loaded.');
            }
            setFeedbackForm(mapFeedbackToForm(data.feedback));
            setFeedbackDialog({
                open: true,
                loading: false,
                submitting: false,
                submitted: Boolean(data.submitted),
                applicationType: data.application_type || null,
                error: "",
            });
        } catch (error) {
            setFeedbackForm(createEmptyFeedbackForm());
            setFeedbackDialog({
                open: true,
                loading: false,
                submitting: false,
                submitted: false,
                applicationType: null,
                error: error.message || 'Feedback could not be loaded.',
            });
        }
    };

    const handleFeedbackSubmit = async () => {
        if (!validateFeedbackForm()) return;

        setFeedbackDialog((prev) => ({ ...prev, submitting: true, error: "" }));
        try {
            const payload = {
                involvement_description: feedbackForm.involvement_description.trim(),
                activity_rating: Number(feedbackForm.activity_rating),
                learned_domain_specific: feedbackForm.learned_domain_specific,
                learned_domain_specific_details: feedbackForm.learned_domain_specific ? feedbackForm.learned_domain_specific_details.trim() : '',
                learned_other_domain: feedbackForm.learned_other_domain,
                learned_other_domain_details: feedbackForm.learned_other_domain ? feedbackForm.learned_other_domain_details.trim() : '',
                mentorship_quality_rating: Number(feedbackForm.mentorship_quality_rating),
                mentorship_description: feedbackForm.mentorship_description.trim(),
                project_results: feedbackForm.project_results.trim(),
                innovation_potential: feedbackForm.innovation_potential,
            };
            const response = await authFetch(`/applications/posts/${post.id}/feedback/`, {
                method: 'POST',
                body: JSON.stringify(payload),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                const nextErrors = {};
                [
                    'involvement_description',
                    'activity_rating',
                    'learned_domain_specific',
                    'learned_domain_specific_details',
                    'learned_other_domain',
                    'learned_other_domain_details',
                    'mentorship_quality_rating',
                    'mentorship_description',
                    'project_results',
                    'innovation_potential',
                ].forEach((field) => {
                    const message = getFirstApiError(data[field]);
                    if (message) nextErrors[field] = message;
                });
                if (Object.keys(nextErrors).length > 0) {
                    setFeedbackErrors(nextErrors);
                }
                throw new Error(
                    data.error || getFirstApiError(data.non_field_errors) || 'Feedback could not be submitted.'
                );
            }

            setFeedbackErrors({});
            setFeedbackForm(mapFeedbackToForm(data.feedback));
            setFeedbackDialog((prev) => ({
                ...prev,
                submitting: false,
                submitted: true,
                applicationType: data.application_type || prev.applicationType,
                error: "",
            }));
        } catch (error) {
            setFeedbackDialog((prev) => ({ ...prev, submitting: false, error: error.message || 'Feedback could not be submitted.' }));
        }
    };
    const checkTeamStatus = async () => {
        try {
            const res = await axios.get(`${API_BASE}/applications/team-status/`, {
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
            const res = await axios.get(`${API_BASE}/applications/posts/${post.id}/application-status/`, {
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

    const handleRequestDeleteProject = () => {
        setDeleteCodeSent(false);
        setDeleteCode('');
        setDeleteDialogOpen(true);
    };

    const handleSendDeleteCode = async () => {
        setDeleteLoading(true);
        try {
            const res = await axios.post(
                `${API_BASE}/posts/${post.id}/send-delete-code/`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (res.status === 200) {
                setDeleteCodeSent(true);
            } else {
                showErrorDialog(res.data?.error || 'Failed to send code.');
            }
        } catch (err) {
            console.error("Send delete code:", err);
            showErrorDialog(err.response?.data?.error || "Failed to send confirmation code. Please try again.");
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleConfirmDeleteProject = async () => {
        if (!deleteCode.trim()) {
            showErrorDialog("Please enter the 6-digit code.");
            return;
        }
        setDeleteLoading(true);
        try {
            const res = await axios.post(
                `${API_BASE}/posts/${post.id}/confirm-delete/`,
                { code: deleteCode.trim() },
                { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
            );
            if (res.status === 200) {
                setDeleteDialogOpen(false);
                setDeleteCodeSent(false);
                setDeleteCode('');
                window.location.reload();
            } else {
                showErrorDialog(res.data?.error || 'Delete failed.');
            }
        } catch (err) {
            console.error("Confirm delete:", err);
            showErrorDialog(err.response?.data?.error || "Failed to delete project. Please try again.");
        } finally {
            setDeleteLoading(false);
        }
    };

    const fetchParticipants = async () => {
        setLoadingParticipants(true);
        try {
            const res = await axios.get(`${API_BASE}/applications/posts/applicants/${post.id}/`, {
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
            const res = await axios.get(`${API_BASE}/applications/posts/team-applicants/${post.id}/`, {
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
        setDecisionLoading({ type: 'individual', id: applicantId });
        try {
            await axios.post(
                `${API_BASE}/applications/posts/${post.id}/${type}/${applicantId}/`,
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
                const postRes = await axios.get(`${API_BASE}/posts/public/`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const updatedPost = postRes.data.find(p => p.id === post.id);
                if (updatedPost) {
                    setIndividuals(updatedPost.nr_de_utilizatori);
                }
            } catch (refreshErr) {
                console.error("Error refreshing post data:", refreshErr);
            }
        } catch (err) {
            console.error("Error during decision:", err);
        } finally {
            setDecisionLoading(null);
        }
    };

    const handleTeamDecision = async (teamId, type) => {
        setDecisionLoading({ type: 'team', id: teamId });
        try {
            await axios.post(
                `${API_BASE}/applications/posts/${post.id}/${type}-team/${teamId}/`,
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
                const postRes = await axios.get(`${API_BASE}/posts/public/`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const updatedPost = postRes.data.find(p => p.id === post.id);
                if (updatedPost) {
                    setIndividuals(updatedPost.nr_de_utilizatori);
                }
            } catch (refreshErr) {
                console.error("Error refreshing post data:", refreshErr);
            }
        } catch (err) {
            console.error("Error during team decision:", err);
        } finally {
            setDecisionLoading(null);
        }
    };

    const EXPORT_STATUS_LIST = ['pending', 'accepted', 'confirmed', 'rejected', 'withdrawn'];
    const STATUS_FILTER_OPTIONS = [
        { value: 'all', label: 'All' },
        { value: 'pending', label: 'Pending' },
        { value: 'accepted', label: 'Accepted' },
        { value: 'confirmed', label: 'Confirmed' },
        { value: 'rejected', label: 'Rejected' },
        { value: 'withdrawn', label: 'Withdrawn' },
    ];

    const handleExportAcceptedParticipants = async (applicationType = 'all', statuses = null) => {
        setExportExcelLoading(true);
        try {
            const exportPostId = post?.id ?? post?.post_id;
            if (!exportPostId) {
                throw new Error('Missing post id for export');
            }

            const params = new URLSearchParams();
            if (applicationType !== 'all') params.set('application_type', applicationType);
            if (statuses && statuses.length && statuses.length < EXPORT_STATUS_LIST.length) params.set('status', statuses.join(','));
            const query = params.toString();

            const candidateUrls = [
                `${API_BASE}/applications/posts/${exportPostId}/accepted-participants-export/${query ? `?${query}` : ''}`,
                `${API_BASE}/applications/posts/${exportPostId}/accepted-participants-export${query ? `?${query}` : ''}`,
            ];

            let res = null;
            let lastError = null;
            for (const url of candidateUrls) {
                try {
                    res = await axios.get(url, {
                        headers: { Authorization: `Bearer ${token}` },
                        responseType: 'blob',
                    });
                    break;
                } catch (error) {
                    lastError = error;
                    if (error?.response?.status !== 404) {
                        throw error;
                    }
                }
            }
            if (!res) {
                throw lastError || new Error('Export failed');
            }

            const blob = new Blob([res.data], { type: res.headers['content-type'] || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            const disposition = res.headers['content-disposition'];
            const filenameMatch = disposition && disposition.match(/filename="?([^"]+)"?/);
            const filename = filenameMatch ? filenameMatch[1].trim() : `participants_${post.nume || post.id}.xlsx`;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => window.URL.revokeObjectURL(blobUrl), 100);
            setExportDialogOpen(false);
        } catch (err) {
            let message = 'Export failed.';
            if (err.response?.data instanceof Blob) {
                try {
                    const text = await err.response.data.text();
                    const json = JSON.parse(text);
                    message = json.error || message;
                } catch (_) {}
            } else if (err.response?.data?.error) {
                message = err.response.data.error;
            }
            setApplicationErrorDialog({ open: true, message, details: '' });
        } finally {
            setExportExcelLoading(false);
        }
    };

    const handleExportFromDialog = () => {
        const statusesToUse = exportStatuses.length === EXPORT_STATUS_LIST.length ? null : exportStatuses;
        handleExportAcceptedParticipants(exportApplicationType, statusesToUse);
    };

    useEffect(() => {
        if (!historyDialogOpen || !post?.id || !token) return;
        setHistoryLoading(true);
        axios.get(`${API_BASE}/applications/posts/${post.id}/application-history/`, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => setApplicationHistory(Array.isArray(res.data) ? res.data : []))
            .catch(() => setApplicationHistory([]))
            .finally(() => setHistoryLoading(false));
    }, [historyDialogOpen, post?.id, token]);

    const filteredParticipants = participantsStatusFilter === 'all'
        ? participants
        : participants.filter(p => p.status === participantsStatusFilter);
    const filteredTeamParticipants = participantsStatusFilter === 'all'
        ? teamParticipants
        : teamParticipants.filter(t => t.status === participantsStatusFilter);

    const submitApplication = async (type, answersList = []) => {
        setApplySubmitLoading(true);
        try {
            const payload = { answers: answersList };
            const url = type === "individual"
                ? `${API_BASE}/applications/posts/apply/${post.id}/`
                : `${API_BASE}/applications/posts/apply-team/${post.id}/`;

            await axios.post(url, payload, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
                },
            });

            // Close application dialog first and clear apply button loading
            applyInProgressRef.current = false;
            setApplyButtonLoading(null);
            setApplyDialogOpen(false);
            setApplyAnswers({});
            setPendingApplyType(null);

            // Show success dialog
            const successMessage = type === "individual"
                ? "Application submitted successfully!"
                : `Your team "${userTeamStatus.team_name}" has successfully applied to this project!`;
            setApplicationSuccessDialog({ open: true, message: successMessage });

            await checkApplicationStatus();
            if (onApplySuccess) onApplySuccess();

        } catch (err) {
            console.error("Eroare la aplicare:", err);
            const errorMsg = err.response?.data?.error || "An error occurred while applying.";
            const currentStatus = err.response?.data?.current_status;

            // Reset apply loading și închide dialogul apply când apare eroare, ca butoanele să nu rămână pe Processing
            applyInProgressRef.current = false;
            setApplyButtonLoading(null);
            setApplyDialogOpen(false);
            setApplyAnswers({});
            setPendingApplyType(null);

            // Check if it's a profile incomplete error
            if (err.response?.data?.error === "Profile incomplete" && err.response?.data?.missing_fields) {
                setProfileIncompleteDialog({
                    open: true,
                    missingFields: err.response.data.missing_fields || [],
                    incompleteMembers: err.response.data.incomplete_members || []
                });
            } else {
                // If backend says "already applied", refetch status so UI matches backend (e.g. show Withdraw again)
                if (errorMsg.includes("already applied") && currentStatus) {
                    checkApplicationStatus();
                }
                const details = (err.response?.data?.details ?? "") || (currentStatus ? `Current status from server: ${currentStatus}. Withdraw your application first if you want to re-apply.` : "");
                setApplicationErrorDialog({ open: true, message: errorMsg, details });
            }
        } finally {
            setApplySubmitLoading(false);
        }
    };

    const checkProfileComplete = async (ideaId, applicationType) => {
        try {
            const params = ideaId != null ? { idea_id: ideaId } : {};
            if (applicationType === "team") params.team = "1";
            const response = await axios.get(`${API_BASE}/applications/profile/check-complete/`, {
                params,
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
                },
            });
            return response.data;
        } catch (error) {
            console.error("Error checking profile:", error);
            return { is_complete: false, missing_fields: [], incomplete_members: [] };
        }
    };

    /**
     * Check if current user is eligible for this UVT project (faculty, study type, specialization, year).
     * Considers main profile + other_contexts (e.g. second faculty). Returns { eligible: boolean, message?: string, details?: string }.
     */
    const checkUvtEligibility = (type) => {
        if (!hasParentCall(post)) return { eligible: true };
        const restrictions = Array.isArray(post.uvt_restrictions) ? post.uvt_restrictions : (post.uvt_restrictions && typeof post.uvt_restrictions === 'object' ? [post.uvt_restrictions] : []);
        if (restrictions.length === 0) return { eligible: true };

        if (!currentUser) {
            return { eligible: false, message: "Unable to verify eligibility.", details: "Please refresh the page and try again." };
        }

        // Build list of contexts: main profile + each other_contexts entry (Faculty|StudyType|Program|Specialization|ZI|Year|?)
        const contexts = [];
        const mainFaculty = (currentUser.faculty || '').trim();
        if (mainFaculty) {
            contexts.push({
                faculty: mainFaculty,
                study_type: (currentUser.study_type || '').trim(),
                specialization: (currentUser.specialization || '').trim(),
                study_year: (currentUser.study_year != null && currentUser.study_year !== undefined) ? String(currentUser.study_year).trim() : '',
            });
        }
        const others = Array.isArray(currentUser.other_contexts) ? currentUser.other_contexts : [];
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

        for (const restriction of restrictions) {
            if (!restriction || typeof restriction !== 'object') continue;
            const rFaculty = (restriction.faculty || '').trim().toLowerCase();
            if (!rFaculty) continue;

            for (const ctx of contexts) {
                if (normalizeFaculty(ctx.faculty) !== normalizeFaculty(rFaculty)) continue;

                if (type === 'team') {
                    const rStudyType = (restriction.study_type || '').trim().toLowerCase();
                    if (rStudyType && normalizeFaculty(ctx.study_type) !== normalizeFaculty(rStudyType)) continue;
                }

                const allowedSpecs = (restriction.specializations || []).map(s => String(s).trim().toLowerCase()).filter(Boolean);
                if (allowedSpecs.length && (!ctx.specialization || !allowedSpecs.includes(ctx.specialization.toLowerCase()))) continue;

                const allowedYears = (restriction.years || []).map(y => String(y).trim());
                if (allowedYears.length && (!ctx.study_year || !allowedYears.includes(ctx.study_year))) continue;

                return { eligible: true };
            }
        }

        const profileParts = [];
        if (currentUser.faculty) profileParts.push(`Faculty: ${currentUser.faculty}`);
        if (currentUser.other_contexts?.length) profileParts.push(`Other faculties: ${currentUser.other_contexts.length}`);
        if (currentUser.study_type) profileParts.push(`Study type: ${currentUser.study_type}`);
        if (currentUser.specialization) profileParts.push(`Specialization: ${currentUser.specialization}`);
        if (currentUser.study_year != null && currentUser.study_year !== undefined && currentUser.study_year !== '') profileParts.push(`Year: ${currentUser.study_year}`);
        const details = profileParts.length
            ? `Your profile (${profileParts.join(", ")}) does not match the eligibility requirements for this project.`
            : "Your profile does not match the eligibility requirements for this project (faculty, study type, specialization or year).";

        return {
            eligible: false,
            message: "You are not eligible for this project.",
            details
        };
    };

    const initiateApply = async (type) => {
        if (applyInProgressRef.current) return; // deja rulează o aplicare, ignoră al doilea click
        applyInProgressRef.current = true;
        setApplyButtonLoading(type);
        try {
        // Check profile complete (for team: all members) and (for UVT projects) server-side eligibility (incl. allowed_apply_emails)
        const profileCheck = await checkProfileComplete(post?.id, type);
        if (!profileCheck.is_complete) {
            applyInProgressRef.current = false;
            setApplyButtonLoading(null);
            setProfileIncompleteDialog({
                open: true,
                missingFields: profileCheck.missing_fields || [],
                incompleteMembers: profileCheck.incomplete_members || []
            });
            return;
        }
        // Backend returns can_apply_to_idea when idea_id was sent and project is UVT collective (incl. allowed_apply_emails)
        if (profileCheck.can_apply_to_idea === false) {
            setApplicationErrorDialog({
                open: true,
                message: "You are not eligible for this project.",
                details: profileCheck.can_apply_reason || ""
            });
            applyInProgressRef.current = false;
            setApplyButtonLoading(null);
            return;
        }
        if (profileCheck.can_apply_to_idea === true) {
            // Server says eligible (e.g. on allowed_apply_emails); skip client-side check
        } else {
            // Fallback: client-side eligibility when backend didn't return can_apply_to_idea (e.g. non-UVT)
            const uvtCheck = checkUvtEligibility(type);
            if (!uvtCheck.eligible) {
                setApplicationErrorDialog({
                    open: true,
                    message: uvtCheck.message || "You are not eligible for this project.",
                    details: uvtCheck.details || ""
                });
                applyInProgressRef.current = false;
                setApplyButtonLoading(null);
                return;
            }
        }

        // Select correct questions based on application type
        const questions = type === "team"
            ? (post.team_application_questions || [])
            : (post.application_questions || []);

        setPendingApplyType(type);

        let openedDialog = false;
        if (questions.length > 0) {
            setApplyDialogOpen(true);
            openedDialog = true;
            // Initialize empty answers
            const initialAnswers = {};
            questions.forEach(q => {
                initialAnswers[q.text] = "";
            });
            setApplyAnswers(initialAnswers);
        } else {
            // No questions, submit directly
            await submitApplication(type);
        }
        } finally {
            if (!openedDialog) {
                applyInProgressRef.current = false;
                setApplyButtonLoading(null);
            }
        }
    };

    const closeApplyDialog = () => {
        applyInProgressRef.current = false;
        setApplyButtonLoading(null);
        setApplyDialogOpen(false);
        setApplyAnswers({});
        setPendingApplyType(null);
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
                    <Box sx={{ mb: 3, borderRadius: 2, px: 1, py: 0.5, ...getRevisionHighlightSx(hasRevisionChange(revisionFeedback, ['nume'])) }}>
                        <Typography variant="h4" mb={1} fontWeight="bold">
                            {post.title}
                        </Typography>
                        <Typography color="text.secondary" mb={post.initiator_institution ? 1 : 0}>
                            Posted by: {post.numePrenume}
                        </Typography>
                        {post.initiator_institution && (
                            <Typography color="primary.main" fontWeight="600" sx={{ fontSize: '1rem', lineHeight: 1.2 }}>
                                {post.initiator_institution}
                            </Typography>
                        )}
                    </Box>

                    <Divider sx={{ my: 2, borderColor: "rgba(255,255,255,0.2)" }} />

                    <Box display="flex" flexDirection="column" gap={2} mb={3}>
                        <Box display="flex" justifyContent="center">
                            <Paper sx={{ p: 2, ...glassStyle, ...getRevisionHighlightSx(hasRevisionChange(revisionFeedback, ['industrie'])), display: 'flex', alignItems: 'center', gap: 1 }}>
                                {getCategoryIcon(post.domain)}
                                Category: {post.domain}
                            </Paper>
                        </Box>
                        <Box display="flex" flexWrap="wrap" gap={2} justifyContent="center">
                            <Paper sx={{ p: 2, ...glassStyle }}>Accepted participants: {individuals}</Paper>
                            {!hasParentCall(post) && (
                                <Paper sx={{ p: 2, ...glassStyle }}>Team Applicants: {teams}</Paper>
                            )}
                            <Paper sx={{ p: 2, ...glassStyle, ...getRevisionHighlightSx(hasRevisionChange(revisionFeedback, ['nr_max_de_utilizatori'])) }}>Needed participants: {post.size}</Paper>
                        </Box>
                    </Box>

                    {/* UVT Restrictions Display (when project has specific faculty/specialization/year restrictions) */}
                    {hasParentCall(post) && (() => {
                        const restrictions = Array.isArray(post.uvt_restrictions) ? post.uvt_restrictions : (post.uvt_restrictions && typeof post.uvt_restrictions === 'object' ? [post.uvt_restrictions] : []);
                        const hasRestrictions = restrictions.length > 0;
                        if (!hasRestrictions) return null;
                        return (
                            <Box sx={{ mb: 3, p: 2, bgcolor: 'rgba(33, 150, 243, 0.1)', borderRadius: 2, border: '1px solid rgba(33, 150, 243, 0.3)', textAlign: 'left', ...getRevisionHighlightSx(hasRevisionChange(revisionFeedback, ['uvt_restrictions', 'selected_learning_outcomes'])) }}>
                                <Typography variant="subtitle1" fontWeight="bold" color="primary.light" mb={1} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <School sx={{ fontSize: 20 }} />
                                    Eligibility Requirements
                                </Typography>
                                <Typography variant="body2" color="rgba(255,255,255,0.8)" mb={2}>
                                    This project is exclusively available for students from:
                                </Typography>
                                {restrictions.map((res, idx) => res && typeof res === 'object' && (
                                    <Box key={idx} sx={{ mb: 1.5, ml: 1 }}>
                                        <Typography variant="body2" fontWeight="bold" color="white">
                                            • {getFacultyLabel(res.faculty)}
                                            {res.study_type && (
                                                <Typography component="span" variant="caption" sx={{ ml: 0.5, color: 'text.secondary' }}>
                                                    ({res.study_type})
                                                </Typography>
                                            )}
                                        </Typography>
                                        {res.specializations && res.specializations.length > 0 ? (
                                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 2, mt: 0.5 }}>
                                                Specializations: {res.specializations.map(s => getSpecLabel(res.faculty, s)).join(", ")}
                                            </Typography>
                                        ) : (
                                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 2, mt: 0.5, fontStyle: 'italic' }}>
                                                Open to all specializations
                                            </Typography>
                                        )}
                                        {res.years && res.years.length > 0 && (
                                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 2, mt: 0.5 }}>
                                                Years: {res.years.map(y => `Year ${y}`).join(", ")}
                                            </Typography>
                                        )}
                                    </Box>
                                ))}
                            </Box>
                        );
                    })()}
                    {/* Parent call without project-level restrictions: reflect the call-level eligibility */}
                    {hasParentCall(post) && (!post.uvt_restrictions || (Array.isArray(post.uvt_restrictions) && post.uvt_restrictions.length === 0)) && (
                        <Box sx={{ mb: 3, p: 2, bgcolor: 'rgba(33, 150, 243, 0.1)', borderRadius: 2, border: '1px solid rgba(33, 150, 243, 0.3)', textAlign: 'left' }}>
                            <Typography variant="subtitle1" fontWeight="bold" color="primary.light" mb={1} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <School sx={{ fontSize: 20 }} />
                                Eligibility
                            </Typography>
                            {(() => {
                                const categoryFaculty = (post.uvt_category_details?.restriction_faculty || '').trim();
                                if (!categoryFaculty) {
                                    return (
                                        <Typography variant="body2" color="rgba(255,255,255,0.9)">
                                            This project has no eligibility restrictions.
                                        </Typography>
                                    );
                                }
                                if (categoryFaculty.toUpperCase() === 'ALL_UVT') {
                                    return (
                                        <Typography variant="body2" color="rgba(255,255,255,0.9)">
                                            This project is open to all UVT students, regardless of specialization or year.
                                        </Typography>
                                    );
                                }
                                return (
                                    <Typography variant="body2" color="rgba(255,255,255,0.9)">
                                        This project follows the parent call restriction for {getFacultyLabel(categoryFaculty)}.
                                    </Typography>
                                );
                            })()}
                        </Box>
                    )}

                    <Divider sx={{ my: 2, borderColor: "rgba(255,255,255,0.2)" }} />

                    <Typography variant="h6" mb={2} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <CalendarToday sx={{ color: '#2196f3', fontSize: 20 }} />
                        Timeline
                    </Typography>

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
                                    bgcolor: '#024A76',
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
                                {milestonesList.map((milestone, idx) => {
                                    if (!milestone || typeof milestone !== "object" || milestone.date == null) return null;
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
                        {milestonesList.length > 0 && (
                            <Box sx={{ mt: 3, ...getRevisionHighlightSx(hasRevisionChange(revisionFeedback, ['milestones'])) }}>
                                <Typography variant="subtitle2" mb={1} textAlign="center" color="rgba(255,255,255,0.8)">
                                    <Place sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 16, color: '#ff9800' }} />
                                    Key Milestones
                                </Typography>
                                <Box display="flex" flexWrap="wrap" gap={1.5} justifyContent="center">
                                    {milestonesList.filter(m => m && typeof m === "object").map((milestone, idx) => (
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
                            ...getRevisionHighlightSx(hasRevisionChange(revisionFeedback, ['descriere'])),
                            textAlign: 'left'
                        }}
                    >
                        {post.description ? renderFormattedHTML(post.description) : "No description provided."}
                    </Box>

                    <Box sx={getRevisionHighlightSx(hasRevisionChange(revisionFeedback, ['leadership_acknowledged', 'initiator_resources', 'university_resources']))}>
                        <LeadershipResourcesSummary
                            leadershipAcknowledged={Boolean(post.leadership_acknowledged)}
                            initiatorResources={post.initiator_resources}
                            universityResources={post.university_resources}
                        />
                    </Box>

                    {post.contact_persons && post.contact_persons.length > 0 && (
                        <>
                            <Typography variant="h6" fontWeight="bold" mb={1.5} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, mt: 3 }}>
                                <Person sx={{ fontSize: 20, color: '#2196f3' }} />
                                Contact Person(s)
                            </Typography>
                            <Box display="flex" flexDirection="column" alignItems="center" gap={1} mb={3} maxWidth={500} mx="auto" sx={getRevisionHighlightSx(hasRevisionChange(revisionFeedback, ['contact_persons']))}>
                                {post.contact_persons.map((cp, idx) => (
                                    <Paper
                                        key={idx}
                                        sx={{
                                            py: 1.5,
                                            px: 2.5,
                                            width: '100%',
                                            maxWidth: 520,
                                            ...glassStyle,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: 1,
                                        }}
                                    >
                                        <Person sx={{ fontSize: 18, color: 'rgba(255,255,255,0.8)', flexShrink: 0 }} />
                                        <Typography component="span" fontSize="1rem" fontWeight={500} sx={{ flexShrink: 0 }}>
                                            {cp.name || '—'}
                                        </Typography>
                                        {cp.email && (
                                            <>
                                                <Email sx={{ fontSize: 16, color: 'rgba(255,255,255,0.6)', flexShrink: 0 }} />
                                                <Typography component="span" fontSize="0.9rem" color="rgba(255,255,255,0.85)" sx={{ wordBreak: 'break-all' }}>
                                                    {cp.email}
                                                </Typography>
                                            </>
                                        )}
                                    </Paper>
                                ))}
                            </Box>
                        </>
                    )}

                    <Divider sx={{ width: "60%", mx: "auto", my: 3 }} />

                    {post.documents?.length > 0 ? (
                        <Box display="flex" flexWrap="wrap" gap={2} justifyContent="center" mt={2} sx={getRevisionHighlightSx(hasRevisionChange(revisionFeedback, ['documents']))}>
                            {post.documents.map((docPath, index) => (
                                <Button
                                    key={index}
                                    variant="contained"
                                    color="primary"
                                    endIcon={<Description />}
                                    onClick={() => window.open(`${BASE_URL}/media/${docPath}`, "_blank")}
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

                    {/* Edit and Delete: initiator (username), delegate who posted (actual_poster_username), or admin */}
                    {currentUser && (post.username === currentUser.username || post.actual_poster_username === currentUser.username || canEditAnyPost) && (
                            <Box mt={4}>

                            {/* Revision requested banner — visible only to the owner/delegate */}
                            {post.revision_requested && canReviewRevision && (
                                (() => {
                                    return (
                                <Box
                                    sx={{
                                        mb: 3,
                                        p: 2.5,
                                        borderRadius: 2,
                                        bgcolor: 'rgba(33,150,243,0.12)',
                                        border: '1px solid rgba(33,150,243,0.35)',
                                    }}
                                >
                                    <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#90caf9', mb: 0.5 }}>
                                        Changes requested by the call owner
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)', mb: post.revision_note ? 1.5 : 0 }}>
                                        The call owner reviewed your challenge and suggested changes before it can be published.
                                        Please review the edits below, make any additional adjustments, and resubmit.
                                    </Typography>
                                    {revisionFeedback.mentions.length > 0 && (
                                        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1.25 }}>
                                            {revisionFeedback.mentions.map((mention) => (
                                                <Paper key={mention} sx={{ px: 1.1, py: 0.5, borderRadius: 999, bgcolor: 'rgba(255,255,255,0.08)', color: '#fff3e0', border: '1px solid rgba(255,183,77,0.35)' }}>
                                                    <Typography variant="caption" fontWeight={700}>{mention}</Typography>
                                                </Paper>
                                            ))}
                                        </Stack>
                                    )}
                                    {revisionFeedback.comment && (
                                        <Box sx={{ mt: 1.5, p: 1.5, borderRadius: 1.5, bgcolor: 'rgba(0,0,0,0.22)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', display: 'block', mb: 0.35 }}>
                                                Comment from the call owner
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: '#fff', whiteSpace: 'pre-wrap' }}>
                                                {revisionFeedback.comment}
                                            </Typography>
                                        </Box>
                                    )}
                                    {revisionFeedback.changes.length > 0 && (
                                        <Box sx={{ mt: 1, p: 1.5, borderRadius: 1.5, bgcolor: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', display: 'block', mb: 0.35 }}>
                                                Highlighted edits from review
                                            </Typography>
                                            <Stack spacing={1} sx={{ mt: 1 }}>
                                                {revisionFeedback.changes.map((change, index) => (
                                                    <Box key={`${change.field}-${index}`} sx={{ p: 1.1, borderRadius: 1.25, bgcolor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                                        <Typography variant="body2" sx={{ color: '#fff', fontWeight: 700, mb: 0.5 }}>
                                                            {change.label || change.field}
                                                        </Typography>
                                                        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)', display: 'block' }}>
                                                            Before: {formatRevisionValue(change.before)}
                                                        </Typography>
                                                        <Typography variant="caption" sx={{ color: '#ffecb3', display: 'block', mt: 0.35 }}>
                                                            After: {formatRevisionValue(change.after)}
                                                        </Typography>
                                                    </Box>
                                                ))}
                                            </Stack>
                                        </Box>
                                    )}
                                    <Button
                                        variant="contained"
                                        startIcon={<Edit />}
                                        onClick={() => setEditDialogOpen(true)}
                                        sx={{ mt: 2, textTransform: 'none', bgcolor: '#1976d2', '&:hover': { bgcolor: '#1565c0' } }}
                                    >
                                        Edit &amp; resubmit
                                    </Button>
                                </Box>
                                    );
                                })()
                            )}

                            <Box display="flex" justifyContent="center" gap={2}>
                            <Button
                                variant="contained"
                                color="primary"
                                startIcon={<Edit />}
                                onClick={() => setEditDialogOpen(true)}
                                sx={{
                                    bgcolor: 'primary.main',
                                    '&:hover': { bgcolor: 'primary.dark' }
                                }}
                            >
                                Edit Project
                            </Button>
                            <Button
                                variant="contained"
                                color="error"
                                startIcon={<Delete />}
                                onClick={handleRequestDeleteProject}
                                sx={{
                                    bgcolor: 'rgba(211, 47, 47, 0.9)',
                                    '&:hover': { bgcolor: '#d32f2f' }
                                }}
                            >
                                Delete Project
                            </Button>
                        </Box>
                            </Box>
                        )}

                    {/* Edit Project Dialog */}
                    <Dialog
                        open={editDialogOpen}
                        onClose={() => setEditDialogOpen(false)}
                        fullWidth
                        maxWidth={false}
                        PaperProps={{
                            sx: {
                                width: { xs: "100vw", sm: "1000px" },
                                height: { xs: "100vh", sm: "650px" },
                                borderRadius: { xs: 0, sm: 3 },
                                background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.97) 0%, rgba(15, 23, 42, 0.97) 100%)',
                                backdropFilter: 'blur(10px)',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)'
                            }
                        }}
                    >
                        <IconButton
                            onClick={() => setEditDialogOpen(false)}
                            sx={{
                                position: 'absolute',
                                top: { xs: 38, sm: 8 },
                                right: 24,
                                bgcolor: "#b91c1c",
                                color: "white",
                                padding: "4px",
                                minWidth: "28px",
                                width: "32px", height: "32px",
                                zIndex: 1000,
                                "&:hover": { bgcolor: "#991b1b" },
                            }}
                        >
                            <Cancel sx={{ fontSize: 18 }} />
                        </IconButton>

                        <EditProjectWizard
                            project={post}
                            onClose={() => setEditDialogOpen(false)}
                            onUpdateSuccess={(updated) => {
                                setUpdatedPostAfterEdit(updated?.post ?? null);
                                setEditDialogOpen(false);
                                setSuccessDialogOpen(true);
                            }}
                        />
                    </Dialog>

                    {/* Delete Project – email code confirmation */}
                    <Dialog open={deleteDialogOpen} onClose={() => { setDeleteDialogOpen(false); setDeleteCodeSent(false); setDeleteCode(''); }}>
                        <DialogTitle>Delete Project</DialogTitle>
                        <DialogContent>
                            {!deleteCodeSent ? (
                                <>
                                    <Typography sx={{ mb: 2 }}>A confirmation code will be sent to your email. Click the button below to receive it.</Typography>
                                    <Button
                                        color="error"
                                        variant="contained"
                                        onClick={handleSendDeleteCode}
                                        disabled={deleteLoading}
                                        startIcon={deleteLoading ? <CircularProgress size={18} color="inherit" /> : null}
                                        sx={{
                                            minWidth: 200,
                                            ...(deleteLoading && {
                                                bgcolor: 'error.main',
                                                color: 'error.contrastText',
                                                '&.Mui-disabled': {
                                                    bgcolor: 'error.main',
                                                    color: 'error.contrastText',
                                                    opacity: 0.9,
                                                },
                                            }),
                                        }}
                                    >
                                        {deleteLoading ? 'Sending...' : 'Send code to my email'}
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Typography sx={{ mb: 2 }}>Enter the 6-digit code sent to your email:</Typography>
                                    <TextField
                                        fullWidth
                                        label="Confirmation code"
                                        value={deleteCode}
                                        onChange={(e) => setDeleteCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        inputProps={{ maxLength: 6 }}
                                    />
                                </>
                            )}
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => { setDeleteDialogOpen(false); setDeleteCodeSent(false); setDeleteCode(''); }}>Cancel</Button>
                            {deleteCodeSent && (
                                <Button
                                color="error"
                                variant="contained"
                                onClick={handleConfirmDeleteProject}
                                disabled={deleteLoading || deleteCode.length !== 6}
                                startIcon={deleteLoading ? <CircularProgress size={18} color="inherit" /> : null}
                                sx={{
                                    minWidth: 160,
                                    ...(deleteLoading && {
                                        bgcolor: 'error.main',
                                        color: 'error.contrastText',
                                        '&.Mui-disabled': {
                                            bgcolor: 'error.main',
                                            color: 'error.contrastText',
                                            opacity: 0.9,
                                        },
                                    }),
                                }}
                            >
                                {deleteLoading ? 'Deleting...' : 'Confirm delete'}
                            </Button>
                            )}
                        </DialogActions>
                    </Dialog>
                </Box>
            )}

            {activeTab === "members" && (
                <Box sx={{ mt: 1 }}>
                    <Typography variant="h4" mb={1}>Apply for this project</Typography>

                    {isInitiatorOnUvtCollective && !initiatorCanApplyToThisUvt && (
                        <Paper sx={{ p: 2, bgcolor: 'rgba(255, 152, 0, 0.12)', border: '1px solid rgba(255, 152, 0, 0.5)', mb: 3 }}>
                            <Typography color="text.secondary" fontWeight="bold" textAlign="center">
                                Initiators cannot apply to calls. You can apply to normal projects from the Home page.
                            </Typography>
                        </Paper>
                    )}

                    {isOwnerAndInitiator && (
                        <Paper sx={{ p: 2, bgcolor: 'rgba(255, 152, 0, 0.12)', border: '1px solid rgba(255, 152, 0, 0.5)', mb: 3 }}>
                            <Typography color="text.secondary" fontWeight="bold" textAlign="center">
                                You cannot apply to your own project as an initiator.
                            </Typography>
                        </Paper>
                    )}

                    {isApplicationClosed && (!isInitiatorOnUvtCollective || initiatorCanApplyToThisUvt) && !isOwnerAndInitiator && (
                        <Paper sx={{ p: 2, bgcolor: 'rgba(211, 47, 47, 0.1)', border: '1px solid #ef5350', mb: 3 }}>
                            <Typography color="error" fontWeight="bold" textAlign="center">
                                Applications for this project are closed (Deadline: {applicationDeadline})
                            </Typography>
                        </Paper>
                    )}

                    {initiatorCanApplyToThisUvt && (
                        <Paper sx={{ p: 2, bgcolor: 'rgba(76, 175, 80, 0.12)', border: '1px solid rgba(76, 175, 80, 0.5)', mb: 2 }}>
                            <Typography color="text.secondary" fontWeight="bold" textAlign="center">
                                You can apply because your academic profile matches this project.
                            </Typography>
                        </Paper>
                    )}

                    {/* GDPR consent – shown only before applying; hidden once user has applied or when confirm limit reached */}
                    {canApplyToProjects && !hasAnyActiveApplication && !confirmLimitReached && (!isInitiatorOnUvtCollective || initiatorCanApplyToThisUvt) && !isOwnerAndInitiator && (
                        <Paper sx={{ p: 2, mb: 2, bgcolor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 2 }}>
                            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', fontStyle: 'italic', textAlign: 'center' }}>
                                By applying, you consent to the processing of your personal data in accordance with GDPR and to its transmission to the project initiator for the purpose of participating in this project.
                            </Typography>
                        </Paper>
                    )}

                    {canApplyToProjects && (!isInitiatorOnUvtCollective || initiatorCanApplyToThisUvt) && !isOwnerAndInitiator && (
                    <Box
                        display="flex"
                        flexDirection={{ xs: "column", sm: "row" }}
                        justifyContent="center"
                        alignItems="stretch"
                        gap={2}
                        mt={2}
                    >
                        {allowIndividualApply && (
                            <Button
                                fullWidth
                                variant="contained"
                                color="success"
                                disabled={isFull || hasActiveIndividualApplication || hasActiveTeamApplication || confirmLimitReached || hasExpiredAcceptedOffer || applicationStatus.loading || isApplicationClosed || !!applyButtonLoading}
                                onClick={() => initiateApply("individual")}
                                sx={{
                                    whiteSpace: "normal",
                                    textAlign: "center",
                                    px: 2,
                                    py: 1,
                                    minWidth: 120,
                                }}
                            >
                                {applyButtonLoading === 'individual' ? (
                                    <>
                                        <CircularProgress size={18} sx={{ color: 'inherit', mr: 1 }} />
                                        Processing…
                                    </>
                                ) : hasActiveIndividualApplication ? (
                                    <>
                                        <CheckCircleOutline sx={{ mr: 1, verticalAlign: 'middle', color: '#4caf50' }} />
                                        ALREADY APPLIED
                                    </>
                                ) : confirmLimitReached ? (
                                    <>
                                        <CheckCircleOutline sx={{ mr: 1, verticalAlign: 'middle', opacity: 0.7 }} />
                                        LIMIT REACHED
                                    </>
                                ) : hasExpiredAcceptedOffer ? (
                                    <>
                                        <CheckCircleOutline sx={{ mr: 1, verticalAlign: 'middle', opacity: 0.7 }} />
                                        APPLY (expired offer pending)
                                    </>
                                ) : "APPLY INDIVIDUALLY"}
                            </Button>
                        )}
                        {allowTeamApply && (
                            <Button
                                fullWidth
                                variant="contained"
                                color="info"
                                disabled={
                                    isFull ||
                                    !userTeamStatus.has_team ||
                                    !userTeamStatus.is_leader ||
                                    hasAnyActiveApplication ||
                                    confirmLimitReached ||
                                    hasExpiredAcceptedOffer ||
                                    applicationStatus.loading ||
                                    isApplicationClosed ||
                                    !!applyButtonLoading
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
                                {applyButtonLoading === 'team' ? (
                                    <>
                                        <CircularProgress size={18} sx={{ color: 'inherit', mr: 1 }} />
                                        Processing…
                                    </>
                                ) : hasActiveTeamApplication
                                    ? (
                                        <>
                                            <CheckCircleOutline sx={{ mr: 1, verticalAlign: 'middle', color: '#4caf50' }} />
                                            TEAM APPLIED
                                        </>
                                    )
                                    : confirmLimitReached
                                        ? "LIMIT REACHED"
                                        : hasExpiredAcceptedOffer
                                            ? "APPLY (expired offer pending)"
                                            : loadingTeamStatus
                                                ? "Loading..."
                                                : !userTeamStatus.has_team
                                                    ? "APPLY AS A TEAM (no team)"
                                                    : !userTeamStatus.is_leader
                                                        ? "ONLY LEADER CAN APPLY"
                                                        : `APPLY AS TEAM: ${userTeamStatus.team_name}`}
                            </Button>
                        )}
                    </Box>
                    )}

                    {hasExpiredAcceptedOffer && !hasActiveIndividualApplication && !hasActiveTeamApplication && (
                        <Box mt={1.5} textAlign="center">
                            <Typography variant="body2" color="warning.main" sx={{ fontWeight: 500 }}>
                                You have an accepted offer whose response time has expired. Your application will be withdrawn automatically shortly. You cannot apply to other projects until then.
                            </Typography>
                        </Box>
                    )}

                    {confirmLimitReached && (
                        <Box mt={1.5} textAlign="center">
                            <Typography variant="body2" color="warning.main" sx={{ fontWeight: 500 }}>
                                You have reached the maximum number of projects you can confirm in this category ({applicationStatus.category_max_confirm_acceptance}). You cannot apply to more projects here.
                            </Typography>
                        </Box>
                    )}

                    {/* Message when user previously withdrew/rejected and has NO active application – then they can apply again (hidden when confirm limit reached) */}
                    {!confirmLimitReached && !hasActiveIndividualApplication && !hasActiveTeamApplication && (applicationStatus.individual_application_status === 'withdrawn' || applicationStatus.individual_application_status === 'rejected' || applicationStatus.team_application_status === 'withdrawn' || applicationStatus.team_application_status === 'rejected') && (
                        <Box mt={2} textAlign="center">
                            <Typography variant="body2" color="info.main" sx={{ fontStyle: 'italic' }}>
                                Your previous application was withdrawn. You can apply again below if the period and category limits allow it.
                            </Typography>
                        </Box>
                    )}

                    {hasActiveIndividualApplication && (
                        <Box mt={2} textAlign="center">
                            <Typography color="info.main" fontWeight="bold">
                                <CheckCircleOutline sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#4caf50' }} />
                                {applicationStatus.individual_application_status === 'accepted'
                                    ? "You have been accepted! Confirm or refuse this offer within the deadline."
                                    : applicationStatus.individual_application_status === 'confirmed'
                                        ? "You have confirmed your acceptance to this project."
                                        : "You have already applied individually to this project!"}
                            </Typography>
                            {applicationStatus.individual_application_status === 'accepted' && (
                                <>
                                    {individualDeadlineExpired ? (
                                        <Typography variant="body2" sx={{ mt: 1, color: 'warning.main', fontWeight: 500 }}>
                                            Response time expired. Your application will be withdrawn automatically shortly. You cannot apply to other projects until then.
                                        </Typography>
                                    ) : (
                                        <>
                                            {(post.remaining_seconds != null || applicationStatus.remaining_seconds != null) && (
                                                <Typography variant="body2" sx={{ mt: 1, color: 'rgba(255,255,255,0.85)' }}>
                                                    Time left to confirm: {(() => {
                                                        const sec = individualRemainingSeconds;
                                                        const h = Math.floor(sec / 3600);
                                                        const m = Math.floor((sec % 3600) / 60);
                                                        return h > 0 ? `${h}h ${m}m` : `${m}m`;
                                                    })()}
                                                </Typography>
                                            )}
                                            <Box sx={{ mt: 1, display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
                                                <Button
                                                    variant="contained"
                                                    color="success"
                                                    size="small"
                                                    onClick={() => setConfirmAcceptanceDialog({
                                                        open: true,
                                                        type: "individual",
                                                        onConfirm: async () => {
                                                            try {
                                                                await axios.post(`${API_BASE}/applications/posts/${post.id}/confirm-acceptance/`, {}, { headers: { Authorization: `Bearer ${token}` } });
                                                                setWithdrawResultDialog({ open: true, success: true, message: "Acceptance confirmed. This action is irreversible." });
                                                                checkApplicationStatus();
                                                                if (onApplySuccess) onApplySuccess();
                                                            } catch (err) {
                                                                setWithdrawResultDialog({ open: true, success: false, message: err.response?.data?.error || "Error confirming." });
                                                            }
                                                            setConfirmAcceptanceDialog({ open: false, type: null, onConfirm: null });
                                                        }
                                                    })
                                                }>
                                                    Confirm Acceptance
                                                </Button>
                                                <Button
                                                    variant="outlined"
                                                    color="warning"
                                                    size="small"
                                                    onClick={() => setRefuseAcceptanceDialog({
                                                        open: true,
                                                        type: "individual",
                                                        onConfirm: async () => {
                                                            try {
                                                                await axios.post(`${API_BASE}/applications/posts/${post.id}/refuse-acceptance/`, {}, { headers: { Authorization: `Bearer ${token}` } });
                                                                setWithdrawResultDialog({ open: true, success: true, message: "Offer refused. You can apply to other projects within the category limit." });
                                                                checkApplicationStatus();
                                                                if (onApplySuccess) onApplySuccess();
                                                            } catch (err) {
                                                                setWithdrawResultDialog({ open: true, success: false, message: err.response?.data?.error || "Error refusing." });
                                                            }
                                                            setRefuseAcceptanceDialog({ open: false, type: null, onConfirm: null });
                                                        }
                                                    })
                                                }>
                                                    Refuse Offer
                                                </Button>
                                            </Box>
                                        </>
                                    )}
                                </>
                            )}
                            {applicationStatus.individual_application_status === 'pending' && (
                                <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    sx={{ mt: 1 }}
                                    onClick={() => {
                                        setWithdrawConfirmDialog({
                                            open: true,
                                            type: "individual",
                                            onConfirm: async () => {
                                                try {
                                                    await axios.delete(`${API_BASE}/applications/posts/${post.id}/withdraw/`, { headers: { Authorization: `Bearer ${token}` } });
                                                    await checkApplicationStatus();
                                                    if (onApplySuccess) onApplySuccess();
                                                    setWithdrawResultDialog({ open: true, success: true, message: "Your application has been withdrawn successfully! You can apply again if the period and limits allow." });
                                                } catch (err) {
                                                    setWithdrawResultDialog({ open: true, success: false, message: err.response?.data?.error || "Error withdrawing application." });
                                                }
                                                setWithdrawConfirmDialog({ open: false, type: null, onConfirm: null });
                                            }
                                        });
                                    }}
                                >
                                    <Delete sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#f44336' }} />
                                    Withdraw Application
                                </Button>
                            )}
                        </Box>
                    )}

                    {hasActiveTeamApplication && (
                        <Box mt={2} textAlign="center">
                            <Typography color="info.main" fontWeight="bold">
                                <CheckCircleOutline sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#4caf50' }} />
                                {applicationStatus.team_application_status === 'accepted'
                                    ? "Your team has been accepted! Confirm or refuse this offer within the deadline."
                                    : applicationStatus.team_application_status === 'confirmed'
                                        ? "Your team has confirmed acceptance to this project."
                                        : "Your team has already applied to this project!"}
                            </Typography>
                            {userTeamStatus.is_leader && applicationStatus.team_application_status === 'accepted' && (
                                <>
                                    {teamDeadlineExpired ? (
                                        <Typography variant="body2" sx={{ mt: 1, color: 'warning.main', fontWeight: 500 }}>
                                            Response time expired. Your team's application will be withdrawn automatically shortly. You cannot apply to other projects until then.
                                        </Typography>
                                    ) : (
                                        <>
                                            {(post.remaining_seconds != null || applicationStatus.team_remaining_seconds != null) && (
                                                <Typography variant="body2" sx={{ mt: 1, color: 'rgba(255,255,255,0.85)' }}>
                                                    Time left to confirm: {(() => {
                                                        const sec = teamRemainingSeconds;
                                                        const h = Math.floor(sec / 3600);
                                                        const m = Math.floor((sec % 3600) / 60);
                                                        return h > 0 ? `${h}h ${m}m` : `${m}m`;
                                                    })()}
                                                </Typography>
                                            )}
                                            <Box sx={{ mt: 1, display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
                                                <Button variant="contained" color="success" size="small" onClick={() => setConfirmAcceptanceDialog({
                                                    open: true, type: "team",
                                                    onConfirm: async () => {
                                                        try {
                                                            await axios.post(`${API_BASE}/applications/posts/${post.id}/confirm-acceptance-team/`, {}, { headers: { Authorization: `Bearer ${token}` } });
                                                            setWithdrawResultDialog({ open: true, success: true, message: "Team acceptance confirmed. This action is irreversible." });
                                                            checkApplicationStatus();
                                                            if (onApplySuccess) onApplySuccess();
                                                        } catch (err) {
                                                            setWithdrawResultDialog({ open: true, success: false, message: err.response?.data?.error || "Error confirming." });
                                                        }
                                                        setConfirmAcceptanceDialog({ open: false, type: null, onConfirm: null });
                                                    }
                                                })}>Confirm Acceptance</Button>
                                                <Button variant="outlined" color="warning" size="small" onClick={() => setRefuseAcceptanceDialog({
                                                    open: true, type: "team",
                                                    onConfirm: async () => {
                                                        try {
                                                            await axios.post(`${API_BASE}/applications/posts/${post.id}/refuse-acceptance-team/`, {}, { headers: { Authorization: `Bearer ${token}` } });
                                                            setWithdrawResultDialog({ open: true, success: true, message: "Offer refused. Your team can apply to other projects within the category limit." });
                                                            checkApplicationStatus();
                                                            if (onApplySuccess) onApplySuccess();
                                                        } catch (err) {
                                                            setWithdrawResultDialog({ open: true, success: false, message: err.response?.data?.error || "Error refusing." });
                                                        }
                                                        setRefuseAcceptanceDialog({ open: false, type: null, onConfirm: null });
                                                    }
                                                })}>Refuse Offer</Button>
                                            </Box>
                                        </>
                                    )}
                                </>
                            )}
                            {userTeamStatus.is_leader && applicationStatus.team_application_status === 'pending' && (
                                <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    sx={{ mt: 1 }}
                                    onClick={() => {
                                        setWithdrawConfirmDialog({
                                            open: true,
                                            type: "team",
                                            onConfirm: async () => {
                                                try {
                                                    await axios.delete(`${API_BASE}/applications/posts/${post.id}/withdraw-team/`, { headers: { Authorization: `Bearer ${token}` } });
                                                    await checkApplicationStatus();
                                                    if (onApplySuccess) onApplySuccess();
                                                    setWithdrawResultDialog({ open: true, success: true, message: "Team application has been withdrawn successfully! You can apply again if the period and limits allow." });
                                                } catch (err) {
                                                    setWithdrawResultDialog({ open: true, success: false, message: err.response?.data?.error || "Error withdrawing application." });
                                                }
                                                setWithdrawConfirmDialog({ open: false, type: null, onConfirm: null });
                                            }
                                        });
                                    }}
                                >
                                    <Delete sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#f44336' }} />
                                    Withdraw Team Application
                                </Button>
                            )}
                        </Box>
                    )}

                    {canOpenProjectFeedback && (
                        <Box
                            mt={2.5}
                            sx={{
                                border: '1px solid rgba(51,167,73,0.28)',
                                background: 'linear-gradient(135deg, rgba(12, 34, 24, 0.92) 0%, rgba(9, 20, 18, 0.92) 100%)',
                                borderRadius: 2,
                                p: 2,
                                textAlign: 'center',
                            }}
                        >
                            <Typography sx={{ color: '#d7f7df', fontWeight: 700 }}>
                                The active project period has ended.
                            </Typography>
                            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.78)', mt: 0.75, maxWidth: 520, mx: 'auto' }}>
                                Please complete the feedback form so the project results and mentoring experience are stored for follow-up reporting.
                            </Typography>
                            <Button
                                variant="contained"
                                onClick={openFeedbackDialog}
                                sx={{
                                    mt: 1.5,
                                    bgcolor: '#33A749',
                                    '&:hover': { bgcolor: '#2d8f3f' },
                                }}
                            >
                                {feedbackDialog.submitted ? 'View Submitted Feedback' : 'Open Feedback Form'}
                            </Button>
                        </Box>
                    )}

                    {allowTeamApply && !userTeamStatus.has_team && !loadingTeamStatus && !hasAnyActiveApplication && (
                        <Typography mt={2} color="warning.main" textAlign="center">
                            <Lightbulb sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#ffc107' }} />
                            You are not part of a team. Create or join a team to apply as a team!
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
                    <Stack direction="row" flexWrap="wrap" alignItems="center" justifyContent="center" gap={1} sx={{ mb: 2 }}>
                        <Typography variant="body2" color="text.secondary" component="span">Show:</Typography>
                        <ToggleButtonGroup
                            value={participantsStatusFilter}
                            exclusive
                            onChange={(e, v) => v != null && setParticipantsStatusFilter(v)}
                            size="small"
                        >
                            {STATUS_FILTER_OPTIONS.map(opt => (
                                <ToggleButton key={opt.value} value={opt.value} aria-label={opt.label}>
                                    {opt.label}
                                </ToggleButton>
                            ))}
                        </ToggleButtonGroup>
                        <Button
                            variant="outlined"
                            startIcon={<FileDownload />}
                            onClick={() => setExportDialogOpen(true)}
                            disabled={exportExcelLoading}
                            sx={{ borderColor: '#4caf50', color: '#4caf50', '&:hover': { borderColor: '#66bb6a', bgcolor: 'rgba(76, 175, 80, 0.08)' }, '&.Mui-disabled': { color: 'rgba(76, 175, 80, 0.6)', borderColor: 'rgba(76, 175, 80, 0.4)' } }}
                        >
                            {exportExcelLoading ? 'Downloading...' : 'Export Excel'}
                        </Button>
                    </Stack>

                    <Dialog
                        open={historyDialogOpen}
                        onClose={() => { setHistoryDialogOpen(false); setSelectedHistoryApplicant(null); }}
                        maxWidth="md"
                        fullWidth
                    >
                        <DialogTitle>
                            {selectedHistoryApplicant
                                ? `Application history – ${selectedHistoryApplicant.account_label || 'Applicant'}`
                                : 'Application history'}
                        </DialogTitle>
                        <DialogContent>
                            {historyLoading ? (
                                <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                                    <CircularProgress />
                                </Box>
                            ) : (() => {
                                const filtered = selectedHistoryApplicant
                                    ? applicationHistory.filter(
                                        (a) => a.application_type === selectedHistoryApplicant.application_type && a.account_id === selectedHistoryApplicant.account_id
                                    )
                                    : applicationHistory;
                                if (filtered.length === 0) {
                                    return (
                                        <Typography color="text.secondary">
                                            {selectedHistoryApplicant ? 'No history for this applicant yet.' : 'No history yet for this project.'}
                                        </Typography>
                                    );
                                }
                                return (
                                    <Stack spacing={2} sx={{ mt: 1 }}>
                                        {filtered.map((applicant, idx) => (
                                            <Paper key={`${applicant.application_type}-${applicant.account_id}-${idx}`} variant="outlined" sx={{ p: 2 }}>
                                                {!selectedHistoryApplicant && (
                                                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1 }}>
                                                        {applicant.account_label || '—'}
                                                        <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                                                            ({applicant.application_type === 'team' ? 'Team' : 'Individual'})
                                                        </Typography>
                                                    </Typography>
                                                )}
                                                <TableContainer>
                                                    <Table size="small">
                                                        <TableHead>
                                                            <TableRow>
                                                                <TableCell sx={{ fontWeight: 600 }}>Date & time</TableCell>
                                                                <TableCell sx={{ fontWeight: 600 }}>Event</TableCell>
                                                            </TableRow>
                                                        </TableHead>
                                                        <TableBody>
                                                            {(applicant.events || []).map((ev, i) => (
                                                                <TableRow key={i}>
                                                                    <TableCell>{ev.created_at ? new Date(ev.created_at).toLocaleString() : '—'}</TableCell>
                                                                    <TableCell>{ev.event_display || ev.event}</TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                </TableContainer>
                                            </Paper>
                                        ))}
                                    </Stack>
                                );
                            })()}
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => { setHistoryDialogOpen(false); setSelectedHistoryApplicant(null); }}>Close</Button>
                        </DialogActions>
                    </Dialog>

                    <Dialog open={exportDialogOpen} onClose={() => setExportDialogOpen(false)} maxWidth="xs" fullWidth>
                        <DialogTitle>Export participants to Excel</DialogTitle>
                        <DialogContent>
                            <FormControl component="fieldset" sx={{ mt: 1, display: 'block' }}>
                                <FormLabel component="legend">Application type</FormLabel>
                                <RadioGroup row value={exportApplicationType} onChange={(e) => setExportApplicationType(e.target.value)}>
                                    <FormControlLabel value="all" control={<Radio />} label="All" />
                                    <FormControlLabel value="individual" control={<Radio />} label="Individual" />
                                    <FormControlLabel value="team" control={<Radio />} label="Team" />
                                </RadioGroup>
                            </FormControl>
                            <FormControl component="fieldset" sx={{ mt: 2, display: 'block' }}>
                                <FormLabel component="legend">Include statuses</FormLabel>
                                <Stack direction="row" flexWrap="wrap" sx={{ mt: 0.5 }}>
                                    {EXPORT_STATUS_LIST.map(s => (
                                        <FormControlLabel
                                            key={s}
                                            control={
                                                <Checkbox
                                                    checked={exportStatuses.includes(s)}
                                                    onChange={() => setExportStatuses(prev =>
                                                        prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
                                                    )}
                                                />
                                            }
                                            label={s.charAt(0).toUpperCase() + s.slice(1)}
                                        />
                                    ))}
                                </Stack>
                            </FormControl>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => setExportDialogOpen(false)}>Cancel</Button>
                            <Button variant="contained" onClick={handleExportFromDialog} disabled={exportExcelLoading} startIcon={<FileDownload />}>
                                {exportExcelLoading ? 'Exporting...' : 'Export'}
                            </Button>
                        </DialogActions>
                    </Dialog>

                    {allowIndividualApply && (
                    <>
                    <Typography variant="h4" textAlign="center" sx={{ mb: 2 }}>Individual Applicants ({filteredParticipants.length})</Typography>
                    {loadingParticipants ? (
                        <Typography>Loading...</Typography>
                    ) : filteredParticipants.length === 0 ? (
                        <Typography>{participantsStatusFilter === 'all' ? 'No individual applicants yet.' : 'No applicants match the selected status.'}</Typography>
                    ) : (
                        filteredParticipants.map((participant, index) => (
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
                                        <Typography variant="body2" color="gray">{participant.email}</Typography>
                                        <Typography variant="caption" color="lightgray">Status: {participant.status}</Typography>
                                    </Box>

                                    {/* Buttons container - stacked layout */}
                                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, minWidth: { xs: "100%", md: "auto" } }}>
                                        {/* Row 1: Decision buttons - hidden for withdrawn; disabled (not hidden) for confirmed */}
                                        {canManageParticipants && participant.status !== "withdrawn" && (
                                        <Box display="flex" gap={1} alignItems="center" justifyContent={{ xs: "stretch", md: "flex-end" }}>
                                            {decisionLoading?.type === 'individual' && decisionLoading?.id === participant.user_id ? (
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5 }}>
                                                    <CircularProgress size={22} sx={{ color: 'rgba(255,255,255,0.9)' }} />
                                                    <Typography variant="body2" color="rgba(255,255,255,0.8)">Processing…</Typography>
                                                </Box>
                                            ) : (
                                                <>
                                            <Box
                                                sx={{
                                                    flex: { xs: 1, md: "none" },
                                                    width: { md: 90 },
                                                    height: 36,
                                                    backgroundColor: (participant.status === "accepted" || participant.status === "confirmed") ? "gray" : "#2e7d32",
                                                    color: "white",
                                                    fontWeight: "bold",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    borderRadius: 1,
                                                    cursor: (participant.status === "accepted" || participant.status === "confirmed") ? "not-allowed" : "pointer",
                                                    opacity: (participant.status === "accepted" || participant.status === "confirmed") ? 0.5 : 1,
                                                    pointerEvents: (participant.status === "accepted" || participant.status === "confirmed") ? "none" : "auto",
                                                    fontSize: "0.875rem",
                                                    transition: "all 0.2s",
                                                    "&:hover": { backgroundColor: (participant.status === "accepted" || participant.status === "confirmed") ? "gray" : "#1b5e20" }
                                                }}
                                                onClick={() => (participant.status !== "confirmed" && participant.status !== "accepted") && handleDecision(participant.user_id, "accept")}
                                            >
                                                <CheckCircle sx={{ mr: 0.5, verticalAlign: 'middle', color: '#4caf50' }} />
                                                Accept
                                            </Box>
                                            <Box
                                                sx={{
                                                    flex: { xs: 1, md: "none" },
                                                    width: { md: 90 },
                                                    height: 36,
                                                    backgroundColor: (participant.status === "rejected" || participant.status === "confirmed") ? "gray" : "#c62828",
                                                    color: "white",
                                                    fontWeight: "bold",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    borderRadius: 1,
                                                    cursor: (participant.status === "rejected" || participant.status === "confirmed") ? "not-allowed" : "pointer",
                                                    opacity: (participant.status === "rejected" || participant.status === "confirmed") ? 0.5 : 1,
                                                    pointerEvents: (participant.status === "rejected" || participant.status === "confirmed") ? "none" : "auto",
                                                    fontSize: "0.875rem",
                                                    transition: "all 0.2s",
                                                    "&:hover": { backgroundColor: (participant.status === "rejected" || participant.status === "confirmed") ? "gray" : "#b71c1c" }
                                                }}
                                                onClick={() => (participant.status !== "confirmed" && participant.status !== "rejected") && handleDecision(participant.user_id, "reject")}
                                            >
                                                <Cancel sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 16 }} />
                                                Reject
                                            </Box>
                                                </>
                                            )}
                                        </Box>
                                        )}

                                        {/* Row 2: CV, Answers, Profile - visible for all (including sub_admin) */}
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
                                                        window.open(`${BASE_URL}${participant.cv}`, "_blank");
                                                    }
                                                }}
                                            >
                                                <Description sx={{ mr: 0.5, verticalAlign: 'middle', color: '#2196f3' }} />
                                                CV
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
                                                    <Chat sx={{ mr: 0.5, verticalAlign: 'middle', color: '#9c27b0' }} />
                                                    Answers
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
                                                <Person sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 16, color: '#00bcd4' }} />
                                                Profile
                                            </Box>

                                            {canManageParticipants && (
                                                <Box
                                                    sx={{
                                                        flex: { xs: 1, md: "none" },
                                                        width: { md: 72 },
                                                        height: 36,
                                                        backgroundColor: "#1565c0",
                                                        color: "white",
                                                        fontWeight: 500,
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        borderRadius: 1,
                                                        cursor: "pointer",
                                                        fontSize: "0.8rem",
                                                        transition: "all 0.2s",
                                                        "&:hover": { backgroundColor: "#0d47a1" }
                                                    }}
                                                    onClick={() => {
                                                        setSelectedHistoryApplicant({ application_type: 'individual', account_id: participant.user_id, account_label: participant.numePrenume });
                                                        setHistoryDialogOpen(true);
                                                    }}
                                                >
                                                    <HistoryIcon sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 16 }} />
                                                    History
                                                </Box>
                                            )}
                                        </Box>
                                    </Box>
                                </Box>
                        ))
                    )}
                    </>
                    )}

                    {allowTeamApply && (
                    <>
                    {allowIndividualApply && <Divider sx={{ my: 4, borderColor: "rgba(255,255,255,0.2)" }} />}
                    {!allowIndividualApply && <Typography variant="h4" textAlign="center" sx={{ mb: 2 }}>Team Applicants ({filteredTeamParticipants.length})</Typography>}
                    {allowIndividualApply && <Typography variant="h4" textAlign="center" sx={{ mb: 2 }}>Team Applicants ({filteredTeamParticipants.length})</Typography>}
                    {filteredTeamParticipants.length === 0 ? (
                        <Typography>{participantsStatusFilter === 'all' ? 'No team applicants yet.' : 'No team applicants match the selected status.'}</Typography>
                    ) : (
                        filteredTeamParticipants.map((teamApp, index) => (
                            <Box key={index} sx={{
                                mb: 4,
                                p: 3,
                                border: "2px solid #1976d2",
                                borderRadius: 2,
                                background: "rgba(25, 118, 210, 0.1)"
                            }}>
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                    <Box>
                                        <Typography variant="h5" fontWeight="bold" color="#90caf9" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                            <EmojiEvents sx={{ fontSize: 24, color: '#ffd700' }} />
                                            {teamApp.team_name}
                                        </Typography>
                                        <Typography variant="body2" color="gray">
                                            Applied by: {teamApp.applied_by_name} (@{teamApp.applied_by_username})
                                        </Typography>
                                        <Typography variant="caption" color="lightgray">
                                            Status: {teamApp.status}
                                        </Typography>
                                    </Box>
                                    <Box display="flex" gap={2} alignItems="center">
                                        {canManageParticipants && teamApp.status !== "withdrawn" && (
                                        <>
                                        {decisionLoading?.type === 'team' && decisionLoading?.id === teamApp.team ? (
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <CircularProgress size={24} sx={{ color: 'rgba(255,255,255,0.9)' }} />
                                                <Typography variant="body2" color="rgba(255,255,255,0.8)">Processing…</Typography>
                                            </Box>
                                        ) : (
                                        <>
                                        <Box
                                            sx={{
                                                width: 100,
                                                height: 40,
                                                backgroundColor: (teamApp.status === "accepted" || teamApp.status === "confirmed") ? "gray" : "green",
                                                color: "white",
                                                fontWeight: "bold",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                borderRadius: 2,
                                                cursor: (teamApp.status === "accepted" || teamApp.status === "confirmed") ? "not-allowed" : "pointer",
                                                opacity: (teamApp.status === "accepted" || teamApp.status === "confirmed") ? 0.5 : 1,
                                                pointerEvents: (teamApp.status === "accepted" || teamApp.status === "confirmed") ? "none" : "auto",
                                            }}
                                            onClick={() => (teamApp.status !== "confirmed" && teamApp.status !== "accepted") && handleTeamDecision(teamApp.team, "accept")}
                                        >
                                            Accept
                                        </Box>
                                        <Box
                                            sx={{
                                                width: 100,
                                                height: 40,
                                                backgroundColor: (teamApp.status === "rejected" || teamApp.status === "confirmed") ? "gray" : "#7C0018",
                                                color: "white",
                                                fontWeight: "bold",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                borderRadius: 2,
                                                cursor: (teamApp.status === "rejected" || teamApp.status === "confirmed") ? "not-allowed" : "pointer",
                                                opacity: (teamApp.status === "rejected" || teamApp.status === "confirmed") ? 0.5 : 1,
                                                pointerEvents: (teamApp.status === "rejected" || teamApp.status === "confirmed") ? "none" : "auto",
                                            }}
                                            onClick={() => (teamApp.status !== "confirmed" && teamApp.status !== "rejected") && handleTeamDecision(teamApp.team, "reject")}
                                        >
                                            Reject
                                        </Box>
                                        </>
                                        )}
                                        </>
                                        )}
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
                                            <Chat sx={{ mr: 0.5, verticalAlign: 'middle', color: '#9c27b0' }} />
                                            Answers
                                        </Box>
                                    )}
                                    {canManageParticipants && (
                                        <Box
                                            sx={{
                                                width: 120,
                                                height: 40,
                                                backgroundColor: "#1565c0",
                                                color: "white",
                                                fontWeight: "bold",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                borderRadius: 2,
                                                cursor: "pointer",
                                            }}
                                            onClick={() => {
                                                setSelectedHistoryApplicant({ application_type: 'team', account_id: teamApp.team, account_label: teamApp.team_name });
                                                setHistoryDialogOpen(true);
                                            }}
                                        >
                                            <HistoryIcon sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18 }} />
                                            History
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
                                        border: "1px solid rgba(255,255,255,0.1)",
                                        textAlign: 'left'
                                    }}>
                                        <Box sx={{ textAlign: 'left' }}>
                                            <Typography variant="body1" fontWeight="bold" sx={{ textAlign: 'left' }}>
                                                {member.numePrenume} {member.is_leader && <WorkspacePremium sx={{ ml: 0.5, verticalAlign: 'middle', fontSize: 16, color: '#ffd700' }} />}
                                            </Typography>
                                            <Typography variant="body2" color="gray" sx={{ textAlign: 'left' }}>
                                                {member.email}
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
                                                        window.open(`${BASE_URL}${member.cv}`, "_blank");
                                                    }}
                                                >
                                                    <Description sx={{ mr: 0.5, verticalAlign: 'middle', color: '#2196f3' }} />
                                                    View CV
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
                                                <Person sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 16, color: '#00bcd4' }} />
                                                Profile
                                            </Box>
                                        </Box>
                                    </Box>
                                ))}
                            </Box>
                        ))
                    )}
                    </>
                    )}
                </Box>
            )}

            <Dialog
                open={applyDialogOpen}
                onClose={closeApplyDialog}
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
                    <Button onClick={closeApplyDialog} disabled={applySubmitLoading}>Cancel</Button>
                    <Button
                        onClick={handleDialogSubmit}
                        variant="contained"
                        disabled={Object.values(applyAnswers).some(a => !a.trim()) || applySubmitLoading}
                        sx={{
                            backgroundColor: "white",
                            color: "black",
                            fontWeight: "bold",
                            "&:hover": {
                                backgroundColor: "#e0e0e0"
                            },
                            "&.Mui-disabled": {
                                backgroundColor: "white",
                                color: "#333",
                                opacity: 0.95
                            }
                        }}
                    >
                        {applySubmitLoading ? (
                            <>
                                <CircularProgress size={18} sx={{ color: '#333', mr: 1 }} />
                                <span>Processing…</span>
                            </>
                        ) : "Submit Application"}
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

            {/* Profile Incomplete Dialog */}
            <Dialog
                open={profileIncompleteDialog.open}
                onClose={() => setProfileIncompleteDialog({ open: false, missingFields: [], incompleteMembers: [] })}
                PaperProps={{
                    sx: {
                        ...glassStyle,
                        minWidth: 400,
                    }
                }}
            >
                <DialogTitle sx={{ color: '#ff9800', fontWeight: 'bold', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                    <Warning sx={{ color: '#ff9800' }} />
                    Profile Incomplete
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body1" sx={{ mb: 2, color: 'white' }}>
                        {profileIncompleteDialog.incompleteMembers?.length
                            ? "Every team member must have a complete profile before applying. The following team members have incomplete profiles:"
                            : "Please complete your profile before applying to projects."}
                    </Typography>
                    {profileIncompleteDialog.incompleteMembers?.length > 0 ? (
                        <Box sx={{ pl: 0, color: 'white' }}>
                            {profileIncompleteDialog.incompleteMembers.map((member, idx) => (
                                <Box key={idx} sx={{ mb: 1.5 }}>
                                    <Typography variant="subtitle2" sx={{ color: '#90caf9', fontWeight: 'bold' }}>
                                        {member.name}{member.email ? ` (${member.email})` : ''}
                                    </Typography>
                                    <Box component="ul" sx={{ pl: 2, mt: 0.5 }}>
                                        {(member.missing_fields || []).map((field, i) => (
                                            <Typography key={i} component="li" variant="body2" sx={{ mb: 0.5 }}>
                                                {field}
                                            </Typography>
                                        ))}
                                    </Box>
                                </Box>
                            ))}
                        </Box>
                    ) : (
                        <>
                            <Typography variant="subtitle2" sx={{ mb: 1, color: '#90caf9', fontWeight: 'bold' }}>
                                Missing fields:
                            </Typography>
                            <Box component="ul" sx={{ pl: 2, color: 'white' }}>
                                {profileIncompleteDialog.missingFields.map((field, index) => (
                                    <Typography key={index} component="li" variant="body2" sx={{ mb: 0.5 }}>
                                        {field}
                                    </Typography>
                                ))}
                            </Box>
                        </>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button
                        onClick={() => setProfileIncompleteDialog({ open: false, missingFields: [], incompleteMembers: [] })}
                        variant="outlined"
                        sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => {
                            setProfileIncompleteDialog({ open: false, missingFields: [], incompleteMembers: [] });
                            setApplyDialogOpen(false);
                            setViewAnswersDialog({ open: false, answers: [], applicantName: "" });
                            setProfileDialog({ open: false, userId: null });
                            setApplyAnswers({});
                            setPendingApplyType(null);
                            navigate('/profile');
                        }}
                        variant="contained"
                        sx={{ bgcolor: '#33A749', '&:hover': { bgcolor: '#2d8f3f' } }}
                    >
                        Go to Profile
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Application Success Dialog */}
            <Dialog
                open={applicationSuccessDialog.open}
                onClose={() => setApplicationSuccessDialog({ open: false, message: "" })}
                PaperProps={{
                    sx: {
                        ...glassStyle,
                        minWidth: 400,
                    }
                }}
            >
                <DialogTitle sx={{ color: '#33A749', fontWeight: 'bold', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                    <CheckCircle sx={{ color: '#33A749' }} />
                    Success!
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body1" sx={{ color: 'white', textAlign: 'center', py: 2 }}>
                        {applicationSuccessDialog.message}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', textAlign: 'center', mt: 1 }}>
                        You will be notified about the status of your application.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2, justifyContent: 'center' }}>
                    <Button
                        onClick={() => setApplicationSuccessDialog({ open: false, message: "" })}
                        variant="contained"
                        sx={{ bgcolor: '#33A749', '&:hover': { bgcolor: '#2d8f3f' } }}
                    >
                        OK
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Application Error Dialog (restriction, etc.) */}
            <Dialog
                open={applicationErrorDialog.open}
                onClose={() => {
                    applyInProgressRef.current = false;
                    setApplyButtonLoading(null);
                    setApplicationErrorDialog({ open: false, message: "", details: "" });
                }}
                PaperProps={{
                    sx: {
                        ...glassStyle,
                        minWidth: 400,
                    }
                }}
            >
                <DialogTitle sx={{ color: '#ef5350', fontWeight: 'bold', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                    <Warning sx={{ color: '#ef5350' }} />
                    Cannot Apply
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body1" sx={{ color: 'white', textAlign: 'center', py: 2 }}>
                        {applicationErrorDialog.message}
                    </Typography>
                    {applicationErrorDialog.details && (
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', textAlign: 'center', mt: 1, fontStyle: 'italic' }}>
                            {applicationErrorDialog.details}
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2, justifyContent: 'center' }}>
                    <Button
                        onClick={() => {
                            applyInProgressRef.current = false;
                            setApplyButtonLoading(null);
                            setApplicationErrorDialog({ open: false, message: "", details: "" });
                        }}
                        variant="contained"
                        sx={{ bgcolor: '#ef5350', '&:hover': { bgcolor: '#e53935' } }}
                    >
                        OK
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Withdraw Confirmation Dialog */}
            <Dialog
                open={withdrawConfirmDialog.open}
                onClose={() => setWithdrawConfirmDialog({ open: false, type: null, onConfirm: null })}
                PaperProps={{
                    sx: {
                        ...glassStyle,
                        minWidth: 400,
                    }
                }}
            >
                <DialogTitle sx={{ color: '#ff9800', fontWeight: 'bold', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                    <Warning sx={{ color: '#ff9800' }} />
                    Confirm Withdrawal
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body1" sx={{ color: 'white', textAlign: 'center', py: 2 }}>
                        Are you sure you want to withdraw your {withdrawConfirmDialog.type === "team" ? "team " : ""}application?
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', textAlign: 'center', mt: 1 }}>
                        This action cannot be undone.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2, justifyContent: 'center', gap: 1 }}>
                    <Button
                        onClick={() => setWithdrawConfirmDialog({ open: false, type: null, onConfirm: null })}
                        variant="outlined"
                        disabled={withdrawConfirmLoading}
                        sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
                    >
                        Cancel
                    </Button>
                    <Box
                        component="button"
                        type="button"
                        onClick={withdrawConfirmLoading ? undefined : async () => {
                            if (!withdrawConfirmDialog.onConfirm) return;
                            setWithdrawConfirmLoading(true);
                            try {
                                await withdrawConfirmDialog.onConfirm();
                            } finally {
                                setWithdrawConfirmLoading(false);
                            }
                        }}
                        disabled={withdrawConfirmLoading}
                        sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 1,
                            px: 2,
                            py: 1.5,
                            border: 'none',
                            borderRadius: 1,
                            cursor: withdrawConfirmLoading ? 'default' : 'pointer',
                            fontFamily: 'inherit',
                            fontSize: '0.875rem',
                            fontWeight: 600,
                            backgroundColor: '#ff9800',
                            color: '#ffffff',
                            opacity: withdrawConfirmLoading ? 0.95 : 1,
                            '&:hover': withdrawConfirmLoading ? {} : { backgroundColor: '#f57c00' },
                            '&:disabled': { cursor: 'default' }
                        }}
                    >
                        {withdrawConfirmLoading ? (
                            <>
                                <CircularProgress size={18} sx={{ color: '#ffffff' }} />
                                <span style={{ color: '#ffffff' }}>Processing…</span>
                            </>
                        ) : (
                            <span style={{ color: '#ffffff' }}>Yes, Withdraw</span>
                        )}
                    </Box>
                </DialogActions>
            </Dialog>

            {/* Withdraw Result Dialog */}
            <Dialog
                open={withdrawResultDialog.open}
                onClose={() => setWithdrawResultDialog({ open: false, success: false, message: "" })}
                PaperProps={{
                    sx: {
                        ...glassStyle,
                        minWidth: 400,
                    }
                }}
            >
                <DialogTitle sx={{
                    color: withdrawResultDialog.success ? '#33A749' : '#f44336',
                    fontWeight: 'bold',
                    textAlign: 'center'
                }}>
                    {withdrawResultDialog.success ? (
                        <>
                            <CheckCircle sx={{ mr: 1, color: '#33A749' }} />
                            Success!
                        </>
                    ) : (
                        <>
                            <Cancel sx={{ mr: 1, color: '#f44336' }} />
                            Error
                        </>
                    )}
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body1" sx={{ color: 'white', textAlign: 'center', py: 2 }}>
                        {withdrawResultDialog.message}
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2, justifyContent: 'center' }}>
                    <Button
                        onClick={() => setWithdrawResultDialog({ open: false, success: false, message: "" })}
                        variant="contained"
                        sx={{
                            bgcolor: withdrawResultDialog.success ? '#33A749' : '#f44336',
                            '&:hover': {
                                bgcolor: withdrawResultDialog.success ? '#2d8f3f' : '#d32f2f'
                            }
                        }}
                    >
                        OK
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={feedbackDialog.open}
                onClose={feedbackDialog.submitting ? undefined : closeFeedbackDialog}
                fullWidth
                maxWidth="md"
                PaperProps={{
                    sx: {
                        ...glassStyle,
                        background: 'linear-gradient(155deg, rgba(10, 16, 30, 0.98) 0%, rgba(8, 24, 19, 0.98) 100%)',
                    }
                }}
            >
                <DialogTitle sx={{ color: '#d7f7df', fontWeight: 700, textAlign: 'center' }}>
                    Project Feedback
                </DialogTitle>
                <DialogContent dividers sx={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                    {feedbackDialog.loading ? (
                        <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
                            <CircularProgress sx={{ color: '#33A749' }} />
                        </Box>
                    ) : (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 1 }}>
                            <Box>
                                <Typography sx={{ color: 'white', fontWeight: 600 }}>
                                    This feedback is stored for this project and can be submitted once per participant.
                                </Typography>
                                {feedbackDialog.applicationType && (
                                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.68)', mt: 0.5 }}>
                                        Participation type: {feedbackDialog.applicationType === 'team' ? 'Team project participant' : 'Individual project participant'}
                                    </Typography>
                                )}
                                {feedbackDialog.submitted && (
                                    <Typography variant="body2" sx={{ color: '#9be7ac', mt: 0.75 }}>
                                        Feedback was already submitted for this project. The answers below are read-only.
                                    </Typography>
                                )}
                                {feedbackDialog.error && (
                                    <Typography variant="body2" sx={{ color: '#ff8a80', mt: 1 }}>
                                        {feedbackDialog.error}
                                    </Typography>
                                )}
                            </Box>

                            <TextField
                                label="Care a fost implicarea ta in cadrul proiectului"
                                value={feedbackForm.involvement_description}
                                onChange={(e) => handleFeedbackChange('involvement_description', e.target.value)}
                                multiline
                                minRows={3}
                                disabled={feedbackDialog.submitted}
                                error={Boolean(feedbackErrors.involvement_description)}
                                helperText={feedbackErrors.involvement_description || 'Free answer'}
                                fullWidth
                            />

                            <FormControl error={Boolean(feedbackErrors.activity_rating)} disabled={feedbackDialog.submitted}>
                                <FormLabel sx={{ color: 'white' }}>Cum iti evaluezi activitatea in cadrul proiectului</FormLabel>
                                <RadioGroup
                                    row
                                    value={feedbackForm.activity_rating}
                                    onChange={(e) => handleFeedbackChange('activity_rating', e.target.value)}
                                >
                                    {['1', '2', '3', '4', '5'].map((value) => (
                                        <FormControlLabel
                                            key={value}
                                            value={value}
                                            control={<Radio />}
                                            label={value}
                                            sx={{ color: 'rgba(255,255,255,0.88)' }}
                                        />
                                    ))}
                                </RadioGroup>
                                {feedbackErrors.activity_rating && (
                                    <Typography variant="caption" sx={{ color: '#ff8a80' }}>{feedbackErrors.activity_rating}</Typography>
                                )}
                            </FormControl>

                            <FormControl error={Boolean(feedbackErrors.learned_domain_specific)} disabled={feedbackDialog.submitted}>
                                <FormLabel sx={{ color: 'white' }}>Ai invatat competente specifice domeniului tau de studii in cadrul proiectului</FormLabel>
                                <RadioGroup
                                    row
                                    value={feedbackForm.learned_domain_specific === null ? '' : feedbackForm.learned_domain_specific ? 'yes' : 'no'}
                                    onChange={(e) => handleFeedbackChange('learned_domain_specific', e.target.value === 'yes')}
                                >
                                    <FormControlLabel value="yes" control={<Radio />} label="Yes" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                    <FormControlLabel value="no" control={<Radio />} label="No" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                </RadioGroup>
                                {feedbackErrors.learned_domain_specific && (
                                    <Typography variant="caption" sx={{ color: '#ff8a80' }}>{feedbackErrors.learned_domain_specific}</Typography>
                                )}
                            </FormControl>

                            {feedbackForm.learned_domain_specific && (
                                <TextField
                                    label="Ce ai invatat in cadrul proiectului specific domeniului tau de studii"
                                    value={feedbackForm.learned_domain_specific_details}
                                    onChange={(e) => handleFeedbackChange('learned_domain_specific_details', e.target.value)}
                                    multiline
                                    minRows={3}
                                    disabled={feedbackDialog.submitted}
                                    error={Boolean(feedbackErrors.learned_domain_specific_details)}
                                    helperText={feedbackErrors.learned_domain_specific_details || 'Required when the answer above is yes'}
                                    fullWidth
                                />
                            )}

                            <FormControl error={Boolean(feedbackErrors.learned_other_domain)} disabled={feedbackDialog.submitted}>
                                <FormLabel sx={{ color: 'white' }}>Ai invatat competente specifice altui domeniu in cadrul proiectului</FormLabel>
                                <RadioGroup
                                    row
                                    value={feedbackForm.learned_other_domain === null ? '' : feedbackForm.learned_other_domain ? 'yes' : 'no'}
                                    onChange={(e) => handleFeedbackChange('learned_other_domain', e.target.value === 'yes')}
                                >
                                    <FormControlLabel value="yes" control={<Radio />} label="Yes" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                    <FormControlLabel value="no" control={<Radio />} label="No" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                </RadioGroup>
                                {feedbackErrors.learned_other_domain && (
                                    <Typography variant="caption" sx={{ color: '#ff8a80' }}>{feedbackErrors.learned_other_domain}</Typography>
                                )}
                            </FormControl>

                            {feedbackForm.learned_other_domain && (
                                <TextField
                                    label="Ce ai invatat in cadrul proiectului specific altui domeniu"
                                    value={feedbackForm.learned_other_domain_details}
                                    onChange={(e) => handleFeedbackChange('learned_other_domain_details', e.target.value)}
                                    multiline
                                    minRows={3}
                                    disabled={feedbackDialog.submitted}
                                    error={Boolean(feedbackErrors.learned_other_domain_details)}
                                    helperText={feedbackErrors.learned_other_domain_details || 'Required when the answer above is yes'}
                                    fullWidth
                                />
                            )}

                            <FormControl error={Boolean(feedbackErrors.mentorship_quality_rating)} disabled={feedbackDialog.submitted}>
                                <FormLabel sx={{ color: 'white' }}>Cum ai nota calitatea procesului de mentorat in cadrul proiectului</FormLabel>
                                <RadioGroup
                                    row
                                    value={feedbackForm.mentorship_quality_rating}
                                    onChange={(e) => handleFeedbackChange('mentorship_quality_rating', e.target.value)}
                                >
                                    {['1', '2', '3', '4', '5'].map((value) => (
                                        <FormControlLabel
                                            key={value}
                                            value={value}
                                            control={<Radio />}
                                            label={value}
                                            sx={{ color: 'rgba(255,255,255,0.88)' }}
                                        />
                                    ))}
                                </RadioGroup>
                                {feedbackErrors.mentorship_quality_rating && (
                                    <Typography variant="caption" sx={{ color: '#ff8a80' }}>{feedbackErrors.mentorship_quality_rating}</Typography>
                                )}
                            </FormControl>

                            <TextField
                                label="Descrie procesul de mentorat"
                                value={feedbackForm.mentorship_description}
                                onChange={(e) => handleFeedbackChange('mentorship_description', e.target.value)}
                                multiline
                                minRows={3}
                                disabled={feedbackDialog.submitted}
                                error={Boolean(feedbackErrors.mentorship_description)}
                                helperText={feedbackErrors.mentorship_description || 'Free answer'}
                                fullWidth
                            />

                            <TextField
                                label="Care au fost rezultatele proiectului"
                                value={feedbackForm.project_results}
                                onChange={(e) => handleFeedbackChange('project_results', e.target.value)}
                                multiline
                                minRows={3}
                                disabled={feedbackDialog.submitted}
                                error={Boolean(feedbackErrors.project_results)}
                                helperText={feedbackErrors.project_results || 'Free answer'}
                                fullWidth
                            />

                            <FormControl error={Boolean(feedbackErrors.innovation_potential)} disabled={feedbackDialog.submitted}>
                                <FormLabel sx={{ color: 'white' }}>Crezi ca pot sa conduca rezultatele inovatoare ale proiectului la valorificare?</FormLabel>
                                <RadioGroup
                                    row
                                    value={feedbackForm.innovation_potential === null ? '' : feedbackForm.innovation_potential ? 'yes' : 'no'}
                                    onChange={(e) => handleFeedbackChange('innovation_potential', e.target.value === 'yes')}
                                >
                                    <FormControlLabel value="yes" control={<Radio />} label="Yes" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                    <FormControlLabel value="no" control={<Radio />} label="No" sx={{ color: 'rgba(255,255,255,0.88)' }} />
                                </RadioGroup>
                                {feedbackErrors.innovation_potential && (
                                    <Typography variant="caption" sx={{ color: '#ff8a80' }}>{feedbackErrors.innovation_potential}</Typography>
                                )}
                            </FormControl>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2, justifyContent: 'space-between', gap: 1 }}>
                    <Button
                        onClick={closeFeedbackDialog}
                        variant="outlined"
                        disabled={feedbackDialog.submitting}
                        sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
                    >
                        Close
                    </Button>
                    {!feedbackDialog.loading && !feedbackDialog.submitted && (
                        <Button
                            onClick={handleFeedbackSubmit}
                            variant="contained"
                            disabled={feedbackDialog.submitting}
                            sx={{ bgcolor: '#33A749', '&:hover': { bgcolor: '#2d8f3f' } }}
                        >
                            {feedbackDialog.submitting ? (
                                <>
                                    <CircularProgress size={18} sx={{ color: '#fff', mr: 1 }} />
                                    Sending...
                                </>
                            ) : 'Submit Feedback'}
                        </Button>
                    )}
                </DialogActions>
            </Dialog>

            {/* Confirm Acceptance Dialog (irreversible) */}
            <Dialog
                open={confirmAcceptanceDialog.open}
                onClose={() => setConfirmAcceptanceDialog({ open: false, type: null, onConfirm: null })}
                PaperProps={{ sx: { ...glassStyle, minWidth: 400 } }}
            >
                <DialogTitle sx={{ color: '#f44336', fontWeight: 'bold', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                    <Warning sx={{ color: '#f44336' }} />
                    Confirm Acceptance
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body1" sx={{ color: 'white', textAlign: 'center', py: 2 }}>
                        This action is <strong>irreversible</strong>. You will confirm your place on this project.
                        {confirmAcceptanceDialog.type === 'team' ? ' Your team\'s ' : ' Your '}other accepted offers in this category may be automatically withdrawn, and those project owners will be notified.
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', textAlign: 'center', mt: 1 }}>
                        Are you sure you want to confirm?
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2, justifyContent: 'center', gap: 1 }}>
                    <Button onClick={() => setConfirmAcceptanceDialog({ open: false, type: null, onConfirm: null })} variant="outlined" disabled={confirmAcceptanceLoading} sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>Cancel</Button>
                    <Box
                        component="button"
                        type="button"
                        onClick={confirmAcceptanceLoading ? undefined : async () => {
                            if (!confirmAcceptanceDialog.onConfirm) return;
                            setConfirmAcceptanceLoading(true);
                            try {
                                await confirmAcceptanceDialog.onConfirm();
                            } finally {
                                setConfirmAcceptanceLoading(false);
                            }
                        }}
                        disabled={confirmAcceptanceLoading}
                        sx={{
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 1,
                            px: 2, py: 1.5, border: 'none', borderRadius: 1,
                            cursor: confirmAcceptanceLoading ? 'default' : 'pointer',
                            fontFamily: 'inherit', fontSize: '0.875rem', fontWeight: 600,
                            backgroundColor: '#2e7d32', color: '#ffffff',
                            opacity: confirmAcceptanceLoading ? 0.95 : 1,
                            '&:hover': confirmAcceptanceLoading ? {} : { backgroundColor: '#1b5e20' },
                            '&:disabled': { cursor: 'default' }
                        }}
                    >
                        {confirmAcceptanceLoading ? (
                            <>
                                <CircularProgress size={18} sx={{ color: '#ffffff' }} />
                                <span style={{ color: '#ffffff' }}>Processing…</span>
                            </>
                        ) : (
                            <span style={{ color: '#ffffff' }}>Yes, Confirm Acceptance</span>
                        )}
                    </Box>
                </DialogActions>
            </Dialog>

            {/* Refuse Acceptance Dialog */}
            <Dialog
                open={refuseAcceptanceDialog.open}
                onClose={() => setRefuseAcceptanceDialog({ open: false, type: null, onConfirm: null })}
                PaperProps={{ sx: { ...glassStyle, minWidth: 400 } }}
            >
                <DialogTitle sx={{ color: '#ff9800', fontWeight: 'bold', textAlign: 'center' }}>Refuse Offer</DialogTitle>
                <DialogContent>
                    <Typography variant="body1" sx={{ color: 'white', textAlign: 'center', py: 2 }}>
                        Refuse this offer? You will be able to apply to other projects within the category limit.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2, justifyContent: 'center', gap: 1 }}>
                    <Button onClick={() => setRefuseAcceptanceDialog({ open: false, type: null, onConfirm: null })} variant="outlined" disabled={refuseAcceptanceLoading} sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>Cancel</Button>
                    <Box
                        component="button"
                        type="button"
                        onClick={refuseAcceptanceLoading ? undefined : async () => {
                            if (!refuseAcceptanceDialog.onConfirm) return;
                            setRefuseAcceptanceLoading(true);
                            try {
                                await refuseAcceptanceDialog.onConfirm();
                            } finally {
                                setRefuseAcceptanceLoading(false);
                            }
                        }}
                        disabled={refuseAcceptanceLoading}
                        sx={{
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 1,
                            px: 2, py: 1.5, border: 'none', borderRadius: 1,
                            cursor: refuseAcceptanceLoading ? 'default' : 'pointer',
                            fontFamily: 'inherit', fontSize: '0.875rem', fontWeight: 600,
                            backgroundColor: '#ed6c02', color: '#ffffff',
                            opacity: refuseAcceptanceLoading ? 0.95 : 1,
                            '&:hover': refuseAcceptanceLoading ? {} : { backgroundColor: '#e65100' },
                            '&:disabled': { cursor: 'default' }
                        }}
                    >
                        {refuseAcceptanceLoading ? (
                            <>
                                <CircularProgress size={18} sx={{ color: '#ffffff' }} />
                                <span style={{ color: '#ffffff' }}>Processing…</span>
                            </>
                        ) : (
                            <span style={{ color: '#ffffff' }}>Yes, Refuse</span>
                        )}
                    </Box>
                </DialogActions>
            </Dialog>

            {/* User Profile Dialog - academic data only for UVT Projects (GDPR) */}
            <UserProfileDialog
                open={profileDialog.open}
                onClose={() => setProfileDialog({ open: false, userId: null })}
                userId={profileDialog.userId}
                showAcademicData={hasParentCall(post)}
            />

            {/* Success dialog after project update – refetch and stay on card with fresh data */}
            <Dialog
                open={successDialogOpen}
                onClose={() => {
                    setSuccessDialogOpen(false);
                    if (onApplySuccess) onApplySuccess();
                    if (onEditSuccess) onEditSuccess(updatedPostAfterEdit);
                    setUpdatedPostAfterEdit(null);
                }}
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        minWidth: 320,
                        boxShadow: '0 24px 48px rgba(0,0,0,0.2)',
                        border: '1px solid',
                        borderColor: 'success.main',
                    }
                }}
            >
                <DialogContent sx={{ textAlign: 'center', pt: 3, pb: 1 }}>
                    <CheckCircle sx={{ fontSize: 56, color: 'success.main', mb: 1 }} />
                    <Typography variant="h6" fontWeight={600} gutterBottom>
                        Project updated successfully
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Your changes have been saved. Click OK to refresh and stay on this project.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ justifyContent: 'center', pb: 2, pt: 0 }}>
                    <Button
                        variant="contained"
                        color="success"
                        onClick={() => {
                            setSuccessDialogOpen(false);
                            if (onApplySuccess) onApplySuccess();
                            if (onEditSuccess) onEditSuccess(updatedPostAfterEdit);
                            setUpdatedPostAfterEdit(null);
                        }}
                        sx={{ minWidth: 120 }}
                    >
                        OK
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={errorDialogOpen}
                onClose={() => setErrorDialogOpen(false)}
                PaperProps={{
                    sx: {
                        borderRadius: 2,
                        minWidth: 320,
                        maxWidth: 420,
                        boxShadow: '0 24px 48px rgba(0,0,0,0.2)',
                        border: '1px solid',
                        borderColor: 'error.main',
                        bgcolor: 'rgba(30, 30, 40, 0.98)',
                    }
                }}
                sx={{ zIndex: 1400 }}
            >
                <DialogTitle sx={{ color: '#fff', fontWeight: 700 }}>
                    Error
                </DialogTitle>
                <DialogContent>
                    <Typography sx={{ color: 'rgba(255,255,255,0.9)' }}>{errorDialogMessage}</Typography>
                </DialogContent>
                <DialogActions sx={{ justifyContent: 'center', pb: 2, pt: 0 }}>
                    <Button
                        variant="contained"
                        color="error"
                        onClick={() => setErrorDialogOpen(false)}
                        sx={{ minWidth: 100 }}
                    >
                        OK
                    </Button>
                </DialogActions>
            </Dialog>
        </Box >
    );
};

export default Postari;
