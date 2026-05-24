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
    Popover,
    List,
    ListItemButton,
    InputAdornment,
} from "@mui/material";
import { Add, Delete, RocketLaunch as RocketLaunchIcon, Place, School as SchoolIcon, Search as SearchIcon, ArrowDropDown as ArrowDropDownIcon } from "@mui/icons-material";
import { getCategoryIcon } from "../utils/categoryIcons.jsx";
import { fetchUvtCategories } from "../Services/api";

// Abreviere facultăți – doar pentru dropdown-ul de categorii din Add project
// restriction_faculty indică facultatea categoriei; afișăm [ABREV] denumire_categorie
const UVT_FACULTY_ABBREVIATIONS = {
    "ERASMUS": "[ERASMUS]",
    "Facultatea de Arte şi Design": "[ARTE]",
    "Facultatea de Chimie, Biologie, Geografie": "[CBG]",
    "Facultatea de Drept": "[DREPT]",
    "Facultatea de Economie și de Administrare a Afacerilor": "[FEAA]",
    "Facultatea de Educaţie Fizică şi Sport": "[FEFS]",
    "Facultatea de Fizică și Matematică": "[FFM]",
    "Facultatea de Informatică": "[INFO]",
    "Facultatea de Litere, Istorie, Filosofie și Teologie": "[FLIFT]",
    "Facultatea de Muzică și Teatru": "[FMT]",
    "Facultatea de Psihologie şi Științe ale Educației": "[FPȘE]",
    "Facultatea de Sociologie și Asistenţă Socială": "[FSAS]",
    "Facultatea de Științe ale Guvernării și Comunicării": "[FȘGC]",
};

const getCategoryDisplayName = (category) => {
    const name = category?.name;
    if (!name) return name ?? "";
    const faculty = (category?.restriction_faculty || "").trim();
    if (!faculty || faculty.toUpperCase() === "ALL_UVT") return `[UVT] ${name}`;
    const abbrev = UVT_FACULTY_ABBREVIATIONS[faculty];
    return abbrev ? `${abbrev} ${name}` : name;
};
import { LocalizationProvider, DatePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";

const StepOne = ({ data, setData, errors, userRole, userPermissions = [], isEditMode, uvtCategories: uvtCategoriesProp }) => {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";
    const [uvtCategoriesLocal, setUvtCategoriesLocal] = useState([]);
    const [categoryDropdownAnchor, setCategoryDropdownAnchor] = useState(null);
    const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
    const [categorySearch, setCategorySearch] = useState("");
    const categoryJustClosedRef = React.useRef(false);
    const uvtCategories = Array.isArray(uvtCategoriesProp) && uvtCategoriesProp.length > 0 ? uvtCategoriesProp : uvtCategoriesLocal;
    const canManageCollectiveProjects = isEditMode || userPermissions.includes('bypass_uvt_project_access') || userPermissions.includes('post_on_behalf');
    const canPostOnBehalf = userPermissions.includes('post_on_behalf');
    useEffect(() => {
        if (data.is_uvt_collective && !(Array.isArray(uvtCategoriesProp) && uvtCategoriesProp.length > 0)) {
            fetchUvtCategories()
                .then((list) => setUvtCategoriesLocal(Array.isArray(list) ? list : []))
                .catch(() => setUvtCategoriesLocal([]));
        }
    }, [data.is_uvt_collective, uvtCategoriesProp]);

    const selectedCategory = data.is_uvt_collective && data.uvt_category
        ? uvtCategories.find((c) => c.slug === data.uvt_category || String(c.id) === String(data.uvt_category))
        : null;
    const categoryLockEndDate = !!selectedCategory?.restrict_end_date && !!selectedCategory?.fixed_end_date;

    // When category with fixed end date is selected, set and lock end date
    useEffect(() => {
        if (!data.is_uvt_collective || !selectedCategory?.restrict_end_date || !selectedCategory?.fixed_end_date) return;
        const fixed = selectedCategory.fixed_end_date;
        const want = typeof fixed === "string" ? fixed : (fixed && dayjs(fixed).format("YYYY-MM-DD"));
        if (want && data.endDate !== want) setData((prev) => ({ ...prev, endDate: want }));
    }, [selectedCategory?.id, selectedCategory?.restrict_end_date, selectedCategory?.fixed_end_date, data.is_uvt_collective]);

    // When end date is restricted: ensure start date does not exceed end date
    useEffect(() => {
        if (!categoryLockEndDate || !data.endDate || !data.startDate) return;
        if (dayjs(data.startDate).isAfter(dayjs(data.endDate))) {
            setData((prev) => ({ ...prev, startDate: prev.endDate }));
        }
    }, [categoryLockEndDate, data.endDate, data.startDate]);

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

    // Ensure first milestone (Application deadline) exists by default when start/end dates are set
    useEffect(() => {
        if (!data.startDate || !data.endDate) return;
        const list = data.milestones || [];
        if (list.length === 0) {
            setData((prev) => ({
                ...prev,
                milestones: [{ title: "Application deadline", date: "", is_deadline: true }]
            }));
        }
    }, [data.startDate, data.endDate, data.milestones?.length]);

    const addMilestone = () => {
        setData({
            ...data,
            milestones: [...milestones, { title: "", date: "", is_deadline: false }]
        });
    };

    const removeMilestone = (index) => {
        if (index === 0) return; // First (application deadline) cannot be removed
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
                    {canManageCollectiveProjects && (
                        <Box
                            onClick={() => setData({ ...data, is_uvt_collective: !data.is_uvt_collective })}
                            sx={{
                                display: 'inline-flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: 0.5,
                                mt: 1.5,
                                cursor: 'pointer',
                                px: 2.5,
                                py: 1.25,
                                borderRadius: 2,
                                bgcolor: data.is_uvt_collective ? 'rgba(61,170,74,0.15)' : 'rgba(33,150,243,0.08)',
                                border: data.is_uvt_collective ? '1px solid rgba(61,170,74,0.4)' : '1px solid rgba(33,150,243,0.25)',
                                transition: 'all 0.25s ease',
                                '&:hover': {
                                    bgcolor: data.is_uvt_collective ? 'rgba(61,170,74,0.22)' : 'rgba(33,150,243,0.15)',
                                    border: data.is_uvt_collective ? '1px solid rgba(61,170,74,0.6)' : '1px solid rgba(33,150,243,0.4)',
                                },
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                <SchoolIcon sx={{ fontSize: 20, color: data.is_uvt_collective ? '#81c784' : '#64b5f6', transition: 'color 0.2s ease' }} />
                                <Typography
                                    variant="subtitle2"
                                    sx={{
                                        color: data.is_uvt_collective ? '#81c784' : '#90caf9',
                                        fontWeight: 700,
                                        fontSize: '0.95rem',
                                        letterSpacing: 0.3,
                                        transition: 'color 0.2s ease',
                                    }}
                                >
                                    Call
                                </Typography>
                                <Checkbox
                                    size="small"
                                    checked={data.is_uvt_collective || false}
                                    onChange={(e) => setData({ ...data, is_uvt_collective: e.target.checked })}
                                    sx={{
                                        p: 0,
                                        color: 'rgba(255,255,255,0.7)',
                                        '&.Mui-checked': { color: '#3daa4a' },
                                    }}
                                />
                            </Box>
                            <Typography
                                variant="caption"
                                sx={{
                                    color: 'rgba(255,255,255,0.5)',
                                    fontSize: '0.75rem',
                                }}
                            >
                                Check this to include your project in the Calls list
                            </Typography>
                        </Box>
                    )}

                    {/* UVT category selector - scrollable list + search inside dropdown */}
                    {(data.is_uvt_collective && canManageCollectiveProjects) && (() => {
                        const categoryOptions = [
                            { slug: "uncategorized", name: "Uncategorized" },
                            ...uvtCategories.filter((c) => c.slug !== "uncategorized").map((c) => ({ slug: c.slug, name: getCategoryDisplayName(c) }))
                        ];
                        const currentKey = data.uvt_category ?? "uncategorized";
                        const selectedName = categoryOptions.find((o) => o.slug === currentKey)?.name ?? "Uncategorized";
                        const searchLower = (categorySearch || "").trim().toLowerCase();
                        const filtered = searchLower
                            ? categoryOptions.filter((o) => o.name.toLowerCase().includes(searchLower))
                            : categoryOptions;
                        return (
                            <Box sx={{ mt: 2, mb: 2 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Category (Calls)"
                                    value={selectedName}
                                    onClick={(e) => {
                                        if (categoryJustClosedRef.current) {
                                            categoryJustClosedRef.current = false;
                                            return;
                                        }
                                        setCategoryDropdownAnchor(e.currentTarget);
                                        setCategoryDropdownOpen(true);
                                    }}
                                    InputProps={{
                                        readOnly: true,
                                        endAdornment: (
                                            <InputAdornment position="end">
                                                <ArrowDropDownIcon sx={{ color: "rgba(255,255,255,0.7)" }} />
                                            </InputAdornment>
                                        ),
                                        sx: { cursor: "pointer" }
                                    }}
                                    sx={inputStyles}
                                />
                                <Popover
                                    open={categoryDropdownOpen}
                                    anchorEl={categoryDropdownAnchor}
                                    onClose={() => setCategoryDropdownOpen(false)}
                                    TransitionProps={{
                                        timeout: 120,
                                        onExited: () => {
                                            setCategorySearch("");
                                            setCategoryDropdownAnchor(null);
                                        }
                                    }}
                                    disableRestoreFocus
                                    anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                                    transformOrigin={{ vertical: "top", horizontal: "left" }}
                                    PaperProps={{
                                        sx: {
                                            minWidth: Math.max(categoryDropdownAnchor?.clientWidth ?? 260, 260),
                                            maxWidth: 400,
                                            maxHeight: 360,
                                            bgcolor: "#1e2a3a",
                                            color: "white",
                                            display: "flex",
                                            flexDirection: "column",
                                            overflow: "hidden"
                                        }
                                    }}
                                >
                                    <Box sx={{ p: 1, flexShrink: 0, borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
                                        <TextField
                                            size="small"
                                            placeholder="Search category..."
                                            value={categorySearch}
                                            onChange={(e) => setCategorySearch(e.target.value)}
                                            onKeyDown={(e) => e.stopPropagation()}
                                            InputProps={{
                                                startAdornment: (
                                                    <InputAdornment position="start">
                                                        <SearchIcon sx={{ color: "rgba(255,255,255,0.5)", fontSize: 20 }} />
                                                    </InputAdornment>
                                                ),
                                                sx: { color: "white", "& input": { color: "white" } }
                                            }}
                                            sx={{
                                                "& .MuiOutlinedInput-root": {
                                                    bgcolor: "rgba(0,0,0,0.2)",
                                                    "& fieldset": { borderColor: "rgba(255,255,255,0.2)" }
                                                }
                                            }}
                                            fullWidth
                                        />
                                    </Box>
                                    <List
                                        sx={{
                                            overflow: "auto",
                                            maxHeight: 280,
                                            pt: 1,
                                            pb: 1
                                        }}
                                    >
                                        {filtered.length === 0 ? (
                                            <ListItemButton disabled>
                                                <Typography variant="body2" color="rgba(255,255,255,0.5)">No category matches</Typography>
                                            </ListItemButton>
                                        ) : (
                                            filtered.map((opt) => (
                                                <ListItemButton
                                                    key={opt.slug}
                                                    selected={(data.uvt_category ?? "uncategorized") === opt.slug}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        e.preventDefault();
                                                        categoryJustClosedRef.current = true;
                                                        setData({ ...data, uvt_category: opt.slug === "uncategorized" ? null : opt.slug });
                                                        setCategorySearch("");
                                                        setCategoryDropdownOpen(false);
                                                    }}
                                                    sx={{
                                                        "&.Mui-selected": {
                                                            bgcolor: "rgba(61, 170, 74, 0.25)",
                                                            borderRadius: 1.5
                                                        },
                                                        "&:hover": { bgcolor: "rgba(255,255,255,0.08)", borderRadius: 1.5 },
                                                        borderRadius: 1.5
                                                    }}
                                                >
                                                    <Typography variant="body2" sx={{ color: "white" }}>{opt.name}</Typography>
                                                </ListItemButton>
                                            ))
                                        )}
                                    </List>
                                </Popover>
                            </Box>
                        );
                    })()}
                </Box>

                {/* Delegate/Admin: Searchable select – post on behalf of */}
                {canPostOnBehalf && data.initiators && data.initiators.length > 0 && (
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
                        setData({ ...data, projectName: e.target.value.slice(0, 100) })
                    }
                    error={!!errors.projectName}
                    helperText={errors.projectName || "Max 100 characters"}
                    sx={inputStyles}
                    inputProps={{
                        maxLength: 100,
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
                        maxDate={categoryLockEndDate && data.endDate ? dayjs(data.endDate) : undefined}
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
                        disabled={categoryLockEndDate}
                        slotProps={{
                            textField: {
                                fullWidth: true,
                                error: !!errors.endDate,
                                helperText: categoryLockEndDate ? "" : (errors.endDate || ""),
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


                {/* Milestones Section – first = Application deadline (mandatory, date only); rest = optional */}
                <Box sx={{ mt: 4 }}>
                    <Typography variant="h6" sx={{ color: "white", mb: 2, textAlign: "center" }}>
                        <Place sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#ff9800' }} />
                        Project Milestones
                    </Typography>
                    <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mb: 2, textAlign: "center" }}>
                        Set the application deadline (first). You can add other milestones below.
                    </Typography>

                    {milestones.map((milestone, index) => (
                        <Paper
                            key={index}
                            sx={{
                                p: 2,
                                mb: 2,
                                background: index === 0 ? 'rgba(255, 152, 0, 0.08)' : 'rgba(255,255,255,0.05)',
                                border: index === 0 ? '1px solid rgba(255, 152, 0, 0.3)' : 'none',
                                borderRadius: 2,
                            }}
                        >
                            <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
                                {index === 0 ? (
                                    <Typography sx={{ color: 'white', fontWeight: 600, minWidth: 180 }}>
                                        Application deadline
                                    </Typography>
                                ) : (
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
                                )}
                                <DatePicker
                                    label="Date"
                                    value={milestone.date ? dayjs(milestone.date) : null}
                                    onChange={(newDate) => {
                                        const newVal = newDate ? dayjs(newDate).format('YYYY-MM-DD') : '';
                                        if (index === 0) {
                                            const next = [...milestones];
                                            next[0] = { title: 'Application deadline', date: newVal, is_deadline: true };
                                            setData({ ...data, milestones: next });
                                        } else {
                                            updateMilestone(index, 'date', newVal);
                                        }
                                    }}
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
                                {index > 0 && (
                                    <IconButton
                                        onClick={() => removeMilestone(index)}
                                        sx={{ color: '#f44336' }}
                                    >
                                        <Delete />
                                    </IconButton>
                                )}
                            </Box>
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
                        Add other milestone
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