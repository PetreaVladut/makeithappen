// StepTopBarMUI.jsx
import React from "react";
import {
    Box,
    Stepper,
    Step,
    StepLabel,
    Tooltip,
    useTheme,
    useMediaQuery,
    Typography,
} from "@mui/material";
import { motion } from "framer-motion";
import { styled } from "@mui/material/styles";
import CheckIcon from "@mui/icons-material/Check";

// Wizard steps
const steps = [
    { label: "Share Idea", tooltip: "Brief summary of your idea" },
    { label: "Add Description", tooltip: "Provide more details" },
    { label: "Add Questions", tooltip: "Setup application questions" },
    { label: "Final Step", tooltip: "Confirm and submit" },
];

// Icon personalizat pentru step cu glow
const CustomStepIconRoot = styled(motion.div)(({ ownerState }) => ({
    color: ownerState.active || ownerState.completed ? "#C7DA2C" : "#999",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    "& .circle": {
        width: 14,
        height: 14,
        borderRadius: "50%",
        backgroundColor: "#C7DA2C",
        boxShadow: ownerState.active
            ? "0 0 10px 4px rgba(199, 218, 44, 0.6)"
            : "none",
    },
}));

const CustomStepIcon = (props) => {
    const { active, completed } = props;

    return (
        <CustomStepIconRoot
            layout
            initial={{ scale: 0.8 }}
            animate={{ scale: active ? 1.3 : 1 }}
            transition={{ duration: 0.3 }}
            ownerState={{ active, completed }}
        >
            {completed ? (
                <CheckIcon sx={{ fontSize: 18, color: "#C7DA2C" }} />
            ) : (
                <div className="circle" />
            )}
        </CustomStepIconRoot>
    );
};

const StepTopBarMUI = ({ currentStep, onStepChange }) => {
    const theme = useTheme();
    const isSmall = useMediaQuery(theme.breakpoints.down("sm"));

    return (
        <Box
            component={motion.div}
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            sx={{
                width: "100%",
                px: 2,
                py: 1,
                bgcolor: "rgba(0,0,0,0.3)",
                backdropFilter: "blur(8px)",
                borderBottom: "1px solid rgba(255,255,255,0.1)",
                zIndex: 1000,
            }}
        >
            <Stepper
                activeStep={currentStep}
                alternativeLabel
                connector={null}
                sx={{
                    "& .MuiStepLabel-label": {
                        display: "none",
                    },
                }}
            >
                {steps.map((step, index) => (
                    <Step key={index}>
                        <Tooltip
                            title={step.tooltip}
                            arrow
                            disableHoverListener={!isSmall}
                            componentsProps={{
                                tooltip: {
                                    sx: {
                                        bgcolor: "grey.900",
                                        color: "white",
                                        fontSize: 12,
                                        borderRadius: 1,
                                        boxShadow: 2,
                                    },
                                },
                            }}
                        >
                            <StepLabel
                                StepIconComponent={CustomStepIcon}
                                onClick={() => onStepChange?.(index)}
                            />
                        </Tooltip>
                    </Step>
                ))}
            </Stepper>
        </Box>
    );
};

export default StepTopBarMUI;
