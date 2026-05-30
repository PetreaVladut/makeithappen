import React, { useState, useEffect } from "react";
import {
    Typography,
    Box,
    Button,
    Paper,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Autocomplete,
    TextField,
    Chip,
    IconButton,
    OutlinedInput,
} from "@mui/material";
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import SchoolIcon from '@mui/icons-material/School';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import PolicyIcon from '@mui/icons-material/Policy';

import { UVT_FACULTIES_DATA, UVT_FACULTY_STUDY_YEARS, getYearsForFacultyAndStudyType, getSpecsForFacultyAndStudyType, getFacultyLabel as getFacultyLabelUtil, getSpecLabel as getSpecLabelUtil } from "../utils/uvtFacultiesData.js";

// Ordinea tipurilor de studii în UI: licență → masterat → doctorat
const STUDY_TYPE_ORDER = ["licenţă", "licență", "masterat", "doctorat"];
function sortStudyTypes(types) {
  return [...types].sort((a, b) => {
    const ai = STUDY_TYPE_ORDER.findIndex((k) => a.toLowerCase().includes(k));
    const bi = STUDY_TYPE_ORDER.findIndex((k) => b.toLowerCase().includes(k));
    if (ai === -1 && bi === -1) return (a || "").localeCompare(b || "");
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });
}

const StepFacultyRestrictions = ({ data, setData, categorySettings }) => {
    const [selectedFaculty, setSelectedFaculty] = useState("");
    const [selectedStudyType, setSelectedStudyType] = useState("");
    const [selectedSpecs, setSelectedSpecs] = useState([]);
    const [selectedYears, setSelectedYears] = useState([]);
    const [editingIndex, setEditingIndex] = useState(null);

    const hasCategoryAllUvt = categorySettings?.restriction_faculty === 'ALL_UVT';
    const hasCategoryRestriction = !!(categorySettings?.restriction_faculty) && categorySettings.restriction_faculty !== 'ALL_UVT';
    const allowInitiatorModify = categorySettings?.allow_initiator_modify_restrictions !== false;
    const categoryRestrictionEntry = hasCategoryRestriction ? {
        faculty: categorySettings.restriction_faculty,
        study_type: categorySettings.restriction_study_type || undefined,
        specializations: Array.isArray(categorySettings.restriction_specializations) ? categorySettings.restriction_specializations : [],
        years: Array.isArray(categorySettings.restriction_study_years) ? categorySettings.restriction_study_years : undefined,
    } : null;
    const categoryStudyTypeSet = !!(categorySettings?.restriction_study_type);
    const categorySpecsSet = Array.isArray(categorySettings?.restriction_specializations) && categorySettings.restriction_specializations.length > 0;
    const categoryYearsSet = Array.isArray(categorySettings?.restriction_study_years) && categorySettings.restriction_study_years.length > 0;

    // ALL_UVT: force no project-level overrides, project available to all UVT students
    useEffect(() => {
        if (!hasCategoryAllUvt) return;
        setData((prev) => {
            const current = prev.uvt_restrictions || [];
            if (Array.isArray(current) && current.length === 0) return prev;
            return { ...prev, uvt_restrictions: [] };
        });
    }, [hasCategoryAllUvt, setData]);

    // Sync category restrictions into form when category has a specific faculty set
    useEffect(() => {
        if (!hasCategoryRestriction || !categoryRestrictionEntry) return;
        setData((prev) => {
            const current = prev.uvt_restrictions || [];
            if (allowInitiatorModify && current.length > 0) {
                const cur = current[0];
                const merged = {
                    faculty: categorySettings.restriction_faculty,
                    study_type: categoryStudyTypeSet ? (categorySettings.restriction_study_type || undefined) : (cur.study_type || undefined),
                    specializations: categorySpecsSet ? (categorySettings.restriction_specializations || []) : (cur.specializations || []),
                    years: categoryYearsSet ? (categorySettings.restriction_study_years || []) : (cur.years || []),
                };
                if (JSON.stringify([merged]) === JSON.stringify(current)) return prev;
                return { ...prev, uvt_restrictions: [merged] };
            }
            const expected = [categoryRestrictionEntry];
            if (JSON.stringify(current) === JSON.stringify(expected)) return prev;
            return { ...prev, uvt_restrictions: expected };
        });
    }, [hasCategoryRestriction, categorySettings?.restriction_faculty, categorySettings?.restriction_study_type, categorySettings?.restriction_specializations, categorySettings?.restriction_study_years, allowInitiatorModify, categoryStudyTypeSet, categorySpecsSet, categoryYearsSet, setData]);

    const studyTypesForFaculty = selectedFaculty && UVT_FACULTY_STUDY_YEARS[selectedFaculty]
        ? sortStudyTypes(Object.keys(UVT_FACULTY_STUDY_YEARS[selectedFaculty]))
        : [];
    const availableYears = getYearsForFacultyAndStudyType(selectedFaculty, selectedStudyType || null);
    const availableSpecs = getSpecsForFacultyAndStudyType(selectedFaculty, selectedStudyType || null);
    const availableSpecKeys = Object.keys(availableSpecs);
    const isEditing = editingIndex !== null;

    useEffect(() => {
        if (hasCategoryRestriction || hasCategoryAllUvt) return;
        if (!data.uvt_restrictions) {
            setData(prev => ({ ...prev, uvt_restrictions: [] }));
        }
    }, [setData, hasCategoryRestriction, hasCategoryAllUvt]);

    useEffect(() => {
        if (!isEditing) setSelectedYears([]);
        setSelectedStudyType("");
    }, [selectedFaculty, isEditing]);

    // La schimbarea tipului de studii, păstrează doar specializările care există pentru noul tip
    useEffect(() => {
        if (!selectedFaculty) return;
        const keys = Object.keys(getSpecsForFacultyAndStudyType(selectedFaculty, selectedStudyType || null));
        setSelectedSpecs(prev => prev.filter(s => keys.includes(s)));
    }, [selectedFaculty, selectedStudyType]);

    const handleStartEdit = (fIndex) => {
        const restriction = data.uvt_restrictions[fIndex];
        if (!restriction) return;
        setEditingIndex(fIndex);
        setSelectedFaculty(restriction.faculty || "");
        setSelectedStudyType(restriction.study_type || "");
        setSelectedSpecs(restriction.specializations || []);
        setSelectedYears(restriction.years || []);
    };

    const handleCancelEdit = () => {
        setEditingIndex(null);
        setSelectedFaculty("");
        setSelectedStudyType("");
        setSelectedSpecs([]);
        setSelectedYears([]);
    };

    const matchRestriction = (r) => r.faculty === selectedFaculty && (r.study_type || "") === (selectedStudyType || "");

    const handleAddOrUpdateRestriction = () => {
        if (!selectedFaculty) return;
        const newRestrictions = [...(data.uvt_restrictions || [])];
        const yearsToAdd = availableYears.length > 0 ? selectedYears : [];
        const entry = { faculty: selectedFaculty, specializations: selectedSpecs };
        if (selectedStudyType) entry.study_type = selectedStudyType;
        if (yearsToAdd.length > 0) entry.years = yearsToAdd;

        if (isEditing) {
            newRestrictions[editingIndex] = entry;
            setData({ ...data, uvt_restrictions: newRestrictions });
            handleCancelEdit();
            return;
        }

        const existingIndex = newRestrictions.findIndex(matchRestriction);
        if (existingIndex >= 0) {
            if (selectedSpecs.length === 0) {
                newRestrictions[existingIndex].specializations = [];
            } else {
                if (newRestrictions[existingIndex].specializations.length > 0) {
                    const merged = [...new Set([...newRestrictions[existingIndex].specializations, ...selectedSpecs])];
                    newRestrictions[existingIndex].specializations = merged;
                }
            }
            if (availableYears.length > 0) {
                const mergedYears = [...new Set([...(newRestrictions[existingIndex].years || []), ...yearsToAdd])];
                newRestrictions[existingIndex].years = mergedYears.length ? mergedYears : undefined;
            }
        } else {
            newRestrictions.push(entry);
        }

        setData({ ...data, uvt_restrictions: newRestrictions });
        setSelectedFaculty("");
        setSelectedStudyType("");
        setSelectedSpecs([]);
        setSelectedYears([]);
    };

    const handleRemoveRestriction = (facultyIndex) => {
        const newRestrictions = data.uvt_restrictions.filter((_, i) => i !== facultyIndex);
        setData({ ...data, uvt_restrictions: newRestrictions });
    };

    const handleRemoveSpec = (facultyIndex, spec) => {
        const newRestrictions = [...data.uvt_restrictions];
        newRestrictions[facultyIndex].specializations = (newRestrictions[facultyIndex].specializations || []).filter(s => s !== spec);
        if (!newRestrictions[facultyIndex].specializations?.length && !newRestrictions[facultyIndex].years?.length) {
            newRestrictions.splice(facultyIndex, 1);
        }
        setData({ ...data, uvt_restrictions: newRestrictions });
    };

    const handleRemoveYear = (facultyIndex, year) => {
        const newRestrictions = [...data.uvt_restrictions];
        newRestrictions[facultyIndex].years = (newRestrictions[facultyIndex].years || []).filter(y => y !== year);
        if (!newRestrictions[facultyIndex].years?.length && !newRestrictions[facultyIndex].specializations?.length) {
            newRestrictions.splice(facultyIndex, 1);
        }
        setData({ ...data, uvt_restrictions: newRestrictions });
    };

    const firstRestriction = data.uvt_restrictions?.[0];
    const categoryFaculty = categorySettings?.restriction_faculty;
    const studyTypesForCategory = categoryFaculty && UVT_FACULTY_STUDY_YEARS[categoryFaculty]
        ? sortStudyTypes(Object.keys(UVT_FACULTY_STUDY_YEARS[categoryFaculty]))
        : [];
    const specsForCategory = getSpecsForFacultyAndStudyType(categoryFaculty, firstRestriction?.study_type || null);
    const yearsForCategory = getYearsForFacultyAndStudyType(categoryFaculty, firstRestriction?.study_type || null);
    const specsKeysForCategory = Object.keys(specsForCategory || {});

    const handleUpdateFirstRestriction = (field, value) => {
        setData((prev) => ({
            ...prev,
            uvt_restrictions: prev.uvt_restrictions?.length
                ? [{ ...prev.uvt_restrictions[0], [field]: value }]
                : prev.uvt_restrictions,
        }));
    };
    const handleToggleFirstRestrictionYear = (year) => {
        const current = firstRestriction?.years || [];
        const next = current.includes(year) ? current.filter((y) => y !== year) : [...current, year];
        handleUpdateFirstRestriction("years", next.length > 0 ? next : undefined);
    };

    const getFacultyLabel = getFacultyLabelUtil;
    const getSpecLabel = getSpecLabelUtil;

    const inputStyles = {
        "& .MuiOutlinedInput-root": {
            backgroundColor: "#1e2a3a",
            borderRadius: 2,
            flexWrap: "wrap",
            height: "auto",
            padding: "8px !important",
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
        "& .MuiSelect-icon": {
            color: "rgba(255,255,255,0.7)",
        },
        "& .MuiChip-root": {
            color: "white"
        },
        "& .MuiAutocomplete-endAdornment": {
            top: "50%",
            transform: "translateY(-50%)",
            right: "6px !important",
            "& .MuiIconButton-root": {
                width: "22px !important",
                height: "22px !important",
                padding: "0px !important",
                marginRight: "2px",
                borderRadius: "50%",
                backgroundColor: "transparent !important",
                color: "rgba(255,255,255,0.6)",
                "&:hover": {
                    backgroundColor: "rgba(255,255,255,0.1) !important",
                    color: "white"
                },
                "& .MuiSvgIcon-root": {
                    width: "18px !important",
                    height: "18px !important",
                }
            }
        }
    };

    return (
        <Box sx={{ width: "100%", maxWidth: 600, mx: "auto", px: 2, mt: 4 }}>
            <Box textAlign="center" mb={4}>
                <Typography variant="h5" fontWeight={600} color="white" display="flex" alignItems="center" justifyContent="center" gap={1}>
                    <PolicyIcon sx={{ color: '#3daa4a' }} />
                    Faculty restrictions
                </Typography>
                <Typography variant="body2" color="rgba(255,255,255,0.6)" mt={1}>
                    Control who can apply to this UVT collective project by specifying eligible faculties and specializations.
                </Typography>
            </Box>

            <Paper sx={{ p: 3, background: 'rgba(61, 170, 74, 0.08)', border: '1px solid rgba(61, 170, 74, 0.2)', borderRadius: 2 }}>
                {hasCategoryAllUvt ? (
                    <Typography variant="body2" color="rgba(255,255,255,0.8)" mb={2}>
                        This category is for all UVT students. The project will be available to everyone. You cannot add restrictions.
                    </Typography>
                ) : hasCategoryRestriction && !allowInitiatorModify ? (
                    <Typography variant="body2" color="rgba(255,255,255,0.8)" mb={2}>
                        Eligibility is fixed by the selected category. You cannot change it here.
                    </Typography>
                ) : hasCategoryRestriction && allowInitiatorModify ? (
                    <Typography variant="body2" color="rgba(255,255,255,0.8)" mb={2}>
                        The category sets the faculty. You can set study type, specializations and years below if the category left them free.
                    </Typography>
                ) : (
                    <>
                <Typography variant="subtitle1" color="#3daa4a" fontWeight={600} mb={2} display="flex" alignItems="center" gap={1}>
                    <SchoolIcon fontSize="small" /> Define candidate restrictive profile
                </Typography>

                {/* 1. Faculty */}
                <FormControl fullWidth size="small" sx={{ ...inputStyles, mb: 2 }}>
                    <InputLabel>Select Faculty</InputLabel>
                    <Select
                        value={selectedFaculty}
                        onChange={(e) => { setSelectedFaculty(e.target.value); setSelectedSpecs([]); }}
                        input={<OutlinedInput label="Select Faculty" />}
                        MenuProps={{ PaperProps: { sx: { bgcolor: '#1e2a3a', color: 'white' } } }}
                    >
                        {Object.keys(UVT_FACULTIES_DATA).map((roName) => (
                            <MenuItem key={roName} value={roName}>
                                {UVT_FACULTIES_DATA[roName].en}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>

                {/* 2. Study type (TIPSTUDII) – apoi specializările sunt filtrate după tip */}
                {selectedFaculty && (
                    <FormControl fullWidth size="small" sx={{ mb: 2, ...inputStyles }}>
                        <InputLabel id="study-type-label">Study type</InputLabel>
                        <Select
                            labelId="study-type-label"
                            value={selectedStudyType}
                            label="Study type (TIPSTUDII)"
                            onChange={(e) => setSelectedStudyType(e.target.value)}
                            MenuProps={{ PaperProps: { sx: { bgcolor: '#1e2a3a', color: 'white' } } }}
                        >
                            <MenuItem value="">All types of studies</MenuItem>
                            {studyTypesForFaculty.map((st) => (
                                <MenuItem key={st} value={st}>{st}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                )}

                {/* 3. Specializations – filtrate după facultate + tip studii (Toate tipurile = toate specializările) */}
                <Autocomplete
                    multiple
                    size="small"
                    disabled={!selectedFaculty}
                    options={availableSpecKeys}
                    getOptionLabel={(option) => (selectedFaculty ? getSpecLabel(selectedFaculty, option) : option)}
                    value={selectedSpecs}
                    onChange={(_, newValue) => setSelectedSpecs(newValue)}
                    renderInput={(params) => (
                        <TextField
                            {...params}
                            label={!selectedFaculty ? "Selectează mai întâi facultatea" : selectedStudyType ? `Specializări (${selectedStudyType})` : "Select Specializations"}
                            sx={inputStyles}
                        />
                    )}
                    renderTags={(value, getTagProps) =>
                        value.map((option, index) => (
                            <Chip
                                key={option}
                                label={selectedFaculty ? getSpecLabel(selectedFaculty, option) : option}
                                size="small"
                                {...getTagProps({ index })}
                                sx={{ bgcolor: 'rgba(33,150,243,0.3)', color: 'white' }}
                            />
                        ))
                    }
                    sx={{ mb: 2 }}
                    PaperComponent={({ children }) => <Paper sx={{ bgcolor: '#1e2a3a', color: 'white' }}>{children}</Paper>}
                />

                {/* Helper text for specializations */}
                {selectedFaculty && selectedSpecs.length === 0 && (
                    <Typography variant="caption" color="rgba(76, 175, 80, 0.8)" sx={{ display: 'block', mb: 1, pl: 1 }}>
                        <InfoOutlined sx={{ fontSize: 14, verticalAlign: 'text-bottom', mr: 0.5 }} />
                        No specializations selected: This will include <b>ALL specializations</b> from this faculty.
                    </Typography>
                )}

                {/* Year selector - for faculties that have years (e.g. Facultatea de Informatică: 1, 2, 3) */}
                {availableYears.length > 0 && (
                    <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" color="rgba(255,255,255,0.8)" sx={{ mb: 1 }}>
                            Select year(s)
                        </Typography>
                        <Box display="flex" flexWrap="wrap" gap={1}>
                            {availableYears.map((y) => {
                                const isSelected = selectedYears.includes(y);
                                return (
                                    <Chip
                                        key={y}
                                        label={isSelected ? `Year ${y} ✓` : `Year ${y}`}
                                        size="small"
                                        onClick={() => setSelectedYears(prev => prev.includes(y) ? prev.filter(yr => yr !== y) : [...prev, y])}
                                        sx={{
                                            bgcolor: isSelected ? '#2e7d32' : 'rgba(255,255,255,0.08)',
                                            color: 'white',
                                            border: isSelected ? '2px solid #4caf50' : '1px solid rgba(255,255,255,0.2)',
                                            cursor: 'pointer',
                                            fontWeight: isSelected ? 600 : 400,
                                            '&:hover': {
                                                bgcolor: isSelected ? '#1b5e20' : 'rgba(255,255,255,0.15)'
                                            }
                                        }}
                                    />
                                );
                            })}
                        </Box>
                        {selectedYears.length > 0 && (
                            <Typography variant="caption" color="#81c784" sx={{ display: 'block', mt: 1, pl: 0 }}>
                                Selected: {selectedYears.map(y => `Year ${y}`).join(", ")}
                            </Typography>
                        )}
                        {availableYears.length > 0 && selectedYears.length === 0 && (
                            <Typography variant="caption" color="rgba(255, 193, 7, 0.9)" sx={{ display: 'block', mt: 0.5, pl: 1 }}>
                                No years selected: This will include <b>ALL years</b> for this faculty.
                            </Typography>
                        )}
                    </Box>
                )}

                <Box display="flex" gap={1} flexWrap="wrap" mb={3}>
                    <Button
                        variant="outlined"
                        startIcon={isEditing ? <EditIcon /> : <AddIcon />}
                        onClick={handleAddOrUpdateRestriction}
                        disabled={!selectedFaculty}
                        sx={{
                            color: isEditing ? '#3daa4a' : '#2196f3',
                            borderColor: isEditing ? '#3daa4a' : '#2196f3',
                            '&:disabled': { borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.3)' }
                        }}
                    >
                        {isEditing ? "Update Restriction" : "Add Restriction Rule"}
                    </Button>
                    {isEditing && (
                        <Button
                            variant="outlined"
                            onClick={handleCancelEdit}
                            sx={{ color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.3)' }}
                        >
                            Cancel
                        </Button>
                    )}
                </Box>
                    </>
                )}

                {/* Display current restrictions */}
                {data.uvt_restrictions && data.uvt_restrictions.length > 0 ? (
                    <Box>
                        <Typography variant="subtitle2" color="white" mb={1} fontWeight={600}>Active Restrictions:</Typography>
                        {data.uvt_restrictions.map((restriction, fIndex) => (
                            <Paper key={fIndex} sx={{ p: 2, mb: 1.5, background: editingIndex === fIndex ? 'rgba(61, 170, 74, 0.08)' : 'rgba(255,255,255,0.05)', borderRadius: 1.5, border: editingIndex === fIndex ? '1px solid rgba(61, 170, 74, 0.4)' : '1px solid rgba(255,255,255,0.08)' }}>
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                                    <Typography variant="body2" color="#90caf9" fontWeight={600}>
                                        {getFacultyLabel(restriction.faculty)}
                                        {restriction.study_type && (
                                            <Typography component="span" variant="caption" sx={{ ml: 1, color: 'rgba(255,255,255,0.7)' }}>
                                                ({restriction.study_type})
                                            </Typography>
                                        )}
                                        {editingIndex === fIndex && !hasCategoryRestriction && (
                                            <Typography component="span" variant="caption" color="#3daa4a" sx={{ ml: 1, fontStyle: 'italic' }}>
                                                (editing)
                                            </Typography>
                                        )}
                                        {hasCategoryRestriction && !allowInitiatorModify && (
                                            <Typography component="span" variant="caption" color="rgba(255,255,255,0.5)" sx={{ ml: 1, fontStyle: 'italic' }}>
                                                (set by category)
                                            </Typography>
                                        )}
                                        {hasCategoryRestriction && allowInitiatorModify && fIndex === 0 && (
                                            <Typography component="span" variant="caption" color="#81c784" sx={{ ml: 1, fontStyle: 'italic' }}>
                                                (to edit contact the Call Owner)
                                            </Typography>
                                        )}
                                    </Typography>
                                    {!hasCategoryRestriction && (
                                    <Box display="flex" gap={0.5}>
                                        <IconButton size="small" onClick={() => handleStartEdit(fIndex)} sx={{ color: '#2196f3', bgcolor: 'rgba(33, 150, 243, 0.1)' }} title="Edit restriction">
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                        <IconButton size="small" onClick={() => handleRemoveRestriction(fIndex)} sx={{ color: '#ef5350', bgcolor: 'rgba(244, 67, 54, 0.1)' }} title="Remove restriction">
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </Box>
                                    )}
                                </Box>
                                {fIndex === 0 && hasCategoryRestriction && allowInitiatorModify && (
                                    <Box sx={{ mt: 1.5, pl: 0 }}>
                                        {categoryStudyTypeSet && restriction.study_type && (
                                            <Typography variant="caption" color="rgba(255,255,255,0.7)" sx={{ display: 'block', mb: 1 }}>Study type (set by category): {restriction.study_type}</Typography>
                                        )}
                                        {!categoryStudyTypeSet && (
                                            <FormControl fullWidth size="small" sx={{ mb: 1.5, ...inputStyles }}>
                                                <InputLabel id="cat-study-type-label">Study type</InputLabel>
                                                <Select
                                                    labelId="cat-study-type-label"
                                                    value={restriction.study_type || ""}
                                                    label="Study type"
                                                    onChange={(e) => handleUpdateFirstRestriction("study_type", e.target.value || undefined)}
                                                    MenuProps={{ PaperProps: { sx: { bgcolor: '#1e2a3a', color: 'white' } } }}
                                                >
                                                    <MenuItem value="">All types of studies</MenuItem>
                                                    {studyTypesForCategory.map((st) => (
                                                        <MenuItem key={st} value={st}>{st}</MenuItem>
                                                    ))}
                                                </Select>
                                            </FormControl>
                                        )}
                                        {categorySpecsSet && (restriction.specializations?.length > 0 ? (
                                            <Box display="flex" gap={0.8} flexWrap="wrap" mb={1.5}>
                                                {restriction.specializations.map((spec) => (
                                                    <Chip key={spec} label={getSpecLabel(restriction.faculty, spec)} size="small" sx={{ bgcolor: 'rgba(33,150,243,0.15)', color: 'rgba(255,255,255,0.9)' }} />
                                                ))}
                                            </Box>
                                        ) : (
                                            <Typography variant="caption" color="rgba(255,255,255,0.6)" sx={{ display: 'block', mb: 1.5 }}>All specializations (set by category)</Typography>
                                        ))}
                                        {!categorySpecsSet && (
                                            <Autocomplete
                                                multiple
                                                size="small"
                                                options={specsKeysForCategory}
                                                getOptionLabel={(option) => (restriction.faculty ? getSpecLabel(restriction.faculty, option) : option)}
                                                value={restriction.specializations || []}
                                                onChange={(_, newValue) => handleUpdateFirstRestriction("specializations", newValue)}
                                                renderInput={(params) => (
                                                    <TextField {...params} label="Specializations" sx={inputStyles} />
                                                )}
                                                renderTags={(value, getTagProps) =>
                                                    value.map((option, index) => (
                                                        <Chip
                                                            key={option}
                                                            label={restriction.faculty ? getSpecLabel(restriction.faculty, option) : option}
                                                            size="small"
                                                            {...getTagProps({ index })}
                                                            sx={{ bgcolor: 'rgba(33,150,243,0.3)', color: 'white' }}
                                                        />
                                                    ))
                                                }
                                                sx={{ mb: 1.5 }}
                                                PaperComponent={({ children }) => <Paper sx={{ bgcolor: '#1e2a3a', color: 'white' }}>{children}</Paper>}
                                            />
                                        )}
                                        {categoryYearsSet && restriction.years?.length > 0 && (
                                            <Box display="flex" gap={0.8} flexWrap="wrap" mb={1}>
                                                <Typography variant="caption" color="rgba(255,255,255,0.6)" sx={{ alignSelf: 'center' }}>Years (set by category):</Typography>
                                                {restriction.years.map((y) => (
                                                    <Chip key={y} label={`Year ${y}`} size="small" sx={{ bgcolor: 'rgba(156, 39, 176, 0.2)', color: '#ce93d8' }} />
                                                ))}
                                            </Box>
                                        )}
                                        {!categoryYearsSet && yearsForCategory.length > 0 && (
                                            <Box sx={{ mb: 1 }}>
                                                <Typography variant="caption" color="rgba(255,255,255,0.8)" sx={{ display: 'block', mb: 0.5 }}>Years</Typography>
                                                <Box display="flex" flexWrap="wrap" gap={0.8}>
                                                    {yearsForCategory.map((y) => {
                                                        const isSelected = (restriction.years || []).includes(y);
                                                        return (
                                                            <Chip
                                                                key={y}
                                                                label={isSelected ? `Year ${y} ✓` : `Year ${y}`}
                                                                size="small"
                                                                onClick={() => handleToggleFirstRestrictionYear(y)}
                                                                sx={{
                                                                    bgcolor: isSelected ? '#2e7d32' : 'rgba(255,255,255,0.08)',
                                                                    color: 'white',
                                                                    border: isSelected ? '2px solid #4caf50' : '1px solid rgba(255,255,255,0.2)',
                                                                    cursor: 'pointer',
                                                                }}
                                                            />
                                                        );
                                                    })}
                                                </Box>
                                            </Box>
                                        )}
                                    </Box>
                                )}
                                {!(fIndex === 0 && hasCategoryRestriction && allowInitiatorModify) && (
                                <>
                                <Box display="flex" gap={0.8} flexWrap="wrap">
                                    {restriction.specializations && restriction.specializations.length > 0 ? (
                                        restriction.specializations.map((spec) => (
                                            <Chip
                                                key={spec}
                                                label={getSpecLabel(restriction.faculty, spec)}
                                                size="small"
                                                onDelete={hasCategoryRestriction ? undefined : () => handleRemoveSpec(fIndex, spec)}
                                                sx={{ bgcolor: 'rgba(33,150,243,0.15)', color: 'rgba(255,255,255,0.9)', border: '1px solid rgba(33,150,243,0.3)', '& .MuiChip-deleteIcon': { color: 'rgba(255,255,255,0.5)', '&:hover': { color: '#ef5350' } } }}
                                            />
                                        ))
                                    ) : (
                                        <Chip
                                            label="All Specializations"
                                            size="small"
                                            sx={{ bgcolor: 'rgba(76, 175, 80, 0.15)', color: '#81c784', border: '1px solid rgba(76, 175, 80, 0.3)', fontStyle: 'italic' }}
                                        />
                                    )}
                                </Box>
                                {restriction.years && restriction.years.length > 0 && (
                                    <Box display="flex" gap={0.8} flexWrap="wrap" mt={1}>
                                        <Typography variant="caption" color="rgba(255,255,255,0.6)" sx={{ alignSelf: 'center', mr: 0.5 }}>Years:</Typography>
                                        {restriction.years.map((y) => (
                                            <Chip
                                                key={y}
                                                label={`Year ${y}`}
                                                size="small"
                                                onDelete={hasCategoryRestriction ? undefined : () => handleRemoveYear(fIndex, y)}
                                                sx={{ bgcolor: 'rgba(156, 39, 176, 0.2)', color: '#ce93d8', border: '1px solid rgba(156, 39, 176, 0.4)', '& .MuiChip-deleteIcon': { color: 'rgba(255,255,255,0.5)', '&:hover': { color: '#ef5350' } } }}
                                            />
                                        ))}
                                    </Box>
                                )}
                                </>
                                )}
                            </Paper>
                        ))}
                    </Box>
                ) : (
                    <Box sx={{ p: 2, textAlign: 'center', bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 1, border: '1px dashed rgba(255,255,255,0.1)' }}>
                        <Typography variant="caption" color="rgba(255,255,255,0.5)">
                            {hasCategoryAllUvt
                                ? 'Set by category: this project is available to all UVT students.'
                                : 'No restrictions added yet. This project is open to all applicants.'}
                        </Typography>
                    </Box>
                )}
            </Paper>
        </Box>
    );
};

export default StepFacultyRestrictions;
