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
import PolicyIcon from '@mui/icons-material/Policy';

// Mapping Structure: Key is Romanian (Backend/SSO), Value is English (UI)
const UVT_FACULTIES_DATA = {
    "Facultatea de Arte și Design": {
        en: "Faculty of Arts and Design",
        specs: {
            "Arte Plastice": "Fine Arts",
            "Design": "Design",
            "Istoria și teoria artei": "History and Theory of Art",
            "Muzică": "Music",
            "Arte vizuale": "Visual Arts"
        }
    },
    "Facultatea de Chimie, Biologie, Geografie": {
        en: "Faculty of Chemistry, Biology, Geography",
        specs: {
            "Biologie": "Biology",
            "Chimie": "Chemistry",
            "Geografie": "Geography",
            "Știința mediului": "Environmental Science",
            "Biochimie": "Biochemistry"
        }
    },
    "Facultatea de Drept": {
        en: "Faculty of Law",
        specs: {
            "Drept": "Law",
            "Drept European": "European Law",
            "Drept Internațional": "International Law"
        }
    },
    "Facultatea de Economie și de Administrare a Afacerilor": {
        en: "Faculty of Economics and Business Administration",
        specs: {
            "Economie": "Economics",
            "Finanțe și Bănci": "Finance and Banking",
            "Contabilitate": "Accounting",
            "Management": "Management",
            "Marketing": "Marketing",
            "Afaceri Internaționale": "International Business",
            "Informatică Economică": "Business Informatics"
        }
    },
    "Facultatea de Educație Fizică și Sport": {
        en: "Faculty of Physical Education and Sport",
        specs: {
            "Educație fizică și sport": "Physical Education and Sport",
            "Kinetoterapie": "Kinesiotherapy",
            "Sport și performanță motrică": "Sport and Motor Performance"
        }
    },
    "Facultatea de Fizică": {
        en: "Faculty of Physics",
        specs: {
            "Fizică": "Physics",
            "Fizică informatică": "Computational Physics",
            "Fizică medicală": "Medical Physics",
            "Biofizică": "Biophysics"
        }
    },
    "Facultatea de Litere, Istorie și Teologie": {
        en: "Faculty of Letters, History and Theology",
        specs: {
            "Limba și literatura română": "Romanian Language and Literature",
            "Limbi moderne aplicate": "Applied Modern Languages",
            "Istorie": "History",
            "Teologie": "Theology",
            "Filosofie": "Philosophy",
            "Științe ale comunicării": "Communication Sciences"
        }
    },
    "Facultatea de Matematică și Informatică": {
        en: "Faculty of Mathematics and Computer Science",
        specs: {
            "Informatică": "Computer Science",
            "Matematică": "Mathematics",
            "Matematică-Informatică": "Mathematics-Informatics",
            "Calculatoare și tehnologia informației": "Computers and Information Technology"
        }
    },
    "Facultatea de Muzică și Teatru": {
        en: "Faculty of Music and Theatre",
        specs: {
            "Muzică": "Music",
            "Artele spectacolului": "Performing Arts",
            "Pedagogie muzicală": "Music Pedagogy"
        }
    },
    "Facultatea de Sociologie și Psihologie": {
        en: "Faculty of Sociology and Psychology",
        specs: {
            "Psihologie": "Psychology",
            "Sociologie": "Sociology",
            "Asistență socială": "Social Work",
            "Resurse umane": "Human Resources"
        }
    },
    "Facultatea de Științe Politice, Filosofie și Științe ale Comunicării": {
        en: "Faculty of Political Sciences, Phil. & Comm. Sciences",
        specs: {
            "Științe politice": "Political Sciences",
            "Filosofie": "Philosophy",
            "Științe ale comunicării": "Communication Sciences",
            "Relații internaționale": "International Relations"
        }
    }
};

const StepFacultyRestrictions = ({ data, setData }) => {
    const [selectedFaculty, setSelectedFaculty] = useState("");
    const [selectedSpecs, setSelectedSpecs] = useState([]);

    useEffect(() => {
        if (!data.uvt_restrictions) {
            setData(prev => ({ ...prev, uvt_restrictions: [] }));
        }
    }, [setData]);

    const handleAddRestriction = () => {
        if (selectedFaculty) {
            const newRestrictions = [...(data.uvt_restrictions || [])];
            const existingIndex = newRestrictions.findIndex(r => r.faculty === selectedFaculty);

            if (existingIndex >= 0) {
                // If it already exists, merge specializations.
                // If the new addition has NO specs (meaning ALL), we should probably clear the existing specs 
                // to indicate it's now open to ALL, OR just append nothing.
                // Let's adopt the strategy: if currently adding "All" (empty list), it overwrites to "All".
                if (selectedSpecs.length === 0) {
                    newRestrictions[existingIndex].specializations = [];
                } else {
                    // Logic: If existing was "All" (empty), and we add specific, it remains "All" unless we decide otherwise.
                    // Usually "All" encompasses specific ones. So if existing is empty, do nothing.
                    // If existing has specs, append new ones.
                    if (newRestrictions[existingIndex].specializations.length > 0) {
                        const merged = [...new Set([...newRestrictions[existingIndex].specializations, ...selectedSpecs])];
                        newRestrictions[existingIndex].specializations = merged;
                    }
                }
            } else {
                newRestrictions.push({ faculty: selectedFaculty, specializations: selectedSpecs });
            }

            setData({ ...data, uvt_restrictions: newRestrictions });
            setSelectedFaculty("");
            setSelectedSpecs([]);
        }
    };

    const handleRemoveRestriction = (facultyIndex) => {
        const newRestrictions = data.uvt_restrictions.filter((_, i) => i !== facultyIndex);
        setData({ ...data, uvt_restrictions: newRestrictions });
    };

    const handleRemoveSpec = (facultyIndex, spec) => {
        const newRestrictions = [...data.uvt_restrictions];
        newRestrictions[facultyIndex].specializations = newRestrictions[facultyIndex].specializations.filter(s => s !== spec);
        if (newRestrictions[facultyIndex].specializations.length === 0) {
            newRestrictions.splice(facultyIndex, 1);
        }
        setData({ ...data, uvt_restrictions: newRestrictions });
    };

    // Helper to get English label
    const getFacultyLabel = (roName) => UVT_FACULTIES_DATA[roName]?.en || roName;
    const getSpecLabel = (facultyRo, specRo) => UVT_FACULTIES_DATA[facultyRo]?.specs?.[specRo] || specRo;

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

                <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={handleAddRestriction}
                    disabled={!selectedFaculty}
                    sx={{
                        mb: 3,
                        color: '#2196f3',
                        borderColor: '#2196f3',
                        '&:disabled': { borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.3)' }
                    }}
                >
                    Add Restriction Rule
                </Button>

                {/* Display current restrictions */}
                {data.uvt_restrictions && data.uvt_restrictions.length > 0 ? (
                    <Box>
                        <Typography variant="subtitle2" color="white" mb={1} fontWeight={600}>Active Restrictions:</Typography>
                        {data.uvt_restrictions.map((restriction, fIndex) => (
                            <Paper key={fIndex} sx={{ p: 2, mb: 1.5, background: 'rgba(255,255,255,0.05)', borderRadius: 1.5, border: '1px solid rgba(255,255,255,0.08)' }}>
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                                    <Typography variant="body2" color="#90caf9" fontWeight={600}>
                                        {getFacultyLabel(restriction.faculty)}
                                    </Typography>
                                    <IconButton size="small" onClick={() => handleRemoveRestriction(fIndex)} sx={{ color: '#ef5350', bgcolor: 'rgba(244, 67, 54, 0.1)' }}>
                                        <DeleteIcon fontSize="small" />
                                    </IconButton>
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
