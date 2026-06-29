import React, { useState, useEffect, useRef } from "react";
import {
    Box,
    Button,
    Typography,
    useTheme,
    useMediaQuery,
    CircularProgress
} from "@mui/material";

import CelebrationIcon from "@mui/icons-material/Celebration";
import StepSideBarMUI from "../StepSideBarMUI.jsx";
import StepTopBarMUI from "../StepTopBarMUI.jsx";
import StepOne from "./StepOne.jsx";
import StepTwo from "./StepTwo.jsx";
import StepThree from "./StepThree.jsx";
import StepQuestions from "./StepQuestions.jsx";
import StepFacultyRestrictions from "./StepFacultyRestrictions.jsx";
import StepLeadershipResources from "./StepLeadershipResources.jsx";
import { fetchIndustries, fetchUserInfo, createPost, fetchInitiators, fetchUvtCategories } from "../Services/api";
import { isValidEmail } from "../utils/validation";
import { getCompletedLeadershipResources, hasPartialLeadershipResources } from "../utils/leadershipResources.js";

const ALL_STEPS = {
    SHARE: { label: "Share Idea", tooltip: "Brief summary of your idea" },
    UVT: { label: "UVT Restrictions", tooltip: "Faculty eligibility rules" },
    DESCRIPTION: { label: "Add Description", tooltip: "Detailed project info" },
    RESOURCES: { label: "Leadership & Resources", tooltip: "Delivery ownership and support plan" },
    QUESTIONS: { label: "Add Questions", tooltip: "Setup application form" },
    FINAL: { label: "Final Step", tooltip: "Team definition & Preview" },
    SUCCESS: { label: "Success", tooltip: "Submission complete" }
};

const ProjectWizard = ({ onSubmit, onPreview, initialData }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        industries: [],
        author: null,
        documents: [],
        initiators: [],  // List of available initiators for delegate role
        posted_on_behalf_of: null,  // Selected initiator ID for delegation
        leadershipAcknowledged: false,
        initiatorResources: [],
        universityResources: [],
        selected_learning_outcomes: [],
        ...(initialData || {}),
    });
    const [errors, setErrors] = useState({});
    const [backendErrors, setBackendErrors] = useState(null);
    const [uvtCategories, setUvtCategories] = useState([]);

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
    const stepContentRef = useRef(null);
    const hasSelectedParentCall = Boolean(formData.uvt_category);

    useEffect(() => {
        if (stepContentRef.current) stepContentRef.current.scrollTop = 0;
    }, [currentStep]);

    const activeSteps = hasSelectedParentCall
        ? [ALL_STEPS.SHARE, ALL_STEPS.UVT, ALL_STEPS.DESCRIPTION, ALL_STEPS.RESOURCES, ALL_STEPS.QUESTIONS, ALL_STEPS.FINAL]
        : [ALL_STEPS.SHARE, ALL_STEPS.DESCRIPTION, ALL_STEPS.RESOURCES, ALL_STEPS.QUESTIONS, ALL_STEPS.FINAL];

    useEffect(() => {
        fetchIndustries()
            .then(data => setFormData(fd => ({ ...fd, industries: data })))
            .catch(console.error);

        fetchUserInfo()
            .then(user => {
                setFormData(fd => ({
                    ...fd,
                    author: `${user.first_name} ${user.last_name}`,
                    userRole: user.role || "",
                    permissions: Array.isArray(user.permissions) ? user.permissions : [],
                    currentUser: user ? { first_name: user.first_name, last_name: user.last_name, email: user.email, permissions: user.permissions || [] } : null,
                }));

                if (Array.isArray(user.permissions) && user.permissions.includes('post_on_behalf')) {
                    fetchInitiators()
                        .then(initiators => setFormData(fd => ({ ...fd, initiators })))
                        .catch(console.error);
                }
            })
            .catch(console.error);
    }, []);

    useEffect(() => {
        fetchUvtCategories()
            .then(list => setUvtCategories(Array.isArray(list) ? list : []))
            .catch(() => setUvtCategories([]));
    }, []);

    const validateStep = () => {
        const newErrors = {};
        const { projectName, domain, startDate, endDate, description, teamSize } = formData;
        const currentStepLabel = activeSteps[currentStep].label;

        if (currentStepLabel === "Share Idea") {
            if (!projectName) newErrors.projectName = "Project name is required.";
            if (!domain) newErrors.domain = "Domain is required.";
            if (!startDate) newErrors.startDate = "Start date is required.";
            if (!endDate) newErrors.endDate = "End date is required.";
            if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
                newErrors.endDate = "End date must be after start date.";
            }
            // Application deadline (first milestone) is mandatory when start/end dates are set
            const ms = formData.milestones || [];
            if (startDate && endDate && ms.length > 0) {
                const firstDate = (ms[0] && ms[0].date) ? (ms[0].date || '').trim() : '';
                if (!firstDate) {
                    newErrors.milestones = "Application deadline date is required.";
                } else {
                    const d = new Date(firstDate);
                    const start = new Date(startDate);
                    const end = new Date(endDate);
                    if (d < start || d > end) {
                        newErrors.milestones = "Application deadline must be between start and end date.";
                    }
                }
            }
            // Validation for delegate role - must select who they are posting on behalf of
            const mustChoosePostedOnBehalf = Array.isArray(formData.permissions) && formData.permissions.includes('post_on_behalf') && !formData.permissions.includes('moderate_posts');
            if (mustChoosePostedOnBehalf && !formData.posted_on_behalf_of) {
                newErrors.posted_on_behalf_of = "You must select an initiator to post on behalf of.";
            }
        }

        if (currentStepLabel === "Add Description") {
            if (!description) newErrors.description = "Description is required.";
            const contactList = formData.contact_persons || [];
            const withEmail = contactList.filter((cp) => (cp.email || '').trim());
            const hasInvalidEmail = withEmail.some((cp) => !isValidEmail(cp.email));
            const validContacts = contactList.filter((cp) => (cp.name || '').trim() && (cp.email || '').trim() && isValidEmail(cp.email));
            if (hasInvalidEmail) {
                newErrors.contact_persons = "Please enter a valid email address for each contact person.";
            } else if (validContacts.length === 0) {
                newErrors.contact_persons = "At least one contact person (name and email) is required.";
            }
        }

        if (currentStepLabel === "Leadership & Resources") {
            const initiatorResources = getCompletedLeadershipResources(formData.initiatorResources);
            const universityResources = getCompletedLeadershipResources(formData.universityResources);

            if (!formData.leadershipAcknowledged) {
                newErrors.leadershipAcknowledged = "Please acknowledge that you will lead this project.";
            }
            if (hasPartialLeadershipResources(formData.initiatorResources)) {
                newErrors.initiatorResources = "Complete or remove each initiator resource entry.";
            }
            if (hasPartialLeadershipResources(formData.universityResources)) {
                newErrors.universityResources = "Complete or remove each university resource request.";
            }
        }

        if (currentStepLabel === "Final Step") {
            const catSettings = activeSteps.length && hasSelectedParentCall
                ? uvtCategories.find(c => c.slug === formData.uvt_category || String(c.id) === String(formData.uvt_category))
                : null;
            const mode = catSettings?.application_mode || 'both';
            const categoryMin = Number(catSettings?.min_team_size);
            const hasCategoryMin = Boolean(
                catSettings?.team_size_restrictions
                && Number.isInteger(categoryMin)
                && categoryMin > 0
            );
            const minimumParticipants = (formData.userRole === 'initiator' && hasCategoryMin)
                ? categoryMin
                : (mode === 'team_only' ? 2 : 1);
            const teamSize = Number.isInteger(formData.teamSize) ? formData.teamSize : 0;
            if (!Number.isInteger(formData.teamSize) || teamSize < minimumParticipants) {
                if (formData.userRole === 'initiator' && hasCategoryMin) {
                    newErrors.teamSize = `For this call, initiator challenges require at least ${minimumParticipants} participants.`;
                } else if (mode === 'team_only') {
                    newErrors.teamSize = `This category allows only team applications (minimum ${minimumParticipants} participants).`;
                } else {
                    newErrors.teamSize = `Number of participants must be at least ${minimumParticipants}.`;
                }
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleNext = async () => {
        const isFinalStep = currentStep === activeSteps.length - 1;

        if (!validateStep()) return;

        if (!isFinalStep) {
            setCurrentStep(prev => prev + 1);
        } else {
            if (isSubmitting) return;
            setIsSubmitting(true);
            try {
                const industry = formData.industries.find(i => i.code === formData.domain);
                const hasDocuments = formData.documents && formData.documents.length > 0;
                const initiatorResources = getCompletedLeadershipResources(formData.initiatorResources);
                const universityResources = getCompletedLeadershipResources(formData.universityResources);
                const catSettings = hasSelectedParentCall
                    ? uvtCategories.find(c => c.slug === formData.uvt_category || String(c.id) === String(formData.uvt_category))
                    : null;
                const mode = catSettings?.application_mode || 'both';
                const categoryMin = Number(catSettings?.min_team_size);
                const hasCategoryMin = Boolean(
                    catSettings?.team_size_restrictions
                    && Number.isInteger(categoryMin)
                    && categoryMin > 0
                );
                const minimumParticipants = (formData.userRole === 'initiator' && hasCategoryMin)
                    ? categoryMin
                    : (mode === 'team_only' ? 2 : 1);
                const rawTeamSize = parseInt(formData.teamSize, 10);
                const normalizedTeamSize = Number.isInteger(rawTeamSize)
                    ? Math.max(rawTeamSize, minimumParticipants)
                    : minimumParticipants;

                let payload;
                if (hasDocuments) {
                    payload = new FormData();
                    payload.append("industrie", industry?.id);
                    payload.append("nume", formData.projectName);
                    payload.append("descriere", formData.description);
                    payload.append("data_inceput", formData.startDate);
                    payload.append("data_final", formData.endDate);
                    payload.append("nr_max_de_utilizatori", normalizedTeamSize);

                    if (formData.application_questions) {
                        payload.append("application_questions", JSON.stringify(formData.application_questions));
                    }
                    if (formData.team_application_questions) {
                        payload.append("team_application_questions", JSON.stringify(formData.team_application_questions));
                    }
                    if (formData.milestones && formData.milestones.length > 0) {
                        payload.append("milestones", JSON.stringify(formData.milestones));
                    }
                    if (formData.contact_persons && formData.contact_persons.length > 0) {
                        payload.append("contact_persons", JSON.stringify(formData.contact_persons));
                    }
                    payload.append("leadership_acknowledged", formData.leadershipAcknowledged ? "true" : "false");
                    payload.append("initiator_resources", JSON.stringify(initiatorResources));
                    payload.append("university_resources", JSON.stringify(universityResources));

                    if (formData.uvt_restrictions && formData.uvt_restrictions.length > 0) {
                        payload.append("uvt_restrictions", JSON.stringify(formData.uvt_restrictions));
                    }
                    payload.append("uvt_category", formData.uvt_category || "");
                    payload.append("selected_learning_outcomes", JSON.stringify(formData.selected_learning_outcomes || []));

                    // Include posted_on_behalf_of for delegate or admin when selected
                    if (Array.isArray(formData.permissions) && formData.permissions.includes('post_on_behalf') && formData.posted_on_behalf_of) {
                        payload.append("posted_on_behalf_of", formData.posted_on_behalf_of);
                    }

                    formData.documents.forEach((item) => {
                        const file = item instanceof File ? item : item.file;
                        payload.append("documents", file);
                    });
                } else {
                    payload = {
                        industrie: industry?.id,
                        nume: formData.projectName,
                        descriere: formData.description,
                        data_inceput: formData.startDate,
                        data_final: formData.endDate,
                        nr_max_de_utilizatori: normalizedTeamSize,
                        application_questions: formData.application_questions || [],
                        team_application_questions: formData.team_application_questions || [],
                        milestones: formData.milestones || [],
                        contact_persons: formData.contact_persons || [],
                        leadership_acknowledged: Boolean(formData.leadershipAcknowledged),
                        initiator_resources: initiatorResources,
                        university_resources: universityResources,
                        uvt_restrictions: formData.uvt_category ? (formData.uvt_restrictions || []) : [],
                        uvt_category: formData.uvt_category || null,
                        selected_learning_outcomes: formData.selected_learning_outcomes || [],
                    };

                    // Include posted_on_behalf_of for delegate or admin when selected
                    if (Array.isArray(formData.permissions) && formData.permissions.includes('post_on_behalf') && formData.posted_on_behalf_of) {
                        payload.posted_on_behalf_of = formData.posted_on_behalf_of;
                    }
                }

                const result = await createPost(payload);
                setIsSubmitted(true);
            } catch (err) {
                console.error(err);
                setIsSubmitting(false);
                const data = err.response?.data;
                if (data && data.code === "token_not_valid") {
                    setBackendErrors({ general: ["Session expired. Please log in again."] });
                } else {
                    setBackendErrors(data || { general: ["Submission failed."] });
                }
            }
        }
    };

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        }
    };

    const handleCloseWizard = () => {
        if (onSubmit) onSubmit(null);
    };

    if (isSubmitted) {
        return (
            <Box
                sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    px: 4,
                    bgcolor: theme.palette.background.default
                }}
            >
                <Typography variant="h4" color="success.main" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CelebrationIcon sx={{ color: '#ffc107' }} />
                    The post has been successfully submitted for review!
                </Typography>
                <Typography color="text.primary" mb={3}>
                    Our team will verify your submission and approve it shortly.
                </Typography>
                <Button variant="contained" sx={getNextButtonStyle(isMobile)} onClick={handleCloseWizard}>
                    Close
                </Button>
            </Box>
        );
    }

    const renderStepContent = (stepIndex) => {
        const label = activeSteps[stepIndex].label;
        switch (label) {
            case "Share Idea":
                return <StepOne data={formData} setData={setFormData} errors={errors} userRole={formData.userRole} userPermissions={formData.permissions || []} uvtCategories={uvtCategories} />;
            case "UVT Restrictions":
                return <StepFacultyRestrictions data={formData} setData={setFormData} categorySettings={uvtCategories.find(c => c.slug === formData.uvt_category || String(c.id) === String(formData.uvt_category))} />;
            case "Add Description":
                return <StepTwo data={formData} setData={setFormData} errors={errors} currentUser={formData.currentUser} />;
            case "Leadership & Resources":
                return <StepLeadershipResources data={formData} setData={setFormData} errors={errors} />;
            case "Add Questions":
                return <StepQuestions data={formData} setData={setFormData} categorySettings={uvtCategories.find(c => c.slug === formData.uvt_category || String(c.id) === String(formData.uvt_category))} />;
            case "Final Step":
                return <StepThree data={formData} setData={setFormData} errors={errors} onPreview={() => onPreview(formData)} categorySettings={uvtCategories.find(c => c.slug === formData.uvt_category || String(c.id) === String(formData.uvt_category))} />;
            default:
                return null;
        }
    };

    return (
        <Box display="flex" flexDirection={{ xs: "column", sm: "row" }} height="100%">
            {!isMobile && (
                <StepSideBarMUI currentStep={currentStep} steps={activeSteps} />
            )}
            {isMobile && (
                <StepTopBarMUI currentStep={currentStep} steps={activeSteps} />
            )}

            <Box
                ref={stepContentRef}
                flexGrow={1}
                p={isMobile ? 2 : 4}
                sx={{
                    maxHeight: '100vh',
                    overflowY: 'auto',
                    pr: 1,
                    pb: isMobile ? 4 : 2,
                }}
            >
                {renderStepContent(currentStep)}

                <Box
                    mt={5}
                    display="flex"
                    flexDirection={{ xs: 'column', sm: 'row' }}
                    justifyContent="center"
                    alignItems="stretch"
                    gap={2}
                    sx={{
                        width: '100%',
                        maxWidth: { xs: '100%', sm: 360 },
                        mx: 'auto',
                    }}
                >
                    {currentStep > 0 && (
                        <Button
                            variant="contained"
                            onClick={handleBack}
                            disabled={isSubmitting}
                            fullWidth={isMobile}
                            sx={getBackButtonStyle(isMobile)}
                        >
                            Back
                        </Button>
                    )}
                    <Button
                        variant="contained"
                        onClick={handleNext}
                        disabled={isSubmitting}
                        fullWidth={isMobile}
                        sx={getNextButtonStyle(isMobile)}
                    >
                        {isSubmitting ? <CircularProgress size={24} color="inherit" /> : (currentStep === activeSteps.length - 1 ? "Finish" : "Next")}
                    </Button>
                </Box>

                {backendErrors && (
                    <Box mt={2} sx={{ maxWidth: 400, textAlign: "center", mx: 'auto' }}>
                        {Object.entries(backendErrors).map(([key, msgs]) => (
                            <Typography key={key} color="error">
                                {Array.isArray(msgs) ? msgs.join(", ") : String(msgs)}
                            </Typography>
                        ))}
                    </Box>
                )}
            </Box>
        </Box>
    );
};

const getBackButtonStyle = (isMobile) => ({
    background: "linear-gradient(90deg, #064b76 0%, #3daa4a 100%)",
    color: "rgba(255, 255, 255, 0.7)",
    fontWeight: 600,
    borderRadius: "20px",
    px: isMobile ? 2 : 4,
    py: isMobile ? 1.75 : 1.5,
    minHeight: isMobile ? 48 : undefined,
    boxShadow: "0 4px 12px rgba(6, 75, 118, 0.3)",
    border: "none !important",
    outline: "none !important",
    borderColor: "transparent !important",
    transition: "all 0.3s ease",
    "& .MuiSvgIcon-root": { color: "rgba(255, 255, 255, 0.7)", transition: "color 0.3s ease" },
    "&:hover": {
        background: "linear-gradient(90deg, #0a5a8a 0%, #4bc05a 100%)",
        boxShadow: "0 6px 16px rgba(6, 75, 118, 0.4)",
        border: "none !important",
        color: "#fff",
        "& .MuiSvgIcon-root": { color: "#fff" },
    },
    "&.Mui-disabled": {
        background: "rgba(255, 255, 255, 0.12)",
        color: "rgba(255, 255, 255, 0.3)",
        boxShadow: "none",
        cursor: "not-allowed"
    },
    "&:focus": {
        outline: "none !important",
        border: "none !important",
    },
    "&:focus-visible": {
        outline: "none !important",
        border: "none !important",
    },
    "&:active": {
        transform: "scale(0.98)",
    },
    "&.MuiButton-contained": {
        border: "none !important",
    }
});

const getNextButtonStyle = (isMobile) => ({
    background: "linear-gradient(90deg, #3daa4a 0%, #064b76 100%)",
    color: "rgba(255, 255, 255, 0.7)",
    fontWeight: 600,
    borderRadius: "20px",
    px: isMobile ? 2 : 4,
    py: isMobile ? 1.75 : 1.5,
    minHeight: isMobile ? 48 : undefined,
    boxShadow: "0 4px 12px rgba(61, 170, 74, 0.3)",
    border: "none !important",
    outline: "none !important",
    borderColor: "transparent !important",
    transition: "all 0.3s ease",
    "& .MuiSvgIcon-root": { color: "rgba(255, 255, 255, 0.7)", transition: "color 0.3s ease" },
    "&:hover": {
        background: "linear-gradient(90deg, #4bc05a 0%, #0a5a8a 100%)",
        boxShadow: "0 6px 16px rgba(61, 170, 74, 0.4)",
        border: "none !important",
        color: "#fff",
        "& .MuiSvgIcon-root": { color: "#fff" },
    },
    "&.Mui-disabled": {
        background: "rgba(255, 255, 255, 0.12)",
        color: "rgba(255, 255, 255, 0.3)",
        boxShadow: "none",
        cursor: "not-allowed"
    },
    "&:focus": {
        outline: "none !important",
        border: "none !important",
    },
    "&:focus-visible": {
        outline: "none !important",
        border: "none !important",
    },
    "&:active": {
        transform: "scale(0.98)",
    },
    "&.MuiButton-contained": {
        border: "none !important",
    }
});

export default ProjectWizard;
