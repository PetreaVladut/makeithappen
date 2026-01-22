import React, { useState, useEffect } from "react";
import {
    Box,
    Button,
    Typography,
    useTheme,
    useMediaQuery
} from "@mui/material";
import CelebrationIcon from "@mui/icons-material/Celebration";
import StepSideBarMUI from "../StepSideBarMUI.jsx";
import StepTopBarMUI from "../StepTopBarMUI.jsx";
import StepOne from "./StepOne.jsx";
import StepTwo from "./StepTwo.jsx";
import StepThree from "./StepThree.jsx";
import StepQuestions from "./StepQuestions.jsx";
import { fetchIndustries, fetchUserInfo, createPost } from "../Services/api";

const steps = ["Share Idea", "Add Description", "Add Questions", "Final Step", "Success"];

const ProjectWizard = ({ onSubmit, onPreview }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [formData, setFormData] = useState({
        industries: [],
        author: null,
        documents: []
    });
    const [errors, setErrors] = useState({});
    const [backendErrors, setBackendErrors] = useState(null);

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    useEffect(() => {
        fetchIndustries()
            .then(data => setFormData(fd => ({ ...fd, industries: data })))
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

    const validateStep = () => {
        const newErrors = {};
        const { projectName, domain, startDate, endDate, description, teamSize } = formData;

        if (currentStep === 0) {
            if (!projectName) newErrors.projectName = "Project name is required.";
            if (!domain) newErrors.domain = "Domain is required.";
            if (!startDate) newErrors.startDate = "Start date is required.";
            if (!endDate) newErrors.endDate = "End date is required.";
            if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
                newErrors.endDate = "End date must be after start date.";
            }
        }

        if (currentStep === 1 && !description) {
            newErrors.description = "Description is required.";
        }

        if (currentStep === 3 && (!Number.isInteger(formData.teamSize) || formData.teamSize < 1)) {
            newErrors.teamSize = "Team size must be at least 1.";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleNext = async () => {
        const isFinalStep = currentStep === steps.length - 2;

        if (!validateStep()) return;

        if (!isFinalStep) {
            setCurrentStep(prev => prev + 1);
        } else {
            try {
                const industry = formData.industries.find(i => i.code === formData.domain);
                const hasDocuments = formData.documents && formData.documents.length > 0;

                let payload;
                if (hasDocuments) {
                    payload = new FormData();
                    payload.append("industrie", industry?.id);
                    payload.append("nume", formData.projectName);
                    payload.append("descriere", formData.description);
                    payload.append("data_inceput", formData.startDate);
                    payload.append("data_final", formData.endDate);
                    payload.append("nr_max_de_utilizatori", parseInt(formData.teamSize, 10));
                    if (formData.application_questions) {
                        payload.append("application_questions", JSON.stringify(formData.application_questions));
                    }
                    if (formData.team_application_questions) {
                        payload.append("team_application_questions", JSON.stringify(formData.team_application_questions));
                    }
                    if (formData.milestones && formData.milestones.length > 0) {
                        payload.append("milestones", JSON.stringify(formData.milestones));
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
                        nr_max_de_utilizatori: parseInt(formData.teamSize, 10),
                        application_questions: formData.application_questions || [],
                        team_application_questions: formData.team_application_questions || [],
                        milestones: formData.milestones || [],
                    };
                }

                const result = await createPost(payload);
                setCurrentStep(steps.length - 1); // Success step
            } catch (err) {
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
        if (currentStep > 0 && currentStep < steps.length - 1) {
            setCurrentStep(prev => prev - 1);
        }
    };

    const handleCloseWizard = () => {
        if (onSubmit) onSubmit(null);
    };

    return (
        <Box display="flex" flexDirection={{ xs: "column", sm: "row" }} height="100%">
            {!isMobile && (
                <StepSideBarMUI currentStep={currentStep} steps={steps} />
            )}
            {isMobile && (
                <StepTopBarMUI currentStep={currentStep} />
            )}

            <Box
                flexGrow={1}
                p={isMobile ? 2 : 4}
                sx={{ maxHeight: '100vh', overflowY: 'auto', pr: 1 }}
            >
                {currentStep === 0 && (
                    <StepOne data={formData} setData={setFormData} errors={errors} />
                )}
                {currentStep === 1 && (
                    <StepTwo data={formData} setData={setFormData} errors={errors} />
                )}
                {currentStep === 2 && (
                    <StepQuestions data={formData} setData={setFormData} />
                )}
                {currentStep === 3 && (
                    <StepThree
                        data={formData}
                        setData={setFormData}
                        errors={errors}
                        onPreview={() => onPreview(formData)}
                    />
                )}
                {currentStep === 4 && (
                    <Box
                        sx={{
                            minHeight: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textAlign: 'center',
                            px: 4,
                        }}
                    >
                        <Typography variant="h4" color="success.main" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <CelebrationIcon sx={{ color: '#ffc107' }} />
                            The post has been successfully submitted for review!
                        </Typography>
                        <Typography color="#fff" mb={3}>
                            Our team will verify your submission and approve it shortly.
                        </Typography>
                        <Button variant="contained" sx={getNextButtonStyle()} onClick={handleCloseWizard}>
                            Close
                        </Button>
                    </Box>
                )}

                {currentStep < steps.length - 1 && (
                    <Box mt={5} display="flex" justifyContent="center" gap={2}>
                        {currentStep > 0 && (
                            <Button
                                variant="contained"
                                onClick={handleBack}
                                sx={getBackButtonStyle()}
                            >
                                Back
                            </Button>
                        )}
                        <Button
                            variant="contained"
                            onClick={handleNext}
                            sx={getNextButtonStyle()}
                        >
                            {currentStep === steps.length - 2 ? "Finish" : "Next"}
                        </Button>
                    </Box>
                )}

                {backendErrors && (
                    <Box mt={2} sx={{ maxWidth: 400, textAlign: "center" }}>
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

// Back button: albastru → verde
const getBackButtonStyle = () => ({
    background: "linear-gradient(90deg, #064b76 0%, #3daa4a 100%)",
    color: "rgba(255, 255, 255, 0.7)",
    fontWeight: 600,
    borderRadius: "20px",
    px: 4,
    py: 1.5,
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

// Next button: verde → albastru
const getNextButtonStyle = () => ({
    background: "linear-gradient(90deg, #3daa4a 0%, #064b76 100%)",
    color: "rgba(255, 255, 255, 0.7)",
    fontWeight: 600,
    borderRadius: "20px",
    px: 4,
    py: 1.5,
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
