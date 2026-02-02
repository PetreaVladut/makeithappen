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
    Paper
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import InfoIcon from "@mui/icons-material/Info";
import DescriptionIcon from "@mui/icons-material/Description";
import HelpIcon from "@mui/icons-material/Help";
import GroupIcon from "@mui/icons-material/Group";
import PolicyIcon from "@mui/icons-material/Policy";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";
import CloseIcon from "@mui/icons-material/Close"; // Used for mobile close button if needed

import StepTopBarMUI from "../StepTopBarMUI.jsx";
import StepOne from "./StepOne.jsx";
import StepTwo from "./StepTwo.jsx";
import StepThree from "./StepThree.jsx";
import StepQuestions from "./StepQuestions.jsx";
import StepFacultyRestrictions from "./StepFacultyRestrictions.jsx";
import PreviewDialog from "../PreviewDialog.jsx";
import { fetchIndustries, fetchUserInfo, updatePost } from "../Services/api";

const STEP_GENERAL = { label: "General Info", icon: <InfoIcon /> };
const STEP_UVT = { label: "UVT Restrictions", icon: <PolicyIcon /> };
const STEP_DESCRIPTION = { label: "Description", icon: <DescriptionIcon /> };
const STEP_QUESTIONS = { label: "Questions", icon: <HelpIcon /> };
const STEP_TEAM = { label: "Team & Final", icon: <GroupIcon /> };
const STEP_FINAL = { label: "Final", icon: <GroupIcon /> }; // UVT Collective: no team applications

const EditProjectWizard = ({ project, onClose, onUpdateSuccess }) => {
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
        is_uvt_collective: false,
        uvt_restrictions: [],
        uvt_category: null,
    });
    const [errors, setErrors] = useState({});
    const [backendErrors, setBackendErrors] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [previewData, setPreviewData] = useState(null);
    const previewDocUrlsRef = useRef([]);

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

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
                    author: `${user.first_name} ${user.last_name} (${user.username})`,
                }))
            )
            .catch(console.error);
    }, []);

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
                documents: existingDocs,
                is_uvt_collective: project.is_uvt_collective || false,
                uvt_restrictions,
                uvt_category: (project.uvt_category_details && project.uvt_category_details.slug) || (project.uvt_category && typeof project.uvt_category === 'object' && project.uvt_category.slug) || (typeof project.uvt_category === 'number' ? null : project.uvt_category) || null,
            }));
        }
    }, [project, formData.industries]);

    const steps = formData.is_uvt_collective
        ? [STEP_GENERAL, STEP_UVT, STEP_DESCRIPTION, STEP_QUESTIONS, STEP_FINAL]
        : [STEP_GENERAL, STEP_DESCRIPTION, STEP_QUESTIONS, STEP_TEAM];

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
        setIsSaving(true);
        setBackendErrors(null);

        try {
            const industryId = getCurrentIndustryId();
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

                if (formData.is_uvt_collective) {
                    payload.append("is_uvt_collective", "true");
                    if (formData.uvt_restrictions && formData.uvt_restrictions.length > 0) {
                        payload.append("uvt_restrictions", JSON.stringify(formData.uvt_restrictions));
                    }
                    payload.append("uvt_category", formData.uvt_category || "uncategorized");
                } else {
                    payload.append("is_uvt_collective", "false");
                    payload.append("uvt_restrictions", JSON.stringify([]));
                }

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
                    is_uvt_collective: formData.is_uvt_collective || false,
                    uvt_restrictions: formData.is_uvt_collective ? (formData.uvt_restrictions || []) : [],
                    uvt_category: formData.is_uvt_collective ? (formData.uvt_category || null) : null,
                };
                if (hasDocumentsToRemove) {
                    payload.documents_to_remove = documents_to_remove;
                }
            }

            const updated = await updatePost(project.id, payload);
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
                        <StepOne data={formData} setData={setFormData} errors={errors} isEditMode={true} />
                    )}
                    {formData.is_uvt_collective && currentStep === 1 && (
                        <StepFacultyRestrictions data={formData} setData={setFormData} />
                    )}
                    {currentStep === (formData.is_uvt_collective ? 2 : 1) && (
                        <StepTwo data={formData} setData={setFormData} errors={errors} isEditMode={true} />
                    )}
                    {currentStep === (formData.is_uvt_collective ? 3 : 2) && (
                        <StepQuestions data={formData} setData={setFormData} isEditMode={true} />
                    )}
                    {currentStep === (formData.is_uvt_collective ? 4 : 3) && (
                        <StepThree
                            data={formData}
                            setData={setFormData}
                            errors={errors}
                            onPreview={handlePreview}
                            hideSubmit={true}
                            isEditMode={true}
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
                        onClick={handleSave}
                        fullWidth={isMobile}
                        sx={{ ...getSaveButtonStyle(), ...(isMobile ? { minHeight: 48 } : {}) }}
                        startIcon={isSaving ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                        disabled={isSaving}
                    >
                        {isSaving ? "Saving..." : "Save Changes"}
                    </Button>
                </Box>

            </Box>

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
