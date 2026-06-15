import React, { useState, useEffect, useRef } from "react";
import {
    Box,
    Button,
    Typography,
    useTheme,
    useMediaQuery,
    CircularProgress,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Paper,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    MenuItem
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import InfoIcon from "@mui/icons-material/Info";
import DescriptionIcon from "@mui/icons-material/Description";
import HelpIcon from "@mui/icons-material/Help";
import GroupIcon from "@mui/icons-material/Group";
import HandymanIcon from "@mui/icons-material/Handyman";
import PolicyIcon from "@mui/icons-material/Policy";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";
import CloseIcon from "@mui/icons-material/Close"; // Used for mobile close button if needed

import StepTopBarMUI from "../StepTopBarMUI.jsx";
import StepOne from "./StepOne.jsx";
import StepTwo from "./StepTwo.jsx";
import StepThree from "./StepThree.jsx";
import StepQuestions from "./StepQuestions.jsx";
import StepFacultyRestrictions from "./StepFacultyRestrictions.jsx";
import StepLeadershipResources from "./StepLeadershipResources.jsx";
import PreviewDialog from "../PreviewDialog.jsx";
import { fetchIndustries, fetchUserInfo, updatePost, fetchUvtCategories, requestPostRevision } from "../Services/api";
import { isValidEmail } from "../utils/validation";
import { getCompletedLeadershipResources, hasPartialLeadershipResources, normalizeLeadershipResources } from "../utils/leadershipResources.js";

const STEP_GENERAL = { label: "General Info", icon: <InfoIcon /> };
const STEP_UVT = { label: "UVT Restrictions", icon: <PolicyIcon /> };
const STEP_DESCRIPTION = { label: "Description", icon: <DescriptionIcon /> };
const STEP_RESOURCES = { label: "Leadership & Resources", icon: <HandymanIcon /> };
const STEP_QUESTIONS = { label: "Questions", icon: <HelpIcon /> };
const STEP_TEAM = { label: "Team & Final", icon: <GroupIcon /> };
const STEP_FINAL = { label: "Final", icon: <GroupIcon /> };

const REVISION_FIELD_OPTIONS = [
    "Project name",
    "Industry / domain",
    "Start and end dates",
    "Team size",
    "Description",
    "Milestones",
    "Contact persons",
    "Leadership acknowledgement",
    "Initiator resources",
    "University resources",
    "Application questions",
    "Team application questions",
    "UVT restrictions",
    "Selected learning outcomes",
    "Documents",
    "Other",
];

const buildRevisionNote = (fieldName, suggestion, customField = "") => {
    const selectedField = (fieldName || '').trim();
    const field = (selectedField === "Other" ? customField : selectedField).trim();
    const change = (suggestion || '').trim();
    return `Field: ${field}\nSuggested change: ${change}`;
};

const EditProjectWizard = ({ project, onClose, onUpdateSuccess, silentEdit = false, revisionMode = false }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [formData, setFormData] = useState({
        industries: [],
        author: null,
        documents: [],
        projectName: "",
        domain: "",
        startDate: null,
        endDate: null,
        description: "",
        teamSize: 1,
        application_questions: [],
        team_application_questions: [],
        milestones: [],
        contact_persons: [],
        leadershipAcknowledged: false,
        initiatorResources: [],
        universityResources: [],
        uvt_restrictions: [],
        uvt_category: null,
        selected_learning_outcomes: [],
    });
    const [errors, setErrors] = useState({});
    const [backendErrors, setBackendErrors] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [previewData, setPreviewData] = useState(null);
    const [uvtCategories, setUvtCategories] = useState([]);
    const [noteDialogOpen, setNoteDialogOpen] = useState(false);
    const [revisionField, setRevisionField] = useState("");
    const [revisionFieldOther, setRevisionFieldOther] = useState("");
    const [revisionSuggestion, setRevisionSuggestion] = useState("");
    const previewDocUrlsRef = useRef([]);
    const stepContentRef = useRef(null);

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
    const hasSelectedParentCall = Boolean(formData.uvt_category);

    useEffect(() => {
        if (stepContentRef.current) stepContentRef.current.scrollTop = 0;
    }, [currentStep]);

    useEffect(() => {
        fetchIndustries()
            .then(data => {
                setFormData(fd => ({ ...fd, industries: data }));
            })
            .catch(console.error);

        fetchUserInfo()
            .then(user =>
                setFormData(fd => ({
                    ...fd,
                    author: `${user.first_name} ${user.last_name}`,
                    permissions: Array.isArray(user.permissions) ? user.permissions : [],
                    currentUser: user ? { first_name: user.first_name, last_name: user.last_name, email: user.email, permissions: user.permissions || [] } : null,
                }))
            )
            .catch(console.error);
    }, []);

    useEffect(() => {
        fetchUvtCategories()
            .then(list => setUvtCategories(Array.isArray(list) ? list : []))
            .catch(() => setUvtCategories([]));
    }, []);

    const editCategorySettings = uvtCategories.find(c => c.slug === formData.uvt_category || String(c.id) === String(formData.uvt_category));

    useEffect(() => {
        if (project && formData.industries.length > 0) {
            // Match industry code logic
            let industryCode = "";
            if (project.industrie) {
                if (typeof project.industrie === 'object') {
                    industryCode = project.industrie.code || "";
                } else {
                    const found = formData.industries.find(i => i.id === project.industrie);
                    if (found) industryCode = found.code;
                    else {
                        const foundByLabel = formData.industries.find(i => i.label === project.domain);
                        if (foundByLabel) industryCode = foundByLabel.code;
                        else if (project.domain) industryCode = project.domain;
                    }
                }
            } else if (project.domain) {
                const found = formData.industries.find(i => i.label === project.domain);
                industryCode = found ? found.code : project.domain;
            }

            const baseUrl = (typeof window !== "undefined" && window.location?.origin) ? window.location.origin : "";
            const existingDocs = (project.documents || []).map((path) => ({
                path,
                name: path.split("/").pop() || path,
                isExisting: true,
                previewUrl: `${baseUrl}/media/${path}`,
            }));
            // Normalize questions to [{ text: "..." }] (StepQuestions expects .text); single object -> wrap in array
            const toList = (v) => Array.isArray(v) ? v : v && typeof v === "object" && v !== null ? [v] : [];
            const norm = (arr) => toList(arr).map((q) =>
                typeof q === "string" ? { text: q } : { text: q?.text ?? q?.question ?? "" }
            );
            const application_questions = norm(project.application_questions);
            const team_application_questions = norm(project.team_application_questions);
            const milestones = toList(project.milestones).filter((m) => m && typeof m === "object" && m.date != null && m.title != null);
            const contact_persons = toList(project.contact_persons).filter((c) => c && typeof c === "object" && (c.name != null || c.email != null)).map((c) => ({ name: c.name || "", email: c.email || "" }));
            const initiatorResources = normalizeLeadershipResources(project.initiator_resources);
            const universityResources = normalizeLeadershipResources(project.university_resources);
            const rawUvt = project.uvt_restrictions;
            const uvt_restrictions = Array.isArray(rawUvt) ? rawUvt : (rawUvt && typeof rawUvt === "object" ? [rawUvt] : []);
            setFormData(prev => ({
                ...prev,
                projectName: project.nume || project.title,
                domain: industryCode,
                startDate: project.data_inceput || project.start,
                endDate: project.data_final || project.end,
                description: project.descriere || project.description,
                teamSize: project.nr_max_de_utilizatori ?? project.size ?? project.team_size ?? project.post?.size ?? 1,
                application_questions,
                team_application_questions,
                milestones,
                contact_persons,
                leadershipAcknowledged: Boolean(project.leadership_acknowledged),
                initiatorResources,
                universityResources,
                documents: existingDocs,
                uvt_restrictions,
                uvt_category: (project.uvt_category_details && project.uvt_category_details.slug) || (project.uvt_category && typeof project.uvt_category === 'object' && project.uvt_category.slug) || (typeof project.uvt_category === 'number' ? null : project.uvt_category) || null,
                selected_learning_outcomes: Array.isArray(project.selected_learning_outcomes) ? project.selected_learning_outcomes : [],
            }));
        }
    }, [project, formData.industries]);

    const steps = hasSelectedParentCall
        ? [STEP_GENERAL, STEP_UVT, STEP_DESCRIPTION, STEP_RESOURCES, STEP_QUESTIONS, STEP_FINAL]
        : [STEP_GENERAL, STEP_DESCRIPTION, STEP_RESOURCES, STEP_QUESTIONS, STEP_TEAM];

    const getCurrentIndustryId = () => {
        const ind = formData.industries.find(i => i.code === formData.domain);
        return ind ? ind.id : null;
    };

    const handlePreview = () => {
        previewDocUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
        previewDocUrlsRef.current = [];
        const docs = (formData.documents || []).map((d) => {
            const file = d instanceof File ? d : d?.file;
            const name = d?.name || file?.name || "Document";
            const previewUrl = d?.previewUrl || (file && URL.createObjectURL(file));
            if (file && !d?.previewUrl) previewDocUrlsRef.current.push(previewUrl);
            return { name, previewUrl: previewUrl || "" };
        });
        setPreviewData({
            ...formData,
            id: project?.id,
            documents: docs,
        });
        setIsPreviewOpen(true);
    };

    const handlePreviewClose = () => {
        previewDocUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
        previewDocUrlsRef.current = [];
        setIsPreviewOpen(false);
    };

    const handleSave = async () => {
        setBackendErrors(null);
        const contactList = formData.contact_persons || [];
        const withEmail = contactList.filter((cp) => (cp.email || '').trim());
        const hasInvalidEmail = withEmail.some((cp) => !isValidEmail(cp.email));
        const validContacts = contactList.filter((cp) => (cp.name || '').trim() && (cp.email || '').trim() && isValidEmail(cp.email));
        if (hasInvalidEmail) {
            setErrors({ contact_persons: "Please enter a valid email address for each contact person." });
            const descIdx = steps.findIndex((s) => s.label === "Description");
            if (descIdx >= 0) setCurrentStep(descIdx);
            return;
        }
        if (validContacts.length === 0) {
            setErrors({ contact_persons: "At least one contact person (name and email) is required." });
            const descIdx = steps.findIndex((s) => s.label === "Description");
            if (descIdx >= 0) setCurrentStep(descIdx);
            return;
        }
        if (hasPartialLeadershipResources(formData.initiatorResources)) {
            setErrors({ initiatorResources: "Complete or remove each initiator resource entry." });
            const resourcesIdx = steps.findIndex((s) => s.label === "Leadership & Resources");
            if (resourcesIdx >= 0) setCurrentStep(resourcesIdx);
            return;
        }
        if (hasPartialLeadershipResources(formData.universityResources)) {
            setErrors({ universityResources: "Complete or remove each university resource request." });
            const resourcesIdx = steps.findIndex((s) => s.label === "Leadership & Resources");
            if (resourcesIdx >= 0) setCurrentStep(resourcesIdx);
            return;
        }
        const ms = formData.milestones || [];
        if (formData.startDate && formData.endDate && ms.length > 0) {
            const firstDate = (ms[0] && ms[0].date) ? (ms[0].date || '').trim() : '';
            if (!firstDate) {
                setErrors({ milestones: "Application deadline date is required." });
                const generalIdx = steps.findIndex((s) => s.label === "General Info");
                if (generalIdx >= 0) setCurrentStep(generalIdx);
                return;
            }
            const d = new Date(firstDate);
            const start = new Date(formData.startDate);
            const end = new Date(formData.endDate);
            if (d < start || d > end) {
                setErrors({ milestones: "Application deadline must be between start and end date." });
                const generalIdx = steps.findIndex((s) => s.label === "General Info");
                if (generalIdx >= 0) setCurrentStep(generalIdx);
                return;
            }
        }
        setIsSaving(true);

        try {
            const industryId = getCurrentIndustryId();
            const initiatorResources = getCompletedLeadershipResources(formData.initiatorResources);
            const universityResources = getCompletedLeadershipResources(formData.universityResources);
            const initialPaths = project.documents || [];
            const keptExistingPaths = (formData.documents || [])
                .filter((d) => d.isExisting && d.path)
                .map((d) => d.path);
            const documents_to_remove = initialPaths.filter((p) => !keptExistingPaths.includes(p));
            const newFileItems = (formData.documents || []).filter(
                (d) => d instanceof File || (d && d.file instanceof File)
            );
            const hasFiles = newFileItems.length > 0;
            const hasDocumentsToRemove = documents_to_remove.length > 0;

            let payload;

            if (hasFiles) {
                payload = new FormData();
                if (industryId) payload.append("industrie", industryId);
                payload.append("nume", formData.projectName);
                payload.append("descriere", formData.description);
                payload.append("data_inceput", formData.startDate);
                payload.append("data_final", formData.endDate);
                payload.append("nr_max_de_utilizatori", parseInt(formData.teamSize, 10));

                payload.append("application_questions", JSON.stringify(formData.application_questions || []));
                payload.append("team_application_questions", JSON.stringify(formData.team_application_questions || []));
                payload.append("milestones", JSON.stringify(formData.milestones || []));
                payload.append("contact_persons", JSON.stringify(formData.contact_persons || []));
                payload.append("leadership_acknowledged", formData.leadershipAcknowledged ? "true" : "false");
                payload.append("initiator_resources", JSON.stringify(initiatorResources));
                payload.append("university_resources", JSON.stringify(universityResources));

                if (formData.uvt_restrictions && formData.uvt_restrictions.length > 0) {
                    payload.append("uvt_restrictions", JSON.stringify(formData.uvt_restrictions));
                } else {
                    payload.append("uvt_restrictions", JSON.stringify([]));
                }
                payload.append("uvt_category", formData.uvt_category || "");
                payload.append("selected_learning_outcomes", JSON.stringify(formData.selected_learning_outcomes || []));

                if (hasDocumentsToRemove) {
                    payload.append("documents_to_remove", JSON.stringify(documents_to_remove));
                }
                newFileItems.forEach((item) => {
                    const file = item instanceof File ? item : item.file;
                    if (file) payload.append("documents", file);
                });
            } else {
                payload = {
                    industrie: industryId,
                    nume: formData.projectName,
                    descriere: formData.description,
                    data_inceput: formData.startDate,
                    data_final: formData.endDate,
                    nr_max_de_utilizatori: parseInt(formData.teamSize, 10),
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
                if (hasDocumentsToRemove) {
                    payload.documents_to_remove = documents_to_remove;
                }
            }

            let updated;
            if (revisionMode) {
                const formattedRevisionNote = buildRevisionNote(revisionField, revisionSuggestion, revisionFieldOther);
                if (payload instanceof FormData) {
                    payload.append("revision_note", formattedRevisionNote);
                } else {
                    payload = { ...payload, revision_note: formattedRevisionNote };
                }
                updated = await requestPostRevision(project.id, payload);
            } else {
                updated = await updatePost(project.id, payload, { skipNotifications: silentEdit || undefined });
            }
            if (onUpdateSuccess) {
                onUpdateSuccess(updated);
            }
        } catch (err) {
            console.error("Update error", err);
            const data = err.response?.data;
            let errorMsg = "Update failed.";

            if (data) {
                if (data.error) {
                    errorMsg = data.error;
                    if (data.hours_remaining) errorMsg += ` (${Math.round(data.hours_remaining)} hours remaining)`;
                } else if (data.general) {
                    errorMsg = Array.isArray(data.general) ? data.general.join(", ") : data.general;
                } else {
                    // Try to flatten generic field errors
                    // e.g. { data_inceput: ["Error"], nume: ["Error"] }
                    const fieldErrors = Object.entries(data).map(([key, msgs]) => {
                        const msgText = Array.isArray(msgs) ? msgs.join(" ") : String(msgs);
                        return `${key}: ${msgText}`;
                    });
                    if (fieldErrors.length > 0) {
                        errorMsg = fieldErrors.join(" | ");
                    }
                }
            }
            setBackendErrors({ general: [errorMsg] });
        } finally {
            setIsSaving(false);
        }
    };

    const getSaveButtonStyle = () => ({
        background: "linear-gradient(90deg, #3daa4a 0%, #064b76 100%)",
        color: "#fff",
        fontWeight: 600,
        borderRadius: "20px",
        px: 6,
        py: 1.5,
        boxShadow: "0 4px 12px rgba(61, 170, 74, 0.3)",
        border: "0",
        outline: "none",
        textTransform: "none", // Keep text clean if needed
        transition: "background 0.3s ease, transform 0.3s ease, box-shadow 0.3s ease",
        "&:hover": {
            background: "linear-gradient(90deg, #4bc05a 0%, #0a5a8a 100%)",
            boxShadow: "0 6px 16px rgba(61, 170, 74, 0.4)",
            transform: "translateY(-2px)",
            border: "0",
            color: "#fff" // Ensure text remains white on hover
        },
        "&:disabled": {
            background: "#555",
            color: "#aaa",
            cursor: "not-allowed",
            boxShadow: "none"
        }
    });

    const getCancelButtonStyle = () => ({
        borderRadius: '20px',
        color: 'rgba(255,255,255,0.7)',
        borderColor: 'rgba(255,255,255,0.3)',
        px: 4,
        py: 1.5,
        "&:hover": { borderColor: 'white', color: 'white', bgcolor: 'rgba(255,255,255,0.05)' }
    });

    return (
        <Box display="flex" flexDirection={{ xs: "column", md: "row" }} height="100%" bgcolor="transparent">
            {/* Custom Sidebar for Navigation - width 270px like original */}
            {!isMobile && (
                <Paper
                    elevation={0}
                    sx={{
                        width: 270, // Exact match
                        backgroundColor: "#064b76",
                        backgroundImage: "linear-gradient(180deg, #064b76 0%, #3daa4a 100%)",
                        borderRadius: 0,
                        borderRight: "1px solid rgba(255,255,255,0.1)",
                        display: "flex",
                        flexDirection: "column",
                        pt: 8,
                        pb: 2
                    }}
                >
                    <Typography variant="h6" color="white" align="center" fontWeight="bold" mb={4} sx={{ letterSpacing: 1 }}>
                        Step Progress
                    </Typography>
                    <List component="nav" sx={{ px: 2 }}>
                        {steps.map((step, index) => {
                            const isActive = currentStep === index;
                            return (
                                <ListItemButton
                                    key={index}
                                    onClick={() => setCurrentStep(index)}
                                    selected={isActive}
                                    sx={{
                                        mb: 1.5,
                                        borderRadius: "12px",
                                        backgroundColor: isActive ? "rgba(255,255,255,0.2)" : "transparent",
                                        "&:hover": {
                                            backgroundColor: "rgba(255,255,255,0.1)",
                                        },
                                        "&.Mui-selected": {
                                            backgroundColor: "rgba(255,255,255,0.25)",
                                            "&:hover": { backgroundColor: "rgba(255,255,255,0.3)" }
                                        },
                                        border: isActive ? "1px solid rgba(255,255,255,0.3)" : "1px solid transparent",
                                        transition: "all 0.2s ease"
                                    }}
                                >
                                    <ListItemIcon sx={{ color: "white", minWidth: 40 }}>
                                        {step.icon}
                                    </ListItemIcon>
                                    <ListItemText
                                        primary={step.label}
                                        primaryTypographyProps={{
                                            fontWeight: isActive ? 700 : 500,
                                            color: "white",
                                            fontSize: "0.95rem"
                                        }}
                                    />
                                    {isActive && <ArrowForwardIosIcon sx={{ color: "white", fontSize: 14 }} />}
                                </ListItemButton>
                            );
                        })}
                    </List>
                </Paper>
            )}

            {isMobile && (
                <StepTopBarMUI currentStep={currentStep} steps={steps.map(s => s.label)} />
            )}

            <Box
                ref={stepContentRef}
                flexGrow={1}
                p={{ xs: 2, md: 4 }}
                sx={{ maxHeight: '100%', overflowY: 'auto', position: 'relative', display: 'flex', flexDirection: 'column' }}
            >
                {/* Error Banner */}
                {backendErrors && (
                    <Paper
                        sx={{
                            p: 2,
                            mb: 2,
                            bgcolor: 'rgba(211, 47, 47, 0.1)',
                            border: '1px solid #ef5350',
                            color: '#ffcdd2'
                        }}
                    >
                        {backendErrors.general.map((msg, i) => (
                            <Typography key={i} variant="body2">• {msg}</Typography>
                        ))}
                    </Paper>
                )}

                {/* Content Area - stretches to fill available space */}
                <Box sx={{ color: 'white', flexGrow: 1, mt: 4 }}>
                    {currentStep === 0 && (
                        <StepOne data={formData} setData={setFormData} errors={errors} userPermissions={formData.permissions || []} isEditMode={true} uvtCategories={uvtCategories} />
                    )}
                    {hasSelectedParentCall && currentStep === 1 && (
                        <StepFacultyRestrictions data={formData} setData={setFormData} categorySettings={editCategorySettings} />
                    )}
                    {currentStep === (hasSelectedParentCall ? 2 : 1) && (
                        <StepTwo data={formData} setData={setFormData} errors={errors} currentUser={formData.currentUser} isEditMode={true} />
                    )}
                    {currentStep === (hasSelectedParentCall ? 3 : 2) && (
                        <StepLeadershipResources data={formData} setData={setFormData} errors={errors} />
                    )}
                    {currentStep === (hasSelectedParentCall ? 4 : 3) && (
                        <StepQuestions data={formData} setData={setFormData} isEditMode={true} categorySettings={editCategorySettings} />
                    )}
                    {currentStep === (hasSelectedParentCall ? 5 : 4) && (
                        <StepThree
                            data={formData}
                            setData={setFormData}
                            errors={errors}
                            onPreview={handlePreview}
                            hideSubmit={true}
                            isEditMode={true}
                            categorySettings={editCategorySettings}
                        />
                    )}
                </Box>

                {/* Bottom Action Buttons - Similar to Create Project flow */}
                <Box
                    display="flex"
                    flexDirection={{ xs: "column", sm: "row" }}
                    justifyContent="center"
                    alignItems="stretch"
                    gap={2}
                    mt={4}
                    pb={{ xs: 3, sm: 2 }}
                    sx={{
                        width: "100%",
                        maxWidth: { xs: "100%", sm: 360 },
                        mx: "auto",
                    }}
                >
                    <Button
                        variant="outlined"
                        onClick={onClose}
                        fullWidth={isMobile}
                        sx={{ ...getCancelButtonStyle(), ...(isMobile ? { minHeight: 48 } : {}) }}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={revisionMode ? () => setNoteDialogOpen(true) : handleSave}
                        fullWidth={isMobile}
                        sx={{ ...getSaveButtonStyle(), ...(isMobile ? { minHeight: 48 } : {}) }}
                        startIcon={isSaving ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                        disabled={isSaving}
                    >
                        {isSaving
                            ? (revisionMode ? "Sending..." : "Saving...")
                            : (revisionMode ? "Send back to challenger" : "Save Changes")}
                    </Button>
                </Box>

            </Box>

            <Dialog
                open={noteDialogOpen}
                onClose={() => { if (!isSaving) setNoteDialogOpen(false); }}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle>Send challenge back for revision</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                        Your edits will be applied and the challenge will be returned to the challenger
                        for re-approval. Add the field you want changed and the exact suggested change.
                    </Typography>
                    <TextField
                        autoFocus
                        fullWidth
                        select
                        label="Wizard field to revise"
                        helperText="Select the field the challenger needs to update."
                        value={revisionField}
                        onChange={(e) => {
                            const nextValue = e.target.value;
                            setRevisionField(nextValue);
                            if (nextValue !== "Other") {
                                setRevisionFieldOther("");
                            }
                        }}
                        disabled={isSaving}
                        sx={{ mb: 2 }}
                    >
                        {REVISION_FIELD_OPTIONS.map((option) => (
                            <MenuItem key={option} value={option}>{option}</MenuItem>
                        ))}
                    </TextField>
                    {revisionField === "Other" && (
                        <TextField
                            fullWidth
                            label="Custom field"
                            placeholder="e.g. Beneficiary profile"
                            value={revisionFieldOther}
                            onChange={(e) => setRevisionFieldOther(e.target.value)}
                            disabled={isSaving}
                            sx={{ mb: 2 }}
                        />
                    )}
                    <TextField
                        fullWidth
                        multiline
                        minRows={3}
                        label="Suggested change"
                        placeholder="e.g. Clarify the expected outcome and add the delivery deadline."
                        value={revisionSuggestion}
                        onChange={(e) => setRevisionSuggestion(e.target.value)}
                        disabled={isSaving}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setNoteDialogOpen(false)} disabled={isSaving}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={async () => { setNoteDialogOpen(false); await handleSave(); }}
                        disabled={isSaving || !(revisionField.trim() && revisionSuggestion.trim() && (revisionField !== "Other" || revisionFieldOther.trim()))}
                        startIcon={isSaving ? <CircularProgress size={18} color="inherit" /> : null}
                    >
                        {isSaving ? "Sending..." : "Send back"}
                    </Button>
                </DialogActions>
            </Dialog>

            <PreviewDialog
                open={isPreviewOpen}
                data={previewData}
                onClose={handlePreviewClose}
                hideParticipantsTab={true}
            />
        </Box>
    );
};

export default EditProjectWizard;
