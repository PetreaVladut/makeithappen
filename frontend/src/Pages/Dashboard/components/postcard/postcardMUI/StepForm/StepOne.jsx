import React from "react";
import {
    Typography,
    TextField,
    Select,
    MenuItem,
    Box,
    FormControl,
    useTheme,
    InputLabel,
    Button,
    IconButton,
    Paper,
    Checkbox,
    FormControlLabel,
} from "@mui/material";
import { Add, Delete, RocketLaunch as RocketLaunchIcon, Place } from "@mui/icons-material";
import { getCategoryIcon } from "../utils/categoryIcons.jsx";
import { LocalizationProvider, DatePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";

const StepOne = ({ data, setData, errors }) => {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";

    const milestones = data.milestones || [];

    const addMilestone = () => {
        setData({
            ...data,
            milestones: [...milestones, { title: "", date: "", is_deadline: false }]
        });
    };

    const removeMilestone = (index) => {
        const newMilestones = milestones.filter((_, i) => i !== index);
        setData({ ...data, milestones: newMilestones });
    };

    const updateMilestone = (index, field, value) => {
        const newMilestones = [...milestones];
        if (field === 'is_deadline') {
            // Only one deadline allowed
            newMilestones.forEach((m, i) => {
                m.is_deadline = i === index ? value : false;
            });
        } else {
            newMilestones[index] = { ...newMilestones[index], [field]: value };
        }
        setData({ ...data, milestones: newMilestones });
    };

    const isMilestoneValid = (milestoneDate) => {
        if (!data.startDate || !data.endDate || !milestoneDate) return true;
        const mDate = dayjs(milestoneDate);
        const start = dayjs(data.startDate);
        const end = dayjs(data.endDate);
        return mDate.isAfter(start) && mDate.isBefore(end) || mDate.isSame(start) || mDate.isSame(end);
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Box sx={{ width: "100%", maxWidth: 600, mx: "auto" }}>
                <Box sx={{ mt: 14, mb: 4, textAlign: "center" }}>
                    <Typography variant="h4" sx={{ color: "white", fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                        Share Your Project Idea
                        <RocketLaunchIcon sx={{ color: '#ff5722' }} />
                    </Typography>
                </Box>

                {/* Project Name */}
                <TextField
                    placeholder="Project Name"
                    fullWidth
                    margin="normal"
                    value={data.projectName || ""}
                    onChange={(e) =>
                        setData({ ...data, projectName: e.target.value.slice(0, 45) })
                    }
                    error={!!errors.projectName}
                    helperText={errors.projectName || "Max 45 characters"}
                    inputProps={{
                        maxLength: 45,
                        style: {
                            textAlign: "center",
                            color: isDark ? "white" : undefined,
                        },
                    }}
                />

                {/* Domain Select */}
                <FormControl
                    fullWidth
                    margin="normal"
                    error={!!errors.domain}
                    sx={{ borderRadius: 1 }}
                >
                    <InputLabel
                        id="domain-label"
                        shrink
                        sx={{
                            transform: "translate(14px, -18px) scale(0.75)",
                            color: "white",
                        }}
                    >
                        Select a domain
                    </InputLabel>

                    <Select
                        value={data.domain || ""}
                        onChange={(e) => setData({ ...data, domain: e.target.value })}
                        fullWidth
                        displayEmpty
                        notched={false}
                        sx={{
                            textAlign: "center",
                            ".MuiSelect-select": {
                                textAlign: "center",
                                py: 1.5,
                            },
                        }}
                        renderValue={(selected) => {
                            if (!selected) {
                                return (
                                    <span style={{ opacity: 0.6 }}>
                                        Select a domain
                                    </span>
                                );
                            }

                            const selectedIndustry = data.industries.find(i => i.code === selected);
                            return (
                                <span>
                                    {getCategoryIcon(selected)} {selectedIndustry?.label || selected}
                                </span>
                            );
                        }}
                    >
                        <MenuItem disabled value="">
                            <em>Select a domain</em>
                        </MenuItem>
                        {data.industries.map((ind) => (
                            <MenuItem
                                key={ind.id}
                                value={ind.code}
                            >
                                {getCategoryIcon(ind.code)} {ind.label}
                            </MenuItem>
                        ))}
                    </Select>

                    {errors.domain && (
                        <Typography
                            variant="caption"
                            color="error"
                            sx={{ pl: 1, mt: 0.5 }}
                        >
                            {errors.domain}
                        </Typography>
                    )}
                </FormControl>

                {/* Date Pickers */}
                <Box
                    display="flex"
                    flexDirection={{ xs: "column", sm: "row" }}
                    gap={2}
                    mt={3}
                >
                    {/* Start Date */}
                    <DatePicker
                        label="Start Date"
                        value={data.startDate ? dayjs(data.startDate) : null}
                        onChange={(newDate) =>
                            setData({
                                ...data,
                                startDate: newDate ? dayjs(newDate).format('YYYY-MM-DD') : null,
                            })
                        }
                        format="DD/MM/YYYY"
                        minDate={dayjs()}
                        slotProps={{
                            textField: {
                                fullWidth: true,
                                error: !!errors.startDate,
                                helperText: errors.startDate || "",
                                inputProps: {
                                    style: {
                                        textAlign: "center",
                                        color: isDark ? "white" : undefined,
                                    },
                                },
                            },
                        }}
                    />

                    {/* End Date */}
                    <DatePicker
                        label="End Date"
                        value={data.endDate ? dayjs(data.endDate) : null}
                        onChange={(newDate) =>
                            setData({
                                ...data,
                                endDate: newDate ? dayjs(newDate).format('YYYY-MM-DD') : null,
                            })
                        }
                        format="DD/MM/YYYY"
                        minDate={dayjs()}
                        slotProps={{
                            textField: {
                                fullWidth: true,
                                error: !!errors.endDate,
                                helperText: errors.endDate || "",
                                inputProps: {
                                    style: {
                                        textAlign: "center",
                                        color: isDark ? "white" : undefined,
                                    },
                                },
                            },
                        }}
                    />
                </Box>

                {/* Milestones Section */}
                <Box sx={{ mt: 4 }}>
                    <Typography variant="h6" sx={{ color: "white", mb: 2, textAlign: "center" }}>
                        <Place sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#ff9800' }} />
                        Project Milestones (Optional)
                    </Typography>
                    <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mb: 2, textAlign: "center" }}>
                        Add important deadlines between start and end date
                    </Typography>

                    {milestones.map((milestone, index) => (
                        <Paper
                            key={index}
                            sx={{
                                p: 2,
                                mb: 2,
                                background: 'rgba(255,255,255,0.05)',
                                borderRadius: 2,
                            }}
                        >
                            <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
                                <TextField
                                    placeholder="Milestone title"
                                    value={milestone.title}
                                    onChange={(e) => updateMilestone(index, 'title', e.target.value)}
                                    sx={{ flex: 1, minWidth: 150 }}
                                    inputProps={{
                                        style: { color: isDark ? "white" : undefined }
                                    }}
                                />
                                <DatePicker
                                    label="Date"
                                    value={milestone.date ? dayjs(milestone.date) : null}
                                    onChange={(newDate) =>
                                        updateMilestone(index, 'date', newDate ? dayjs(newDate).format('YYYY-MM-DD') : '')
                                    }
                                    format="DD/MM/YYYY"
                                    minDate={data.startDate ? dayjs(data.startDate) : dayjs()}
                                    maxDate={data.endDate ? dayjs(data.endDate) : undefined}
                                    slotProps={{
                                        textField: {
                                            sx: { minWidth: 150 },
                                            error: milestone.date && !isMilestoneValid(milestone.date),
                                            helperText: milestone.date && !isMilestoneValid(milestone.date)
                                                ? "Must be between start and end date"
                                                : "",
                                        }
                                    }}
                                />
                                <IconButton
                                    onClick={() => removeMilestone(index)}
                                    sx={{ color: '#f44336' }}
                                >
                                    <Delete />
                                </IconButton>
                            </Box>
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={milestone.is_deadline || false}
                                        onChange={(e) => updateMilestone(index, 'is_deadline', e.target.checked)}
                                        sx={{
                                            color: 'rgba(255,255,255,0.7)',
                                            '&.Mui-checked': {
                                                color: '#ff9800',
                                            },
                                        }}
                                    />
                                }
                                label={
                                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                                        Set as Application Deadline
                                    </Typography>
                                }
                                sx={{ mt: 1 }}
                            />
                        </Paper>
                    ))}

                    <Button
                        variant="outlined"
                        startIcon={<Add />}
                        onClick={addMilestone}
                        disabled={!data.startDate || !data.endDate}
                        sx={{
                            mt: 1,
                            color: 'white',
                            borderColor: 'rgba(255,255,255,0.3)',
                            '&:hover': {
                                borderColor: 'white',
                            }
                        }}
                    >
                        Add Milestone
                    </Button>
                    {(!data.startDate || !data.endDate) && (
                        <Typography variant="caption" sx={{ display: 'block', color: 'rgba(255,255,255,0.5)', mt: 1 }}>
                            Set start and end dates first to add milestones
                        </Typography>
                    )}

                    {errors.milestones && (
                        <Typography variant="caption" color="error" sx={{ display: 'block', mt: 1 }}>
                            {errors.milestones}
                        </Typography>
                    )}
                </Box>
            </Box>
        </LocalizationProvider >
    );
};

export default StepOne;