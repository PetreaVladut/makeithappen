import React, { useState, useEffect } from "react";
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
    OutlinedInput,
    Switch,
    Tooltip,
    Autocomplete,
} from "@mui/material";
import { Add, Delete, RocketLaunch as RocketLaunchIcon, Place, School as SchoolIcon } from "@mui/icons-material";
import { getCategoryIcon } from "../utils/categoryIcons.jsx";
import { fetchUvtCategories } from "../Services/api";
import { LocalizationProvider, DatePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";

const StepOne = ({ data, setData, errors, userRole, isEditMode }) => {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";
    const [uvtCategories, setUvtCategories] = useState([]);
    useEffect(() => {
        if (data.is_uvt_collective) {
            fetchUvtCategories()
                .then((list) => setUvtCategories(Array.isArray(list) ? list : []))
                .catch(() => setUvtCategories([]));
        }
    }, [data.is_uvt_collective]);

    // Stiluri comune pentru input-uri
    const inputStyles = {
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
        "& .MuiInput-underline:before": {
            borderBottom: "none !important",
        },
        "& .MuiInput-underline:after": {
            borderBottom: "none !important",
        },
        "& .MuiInputLabel-root": {
            color: "rgba(255,255,255,0.7)",
        },
        "& .MuiInputLabel-root.Mui-focused": {
            color: "#3daa4a",
        },
        "& .MuiFormHelperText-root": {
            color: "rgba(255,255,255,0.6)",
        },
        "& .MuiSvgIcon-root": {
            color: "rgba(255,255,255,0.7)",
        },
        "& .MuiIconButton-root": {
            color: "rgba(255,255,255,0.7)",
            backgroundColor: "#1e2a3a",
            "&:hover": {
                backgroundColor: "#2a3a4a",
            },
        },
        "& .MuiInputAdornment-root": {
            "& .MuiIconButton-root": {
                backgroundColor: "#1e2a3a",
                borderRadius: "8px",
                "&:hover": {
                    backgroundColor: "#2a3a4a",
                },
            },
        },
    };

    // Stiluri pentru popup-ul calendarului (DatePicker)
    const datePickerSlotProps = {
        popper: {
            sx: {
                "& .MuiPaper-root": {
                    backgroundColor: "#1e2a3a",
                    color: "#fff",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: 2,
                },
                "& .MuiPickersDay-root": {
                    color: "#fff",
                    "&:hover": {
                        backgroundColor: "rgba(255,255,255,0.1)",
                    },
                    "&.Mui-selected": {
                        backgroundColor: "#3daa4a !important",
                        color: "#fff",
                        "&:hover": {
                            backgroundColor: "#4bc05a !important",
                        },
                    },
                    "&.MuiPickersDay-today": {
                        borderColor: "#3daa4a",
                    },
                },
                "& .MuiDayCalendar-weekDayLabel": {
                    color: "rgba(255,255,255,0.7)",
                },
                "& .MuiPickersCalendarHeader-label": {
                    color: "#fff",
                },
                "& .MuiPickersCalendarHeader-switchViewButton": {
                    color: "#fff",
                    backgroundColor: "#1e2a3a",
                    "&:hover": {
                        backgroundColor: "#2a3a4a",
                    },
                },
                "& .MuiPickersArrowSwitcher-button": {
                    color: "#fff",
                    backgroundColor: "#1e2a3a",
                    "&:hover": {
                        backgroundColor: "#2a3a4a",
                    },
                },
                "& .MuiPickersYear-yearButton": {
                    color: "#fff",
                    "&:hover": {
                        backgroundColor: "rgba(255,255,255,0.1)",
                    },
                    "&.Mui-selected": {
                        backgroundColor: "#3daa4a !important",
                        color: "#fff",
                    },
                },
                "& .MuiPickersMonth-monthButton": {
                    color: "#fff",
                    "&:hover": {
                        backgroundColor: "rgba(255,255,255,0.1)",
                    },
                    "&.Mui-selected": {
                        backgroundColor: "#3daa4a !important",
                        color: "#fff",
                    },
                },
                "& .MuiPickersDay-root.Mui-disabled": {
                    color: "rgba(255,255,255,0.3)",
                },
                "& .MuiIconButton-root": {
                    color: "rgba(255,255,255,0.7)",
                    backgroundColor: "#1e2a3a",
                    "&:hover": {
                        backgroundColor: "#2a3a4a",
                    },
                },
            },
        },
    };

    const menuProps = {
        PaperProps: {
            sx: {
                bgcolor: "#1e2a3a !important",
                color: "white",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: 2,
                marginTop: 1,
                "& .MuiMenuItem-root": {
                    "&:hover": {
                        bgcolor: "rgba(255,255,255,0.1)",
                    },
                    "&.Mui-selected": {
                        bgcolor: "rgba(61, 170, 74, 0.3)",
                        "&:hover": {
                            bgcolor: "rgba(61, 170, 74, 0.4)",
                        }
                    }
                },
                "& .MuiList-root": {
                    padding: 0
                }
            }
        }
    };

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
                <Box sx={{ mt: 2, mb: 1.5, textAlign: "center" }}>
                    <Typography variant="h4" sx={{ color: "white", fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                        Share Your Project Idea
                        <RocketLaunchIcon sx={{ color: '#ff5722' }} />
                    </Typography>

                    {/* UVT Collective Toggle - Admin, initiator, delegate, or when editing a UVT collective project */}
                    {(userRole === "admin" || userRole === "initiator" || userRole === "delegate" || (isEditMode && data.is_uvt_collective)) && (
                        <Box
                            onClick={() => setData({ ...data, is_uvt_collective: !data.is_uvt_collective })}
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.5,
                                mt: 1,
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                            }}
                        >
                            <Checkbox
                                size="small"
                                checked={data.is_uvt_collective || false}
                                onChange={(e) => setData({ ...data, is_uvt_collective: e.target.checked })}
                                sx={{
                                    p: 0,
                                    color: 'rgba(255,255,255,0.7)',
                                    '&.Mui-checked': {
                                        color: '#3daa4a',
                                    }
                                }}
                            />
                            <Typography
                                variant="body2"
                                sx={{
                                    color: 'white',
                                    fontStyle: 'normal',
                                    fontSize: '0.85rem',
                                    fontWeight: 400,
                                    ml: 0.5
                                }}
                            >
                                UVT Collective Project
                            </Typography>
                        </Box>
                    )}

                    {/* UVT category selector - when UVT collective is checked */}
                    {(data.is_uvt_collective && (userRole === "admin" || userRole === "initiator" || userRole === "delegate" || isEditMode)) && (
                        <Box sx={{ mt: 2, mb: 2 }}>
                            <FormControl fullWidth sx={inputStyles} size="small">
                                <InputLabel id="uvt-category-label">Category (UVT Projects)</InputLabel>
                                <Select
                                    labelId="uvt-category-label"
                                    value={data.uvt_category ?? "uncategorized"}
                                    label="Category (UVT Projects)"
                                    onChange={(e) => setData({ ...data, uvt_category: e.target.value === "uncategorized" ? null : e.target.value })}
                                >
                                    <MenuItem value="uncategorized">Uncategorized</MenuItem>
                                    {uvtCategories.filter((c) => c.slug !== "uncategorized").map((c) => (
                                        <MenuItem key={c.id} value={c.slug}>
                                            {c.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Box>
                    )}
                </Box>

                {/* Delegate/Admin: Searchable select – post on behalf of */}
                {(userRole === "delegate" || userRole === "admin") && data.initiators && data.initiators.length > 0 && (
                    <Box sx={{ mb: 3 }}>
                        <Autocomplete
                            options={data.initiators}
                            value={data.initiators.find(i => i.id === data.posted_on_behalf_of) || null}
                            onChange={(_, newValue) => setData({ ...data, posted_on_behalf_of: newValue?.id ?? null })}
                            getOptionLabel={(option) =>
                                `${option.full_name}${option.institution ? ` (${option.institution})` : ""} – ${option.email || ""}`
                            }
                            isOptionEqualToValue={(option, value) => option.id === value?.id}
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    label="Post on behalf of *"
                                    placeholder="Search by name, institution or email..."
                                    error={!!errors?.posted_on_behalf_of}
                                    helperText={errors?.posted_on_behalf_of}
                                    sx={inputStyles}
                                />
                            )}
                            renderOption={(props, option) => (
                                <li {...props} key={option.id}>
                                    <Box>
                                        <Typography sx={{ fontWeight: 500, color: "white" }}>
                                            {option.full_name}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.6)" }}>
                                            {option.institution || "No institution"} • {option.email}
                                        </Typography>
                                    </Box>
                                </li>
                            )}
                            sx={{
                                "& .MuiAutocomplete-input": { color: "white" },
                                "& .MuiInputLabel-root": { color: "rgba(255,255,255,0.7)" },
                                "& .MuiInputLabel-root.Mui-focused": { color: "#3daa4a" },
                            }}
                            PaperComponent={({ children }) => (
                                <Paper sx={{ ...menuProps.PaperProps?.sx, bgcolor: "#1e2a3a", color: "white" }}>
                                    {children}
                                </Paper>
                            )}
                        />
                        <Typography
                            variant="caption"
                            sx={{ color: "rgba(255,255,255,0.5)", pl: 1, mt: 0.5, display: "block" }}
                        >
                            You are posting this idea on behalf of another initiator. Email notifications will be sent to them.
                        </Typography>
                    </Box>
                )}


                {/* Project Name */}
                <TextField
                    placeholder="Project Name"
                    fullWidth
                    margin="dense"
                    value={data.projectName || ""}
                    onChange={(e) =>
                        setData({ ...data, projectName: e.target.value.slice(0, 45) })
                    }
                    error={!!errors.projectName}
                    helperText={errors.projectName || "Max 45 characters"}
                    sx={inputStyles}
                    inputProps={{
                        maxLength: 45,
                        style: {
                            textAlign: "center",
                        },
                    }}
                />

                {/* Domain Select */}
                <FormControl
                    fullWidth
                    margin="normal"
                    variant="outlined"
                    error={!!errors.domain}
                    sx={{
                        ...inputStyles,
                        borderRadius: 1,
                    }}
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
                        MenuProps={menuProps}
                        input={<OutlinedInput label="Select a domain" />}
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
                    mt={2}
                    alignItems="center"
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
                                sx: inputStyles,
                                inputProps: {
                                    style: {
                                        textAlign: "center",
                                    },
                                },
                            },
                            ...datePickerSlotProps,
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
                        minDate={data.startDate ? dayjs(data.startDate) : dayjs()}
                        slotProps={{
                            textField: {
                                fullWidth: true,
                                error: !!errors.endDate,
                                helperText: errors.endDate || "",
                                sx: inputStyles,
                                inputProps: {
                                    style: {
                                        textAlign: "center",
                                    },
                                },
                            },
                            ...datePickerSlotProps,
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
                                    sx={{
                                        flex: 1,
                                        minWidth: 150,
                                        ...inputStyles
                                    }}
                                    inputProps={{
                                        style: { color: "white" }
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
                                            sx: {
                                                minWidth: 150,
                                                ...inputStyles
                                            },
                                            error: milestone.date && !isMilestoneValid(milestone.date),
                                            helperText: milestone.date && !isMilestoneValid(milestone.date)
                                                ? "Must be between start and end date"
                                                : "",
                                        },
                                        ...datePickerSlotProps,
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