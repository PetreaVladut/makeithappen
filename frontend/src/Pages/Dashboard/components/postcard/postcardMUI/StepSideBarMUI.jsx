import React from "react";
import {
    Box,
    Stepper,
    Step,
    StepLabel,
    Typography,
    Tooltip,
    Button,
    useMediaQuery,
    useTheme,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import { motion } from "framer-motion";
import CheckIcon from "@mui/icons-material/Check";


const steps = [
    { label: "Share Idea", tooltip: "Brief summary of your idea" },
    { label: "Add Description", tooltip: "Provide more details" },
    { label: "Add Questions", tooltip: "Setup application questions" },
    { label: "Final Step", tooltip: "Confirm and submit" },
];

// 🔵 Stylish glowing, animated icon
const CustomStepIconRoot = styled(motion.div)(({ theme, ownerState }) => ({
    color: ownerState.active || ownerState.completed
        ? theme.palette.primary.main
        : theme.palette.grey[500],
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    "& .circle": {
        width: 18,
        height: 18,
        borderRadius: "50%",
        backgroundColor: "#024A76",
        boxShadow: ownerState.active
            ? `0 0 8px 2px #33A74966`
            : "none",
    },
    "&::after": {
        content: '""',
        position: "absolute",
        top: 16,
        left: 6,
        width: 2,
        height: "calc(100% - 16px)",
        backgroundColor: theme.palette.grey[400],
        zIndex: -1,
    },
    "&:last-of-type::after": {
        display: "none",
    },
}));

function CustomStepIcon(props) {
    const { active, completed, className } = props;

    return (
        <CustomStepIconRoot
            layout
            initial={{ scale: 0.8 }}
            animate={{ scale: active ? 1.2 : 1 }}
            transition={{ duration: 0.3 }}
            ownerState={{ active, completed }}
            className={className}
        >
            {completed ? (
                <Box
                    sx={{
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        border: "1px solid black",
                        backgroundColor: "#1e4e27",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <CheckIcon sx={{ fontSize: 14, color: "white" }} />
                </Box>
            ) : (
                <div className="circle" />
            )}
        </CustomStepIconRoot>
    );
}



const StepSidebarMUI = ({ currentStep, onStepChange, onNext, onBack }) => {
    const theme = useTheme();
    const isSmall = useMediaQuery(theme.breakpoints.down("sm"));
    const progress = (currentStep / (steps.length)) * 100;

    return (
        <motion.div
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
        >

            <Box
                sx={{
                    width: isSmall ? 90 : 270,
                    background: "linear-gradient(to bottom,#C7DA2C,#33A749)",
                    borderRight: `1px solid ${theme.palette.divider}`,
                    height: "100vh",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    pt: 18,
                    px: isSmall ? 0 : 2,
                    boxShadow:
                        theme.palette.mode === "dark"
                            ? "2px 0 8px rgba(0,0,0,0.4)"
                            : "2px 0 8px rgba(0,0,0,0.05)",
                }}
            >

                {!isSmall && (
                    <Typography
                        variant="h6"
                        mb={2}
                        textAlign="center"
                        sx={{
                            color: theme.palette.text.primary,
                            fontWeight: 700,
                            letterSpacing: "0.5px",
                        }}
                    >
                        Step Progress
                    </Typography>

                )}

                {/* Progress bar */}
                {!isSmall && (
                    <Box sx={{ width: "100%", mb: 3 }}>
                        <Box
                            sx={{
                                width: "100%",
                                height: 8,
                                borderRadius: 5,
                                overflow: "hidden",
                                backgroundColor:
                                    theme.palette.mode === "dark"
                                        ? theme.palette.grey[800]
                                        : theme.palette.grey[300],
                            }}
                        >
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${progress}%` }}
                                transition={{ duration: 0.6 }}
                                style={{
                                    height: "100%",
                                    backgroundColor: "#1e4e27",
                                }}
                            />
                        </Box>
                        <Typography
                            variant="caption"
                            sx={{
                                mt: 0.5,
                                display: "block",
                                textAlign: "right",
                                color: theme.palette.text.secondary, // ✅ auto adjusts
                            }}
                        >
                            {Math.round(progress)}% complete
                        </Typography>

                    </Box>
                )}

                {/* Interactive Stepper */}
                <Stepper
                    activeStep={currentStep}
                    orientation="vertical"
                    connector={null}
                    sx={{
                        width: isSmall ? "auto" : "100%",
                        "& .MuiStepLabel-label": {
                            display: isSmall ? "none" : "block",
                            color: theme.palette.text.secondary,
                            fontSize: "0.95rem",
                            transition: "color 0.3s ease",
                            "& .MuiStepLabel-label": {
                                display: isSmall ? "none" : "block",
                                color: "#333",
                                fontSize: "0.95rem",
                                pointerEvents: "auto",
                                fontWeight: 400,
                            },
                        },
                        "& .MuiStepLabel-label.Mui-active": {
                            color: theme.palette.text.primary + " !important",
                            fontWeight: 600,
                        },
                        "& .MuiStepLabel-label.Mui-completed": {
                            color: "#444",
                        }
                    }}
                >
                    {steps.map((step, index) => (
                        <Step key={index}>
                            <Tooltip
                                title={step.tooltip}
                                placement="right"
                                arrow
                                disableHoverListener={!isSmall}
                                componentsProps={{
                                    tooltip: {
                                        sx: {
                                            bgcolor: theme.palette.mode === "dark"
                                                ? "grey.800"
                                                : "grey.100",
                                            color: theme.palette.text.primary,
                                            fontSize: 13,
                                            borderRadius: 1,
                                            boxShadow: 2,
                                        }
                                    }
                                }}
                            >

                                <StepLabel
                                    StepIconComponent={CustomStepIcon}
                                    onClick={() => onStepChange?.(index)}
                                >
                                    {step.label}
                                </StepLabel>
                            </Tooltip>
                        </Step>
                    ))}
                </Stepper>

                {/* Navigation buttons for small screens */}
                {isSmall && (
                    <Box
                        sx={{
                            mt: 4,
                            display: "flex",
                            flexDirection: "column",
                            gap: 1,
                            width: "100%",
                            px: 1,
                        }}
                    >
                        <Button
                            variant="outlined"
                            disabled={currentStep === 0}
                            onClick={onBack}
                            fullWidth
                            sx={{
                                color: theme.palette.text.primary,
                                borderColor: theme.palette.divider,
                            }}
                        />

                        <Button
                            variant="contained"
                            disabled={currentStep === steps.length - 1}
                            onClick={onNext}
                            fullWidth
                            sx={{
                                color: theme.palette.primary.contrastText, // ensures text is visible on primary bg
                            }}
                        />

                    </Box>
                )}
            </Box>
        </motion.div>
    );
};

export default StepSidebarMUI;
