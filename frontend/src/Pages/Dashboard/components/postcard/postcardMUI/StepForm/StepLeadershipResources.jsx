import React from "react";
import {
    Box,
    Button,
    Checkbox,
    FormControlLabel,
    IconButton,
    Paper,
    Stack,
    TextField,
    Typography,
} from "@mui/material";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import HandymanIcon from "@mui/icons-material/Handyman";
import SchoolIcon from "@mui/icons-material/School";
import { normalizeLeadershipResources } from "../utils/leadershipResources.js";

const shellFieldSx = {
    "& .MuiOutlinedInput-root": {
        backgroundColor: "#1e2a3a",
        borderRadius: 2,
        "& .MuiOutlinedInput-notchedOutline": {
            borderColor: "rgba(255,255,255,0.2) !important",
            borderWidth: "1px !important",
        },
        "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: "rgba(255,255,255,0.4) !important",
        },
        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: "#3daa4a !important",
        },
    },
    "& .MuiInputLabel-root": {
        color: "rgba(255,255,255,0.7)",
    },
    "& .MuiInputLabel-root.Mui-focused": {
        color: "#3daa4a",
    },
};

const sectionSx = {
    p: { xs: 2, sm: 2.5 },
    borderRadius: 3,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(255,255,255,0.04)",
};

const rowSx = {
    p: 2,
    borderRadius: 2,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(10,15,30,0.35)",
};

const SECTION_CONFIG = {
    initiatorResources: {
        title: "Resources the initiator will employ",
        description: "List the concrete assets, expertise, access, people, or budget you are already committing to move this challenge forward.",
        icon: <HandymanIcon sx={{ color: "#64b5f6" }} />,
        resourceLabel: "Resource you will bring",
        detailsLabel: "How this resource will be used",
        placeholder: "Example: Field access, expert time, prototype budget, internal data, implementation partner.",
    },
    universityResources: {
        title: "Resources requested from the university",
        description: "List the support you expect from the university side so the collaboration can be delivered well.",
        icon: <SchoolIcon sx={{ color: "#ffcc80" }} />,
        resourceLabel: "Requested university resource",
        detailsLabel: "Expected support or constraints",
        placeholder: "Example: Mentors, lab access, student team composition, research support, validation space.",
    },
};

const getEditableRows = (value) => {
    const rows = normalizeLeadershipResources(value);
    return rows.length > 0 ? rows : [{ title: "", details: "" }];
};

const StepLeadershipResources = ({ data, setData, errors = {} }) => {
    const updateRows = (field, nextRows) => {
        setData((prev) => ({ ...prev, [field]: nextRows }));
    };

    const updateRowField = (field, index, key, value) => {
        const nextRows = getEditableRows(data[field]).map((row, rowIndex) => (
            rowIndex === index ? { ...row, [key]: value } : row
        ));
        updateRows(field, nextRows);
    };

    const addRow = (field) => {
        updateRows(field, [...getEditableRows(data[field]), { title: "", details: "" }]);
    };

    const removeRow = (field, index) => {
        const currentRows = getEditableRows(data[field]);
        const nextRows = currentRows.filter((_, rowIndex) => rowIndex !== index);
        updateRows(field, nextRows);
    };

    return (
        <Box sx={{ maxWidth: 760, mx: "auto", px: { xs: 0.5, sm: 0 } }}>
            <Box sx={{ textAlign: "center", mt: 4, mb: 3 }}>
                <Typography variant="h4" fontWeight={700} color="white" mb={1}>
                    Leadership & resources
                </Typography>
                <Typography variant="body2" color="rgba(255,255,255,0.72)" sx={{ maxWidth: 620, mx: "auto" }}>
                    Confirm that you will lead the project, then describe what you are bringing and what you need from the university side.
                </Typography>
            </Box>

            <Paper sx={{ ...sectionSx, mb: 3 }}>
                <FormControlLabel
                    control={
                        <Checkbox
                            checked={Boolean(data.leadershipAcknowledged)}
                            onChange={(event) => setData((prev) => ({ ...prev, leadershipAcknowledged: event.target.checked }))}
                            sx={{ color: "rgba(255,255,255,0.7)", "&.Mui-checked": { color: "#7bd389" } }}
                        />
                    }
                    label={
                        <Box>
                            <Typography fontWeight={700} color="white" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                                <AssignmentTurnedInIcon sx={{ color: "#7bd389" }} />
                                I acknowledge that I will lead this project and coordinate its delivery.
                            </Typography>
                            <Typography variant="body2" color="rgba(255,255,255,0.7)" mt={0.5}>
                                This confirms the initiator remains responsible for steering the challenge from kickoff to outcome.
                            </Typography>
                        </Box>
                    }
                    sx={{ alignItems: "flex-start", m: 0 }}
                />
                {errors.leadershipAcknowledged && (
                    <Typography color="error" mt={1.5} fontSize="0.9rem">
                        {errors.leadershipAcknowledged}
                    </Typography>
                )}
            </Paper>

            <Stack spacing={3}>
                {Object.entries(SECTION_CONFIG).map(([field, config]) => {
                    const rows = getEditableRows(data[field]);
                    const fieldError = errors[field];

                    return (
                        <Paper key={field} sx={sectionSx}>
                            <Typography variant="h6" fontWeight={700} color="white" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                                {config.icon}
                                {config.title}
                            </Typography>
                            <Typography variant="body2" color="rgba(255,255,255,0.72)" mt={0.75} mb={2}>
                                {config.description}
                            </Typography>

                            <Stack spacing={2}>
                                {rows.map((row, index) => (
                                    <Paper key={`${field}-${index}`} sx={rowSx}>
                                        <Stack spacing={1.5}>
                                            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
                                                <Typography fontWeight={700} color="white">
                                                    Entry {index + 1}
                                                </Typography>
                                                <IconButton
                                                    onClick={() => removeRow(field, index)}
                                                    disabled={rows.length === 1 && !row.title && !row.details}
                                                    sx={{ color: "rgba(255,255,255,0.72)" }}
                                                >
                                                    <DeleteOutlineIcon />
                                                </IconButton>
                                            </Box>

                                            <TextField
                                                fullWidth
                                                label={config.resourceLabel}
                                                value={row.title}
                                                onChange={(event) => updateRowField(field, index, "title", event.target.value)}
                                                sx={shellFieldSx}
                                            />
                                            <TextField
                                                fullWidth
                                                multiline
                                                minRows={3}
                                                label={config.detailsLabel}
                                                value={row.details}
                                                onChange={(event) => updateRowField(field, index, "details", event.target.value)}
                                                helperText={config.placeholder}
                                                sx={shellFieldSx}
                                            />
                                        </Stack>
                                    </Paper>
                                ))}
                            </Stack>

                            <Button
                                startIcon={<AddCircleOutlineIcon />}
                                variant="outlined"
                                onClick={() => addRow(field)}
                                sx={{ mt: 2, borderColor: "rgba(255,255,255,0.24)", color: "white", textTransform: "none" }}
                            >
                                Add another entry
                            </Button>

                            {fieldError && (
                                <Typography color="error" mt={1.5} fontSize="0.9rem">
                                    {fieldError}
                                </Typography>
                            )}
                        </Paper>
                    );
                })}
            </Stack>
        </Box>
    );
};

export default StepLeadershipResources;