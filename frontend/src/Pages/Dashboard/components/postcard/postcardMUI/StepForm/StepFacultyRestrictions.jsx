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

import { UVT_FACULTIES_DATA, UVT_FACULTY_YEARS, getFacultyLabel as getFacultyLabelUtil, getSpecLabel as getSpecLabelUtil } from "../utils/uvtFacultiesData.js";

const StepFacultyRestrictions = ({ data, setData }) => {
    const [selectedFaculty, setSelectedFaculty] = useState("");
    const [selectedSpecs, setSelectedSpecs] = useState([]);
    const [selectedYears, setSelectedYears] = useState([]);
    const [editingIndex, setEditingIndex] = useState(null);

    const availableYears = selectedFaculty ? (UVT_FACULTY_YEARS[selectedFaculty] || []) : [];
    const isEditing = editingIndex !== null;

    useEffect(() => {
        if (!data.uvt_restrictions) {
            setData(prev => ({ ...prev, uvt_restrictions: [] }));
        }
    }, [setData]);

    useEffect(() => {
        if (!isEditing) setSelectedYears([]);
    }, [selectedFaculty, isEditing]);

    const handleStartEdit = (fIndex) => {
        const restriction = data.uvt_restrictions[fIndex];
        if (!restriction) return;
        setEditingIndex(fIndex);
        setSelectedFaculty(restriction.faculty || "");
        setSelectedSpecs(restriction.specializations || []);
        setSelectedYears(restriction.years || []);
    };

    const handleCancelEdit = () => {
        setEditingIndex(null);
        setSelectedFaculty("");
        setSelectedSpecs([]);
        setSelectedYears([]);
    };

    const handleAddOrUpdateRestriction = () => {
        if (!selectedFaculty) return;
        const newRestrictions = [...(data.uvt_restrictions || [])];
        const yearsToAdd = availableYears.length > 0 ? selectedYears : [];
        const entry = { faculty: selectedFaculty, specializations: selectedSpecs };
        if (yearsToAdd.length > 0) entry.years = yearsToAdd;

        if (isEditing) {
            newRestrictions[editingIndex] = entry;
            setData({ ...data, uvt_restrictions: newRestrictions });
            handleCancelEdit();
            return;
        }

        const existingIndex = newRestrictions.findIndex(r => r.faculty === selectedFaculty);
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
                    Faculty Restrictions
                </Typography>
                <Typography variant="body2" color="rgba(255,255,255,0.6)" mt={1}>
                    Control who can apply to this UVT collective project by specifying eligible faculties and specializations.
                </Typography>
            </Box>

            <Paper sx={{ p: 3, background: 'rgba(61, 170, 74, 0.08)', border: '1px solid rgba(61, 170, 74, 0.2)', borderRadius: 2 }}>
                <Typography variant="subtitle1" color="#3daa4a" fontWeight={600} mb={2} display="flex" alignItems="center" gap={1}>
                    <SchoolIcon fontSize="small" /> Define Eligibility Rules
                </Typography>

                {/* Faculty selector */}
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

                {/* Specialization multi-select */}
                <Autocomplete
                    multiple
                    size="small"
                    disabled={!selectedFaculty}
                    options={(selectedFaculty && UVT_FACULTIES_DATA[selectedFaculty]) ? Object.keys(UVT_FACULTIES_DATA[selectedFaculty].specs) : []}
                    getOptionLabel={(option) => {
                        // option is the RO key
                        return (selectedFaculty && UVT_FACULTIES_DATA[selectedFaculty]) ? getSpecLabel(selectedFaculty, option) : option;
                    }}
                    value={selectedSpecs}
                    onChange={(_, newValue) => setSelectedSpecs(newValue)}
                    renderInput={(params) => (
                        <TextField {...params} label={selectedFaculty ? "Select Specializations" : "First select a faculty"} sx={inputStyles} />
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

                {/* Display current restrictions */}
                {data.uvt_restrictions && data.uvt_restrictions.length > 0 ? (
                    <Box>
                        <Typography variant="subtitle2" color="white" mb={1} fontWeight={600}>Active Restrictions:</Typography>
                        {data.uvt_restrictions.map((restriction, fIndex) => (
                            <Paper key={fIndex} sx={{ p: 2, mb: 1.5, background: editingIndex === fIndex ? 'rgba(61, 170, 74, 0.08)' : 'rgba(255,255,255,0.05)', borderRadius: 1.5, border: editingIndex === fIndex ? '1px solid rgba(61, 170, 74, 0.4)' : '1px solid rgba(255,255,255,0.08)' }}>
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                                    <Typography variant="body2" color="#90caf9" fontWeight={600}>
                                        {getFacultyLabel(restriction.faculty)}
                                        {editingIndex === fIndex && (
                                            <Typography component="span" variant="caption" color="#3daa4a" sx={{ ml: 1, fontStyle: 'italic' }}>
                                                (editing)
                                            </Typography>
                                        )}
                                    </Typography>
                                    <Box display="flex" gap={0.5}>
                                        <IconButton size="small" onClick={() => handleStartEdit(fIndex)} sx={{ color: '#2196f3', bgcolor: 'rgba(33, 150, 243, 0.1)' }} title="Edit restriction">
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                        <IconButton size="small" onClick={() => handleRemoveRestriction(fIndex)} sx={{ color: '#ef5350', bgcolor: 'rgba(244, 67, 54, 0.1)' }} title="Remove restriction">
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </Box>
                                </Box>
                                <Box display="flex" gap={0.8} flexWrap="wrap">
                                    {restriction.specializations && restriction.specializations.length > 0 ? (
                                        restriction.specializations.map((spec) => (
                                            <Chip
                                                key={spec}
                                                label={getSpecLabel(restriction.faculty, spec)}
                                                size="small"
                                                onDelete={() => handleRemoveSpec(fIndex, spec)}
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
                                                onDelete={() => handleRemoveYear(fIndex, y)}
                                                sx={{ bgcolor: 'rgba(156, 39, 176, 0.2)', color: '#ce93d8', border: '1px solid rgba(156, 39, 176, 0.4)', '& .MuiChip-deleteIcon': { color: 'rgba(255,255,255,0.5)', '&:hover': { color: '#ef5350' } } }}
                                            />
                                        ))}
                                    </Box>
                                )}
                            </Paper>
                        ))}
                    </Box>
                ) : (
                    <Box sx={{ p: 2, textAlign: 'center', bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 1, border: '1px dashed rgba(255,255,255,0.1)' }}>
                        <Typography variant="caption" color="rgba(255,255,255,0.5)">
                            No restrictions added yet. The project will be available to ALL UVT students.
                        </Typography>
                    </Box>
                )}
            </Paper>
        </Box>
    );
};

export default StepFacultyRestrictions;
