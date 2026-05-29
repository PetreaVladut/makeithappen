import * as React from "react";
import {
  Box,
  Typography,
  Stack,
  Card,
  Divider,
  TextField,
  Avatar,
  Breadcrumbs,
  Link,
  useTheme,
  CircularProgress,
  Button,
  Snackbar,
  Alert,
  Autocomplete,
  Tooltip,
  InputAdornment,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  List,
  ListItem,
  ListItemText,
} from "@mui/material";

import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import CancelIcon from "@mui/icons-material/Cancel";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import SchoolIcon from "@mui/icons-material/School";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import CloseIcon from "@mui/icons-material/Close";
import axios from "axios";
import { API_BASE, BASE_URL } from "../../Auth/Utilities/contants.js";
import { phonePrefixes } from "../../Auth/Utilities/phonePrefixes.js";
import { authFetch } from "../../Auth/Utilities/authFetch.jsx";
function PhoneFieldProfile({ value, onChange, disabled }) {
  const defaultPrefix = phonePrefixes.find(p => p.code === '+40') || phonePrefixes[0];
  
  // Parse phone value to extract prefix and number
  const parsePhoneValue = React.useCallback((phoneValue) => {
    if (!phoneValue || phoneValue === '') {
      return { prefix: defaultPrefix, number: '' };
    }
    
    // Sort prefixes by length (longest first) to match correctly
    const sortedPrefixes = [...phonePrefixes].sort((a, b) => b.code.length - a.code.length);
    
    // Try to find matching prefix
    const found = sortedPrefixes.find(p => phoneValue.startsWith(p.code));
    if (found) {
      return { prefix: found, number: phoneValue.replace(found.code, '') };
    }
    
    // If no prefix found, check if it starts with +
    if (phoneValue.startsWith('+')) {
      // Try to extract prefix manually (1-4 digits after +)
      const match = phoneValue.match(/^(\+\d{1,4})/);
      if (match) {
        const customPrefix = { code: match[1], country: 'Custom', flag: '🌐' };
        return { prefix: customPrefix, number: phoneValue.replace(match[1], '') };
      }
    }
    
    return { prefix: defaultPrefix, number: phoneValue };
  }, [defaultPrefix]);

  const [prefixValue, setPrefixValue] = React.useState(() => {
    return parsePhoneValue(value).prefix;
  });
  const [phoneNumber, setPhoneNumber] = React.useState(() => {
    return parsePhoneValue(value).number;
  });
  
  const lastPropValue = React.useRef(value);
  const skipNextUpdate = React.useRef(false);

  // Update local state when value prop changes externally
  React.useEffect(() => {
    if (value !== lastPropValue.current && !skipNextUpdate.current) {
      const parsed = parsePhoneValue(value);
      setPrefixValue(parsed.prefix);
      setPhoneNumber(parsed.number);
      lastPropValue.current = value;
    }
    skipNextUpdate.current = false;
  }, [value, parsePhoneValue]);

  // Send update to parent when local state changes
  React.useEffect(() => {
    let newValue = '';
    if (prefixValue && phoneNumber) {
      newValue = `${prefixValue.code}${phoneNumber}`;
    } else if (phoneNumber) {
      newValue = phoneNumber;
    }
    
    // Only update if value actually changed and is not empty
    if (newValue && newValue !== lastPropValue.current) {
      skipNextUpdate.current = true;
      lastPropValue.current = newValue;
      onChange(newValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefixValue, phoneNumber]);

  return (
    <Stack direction="row" spacing={1}>
      <Autocomplete
        value={prefixValue}
        onChange={(event, newValue) => {
          if (newValue) {
            setPrefixValue(newValue);
          }
        }}
        onInputChange={(event, newInputValue) => {
          if (newInputValue && newInputValue.startsWith('+')) {
            const found = phonePrefixes.find(p => p.code === newInputValue);
            if (found) {
              setPrefixValue(found);
            } else {
              setPrefixValue({ code: newInputValue, country: 'Custom', flag: '🌐' });
            }
          }
        }}
        options={phonePrefixes}
        getOptionLabel={(option) => typeof option === 'string' ? option : `${option.flag} ${option.code} - ${option.country}`}
        isOptionEqualToValue={(option, value) => option.code === value.code}
        freeSolo
        disabled={disabled}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder="+40"
            sx={{ minWidth: { xs: 145, sm: 180 } }}
            size="small"
          />
        )}
        renderOption={(props, option) => (
          <Box component="li" {...props}>
            {option.flag} {option.code} - {option.country}
          </Box>
        )}
      />
      <TextField
        fullWidth
        size="small"
        value={phoneNumber}
        onChange={e => {
          const val = e.target.value.replace(/\D/g, '');
          setPhoneNumber(val);
        }}
        disabled={disabled}
        placeholder="700000000 (edit profile to complete)"
        inputProps={{ maxLength: 15 }}
      />
    </Stack>
  );
}

export default function ProfilePage() {
  const theme = useTheme();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [isEditing, setIsEditing] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState({ open: false, message: "", severity: "success" });
  const [editedData, setEditedData] = React.useState({
    faculty: "",
    university: "",
    phone: "",
    position: "",
    esco_skills: [],
  });
  const [profileData, setProfileData] = React.useState({
    first_name: "",
    last_name: "",
    email: "",
    username: "",
    role: "",
    faculty: "",
    university: "",
    phone: "",
    position: "",
    study_type: "",
    study_program: "",
    specialization: "",
    study_year: "",
    sso: true,
    participation_history: [],
  });
  const [cvFile, setCvFile] = React.useState(null);
  const [cvUrl, setCvUrl] = React.useState(null);
  const [changePasswordDialogOpen, setChangePasswordDialogOpen] = React.useState(false);
  const [changePasswordStep, setChangePasswordStep] = React.useState(1);
  const [changePasswordCode, setChangePasswordCode] = React.useState("");
  const [changePasswordNew, setChangePasswordNew] = React.useState("");
  const [changePasswordConfirm, setChangePasswordConfirm] = React.useState("");
  const [changePasswordLoading, setChangePasswordLoading] = React.useState(false);
  const [changePasswordError, setChangePasswordError] = React.useState("");
  const [showNewPassword, setShowNewPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [myTickets, setMyTickets] = React.useState([]);
  const [myTicketsLoading, setMyTicketsLoading] = React.useState(false);
  const [selectedTicket, setSelectedTicket] = React.useState(null);
  const [escoSearchInput, setEscoSearchInput] = React.useState("");
  const [escoSuggestions, setEscoSuggestions] = React.useState([]);
  const [escoLoading, setEscoLoading] = React.useState(false);
  const [escoSelectedOption, setEscoSelectedOption] = React.useState(null);

  const isEuvtUser = profileData.username?.endsWith("_euvt");
  const participationHistory = Array.isArray(profileData.participation_history)
    ? profileData.participation_history
    : [];
  // Students with e-UVT imported data (specialization, year, program) cannot edit Institution/Company or Position
  const isStudentWithEuvtData =
    profileData.role === "student" &&
    (profileData.username?.endsWith("_euvt") ||
      !!(profileData.specialization || profileData.study_year || profileData.study_program));
  const lockInstitutionAndPosition = isStudentWithEuvtData;
  // e-UVT users can only edit Phone number
  const onlyPhoneEditable = isEuvtUser;

  const handleEdit = () => {
    setEditedData({
      faculty: profileData.faculty || "",
      university: profileData.university || "",
      phone: profileData.phone || "",
      position: profileData.position || "",
      esco_skills: Array.isArray(profileData.esco_skills) ? profileData.esco_skills : [],
    });
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedData({
      faculty: profileData.faculty || "",
      university: profileData.university || "",
      phone: profileData.phone || "",
      position: profileData.position || "",
    });
  };

  const handleSave = async () => {
    try {
      const payload = onlyPhoneEditable
        ? { phone: editedData.phone }
        : {
            faculty: editedData.faculty,
            phone: editedData.phone,
            ...(lockInstitutionAndPosition ? {} : { university: editedData.university, position: editedData.position }),
            esco_skills: Array.isArray(editedData.esco_skills) ? editedData.esco_skills : [],
          };
      const response = await axios.patch(
        `${API_BASE}/auth/me/`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
            "Content-Type": "application/json",
          },
        }
      );
      setProfileData(prev => ({
        ...prev,
        ...(onlyPhoneEditable ? { phone: editedData.phone } : {
          faculty: editedData.faculty,
          phone: editedData.phone,
          ...(lockInstitutionAndPosition ? {} : { university: editedData.university, position: editedData.position }),
          esco_skills: Array.isArray(editedData.esco_skills) ? editedData.esco_skills : [],
        }),
      }));
      setIsEditing(false);
      setSaveStatus({
        open: true,
        message: "Profile updated successfully!",
        severity: "success"
      });
    } catch (err) {
      console.error("Failed to update profile:", err);
      setSaveStatus({
        open: true,
        message: "Failed to update profile. Please try again.",
        severity: "error"
      });
    }
  };

  const handleCVUpload = async () => {
    if (!cvFile) return;

    const formData = new FormData();
    formData.append("cv", cvFile);

    try {
      const res = await axios.post(`${API_BASE}/auth/upload-cv/`, formData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          "Content-Type": "multipart/form-data",
        },
      });

      setCvUrl(res.data.cv_url);
      setCvFile(null);

      setSaveStatus({
        open: true,
        message: "CV uploaded successfully!",
        severity: "success",
      });
    } catch (err) {
      console.error("Upload error", err);
      setSaveStatus({
        open: true,
        message: "Failed to upload CV",
        severity: "error",
      });
    }
  };


  const handleCloseSnackbar = () => {
    setSaveStatus(prev => ({ ...prev, open: false }));
  };

  const closeChangePasswordDialog = () => {
    setChangePasswordDialogOpen(false);
    setChangePasswordStep(1);
    setChangePasswordCode("");
    setChangePasswordNew("");
    setChangePasswordConfirm("");
    setChangePasswordError("");
    setChangePasswordLoading(false);
  };

  const handleChangePasswordRequest = async () => {
    setChangePasswordError("");
    setChangePasswordLoading(true);
    try {
      await axios.post(`${API_BASE}/auth/change-password-request/`, {}, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          "Content-Type": "application/json",
        },
      });
      setChangePasswordStep(2);
    } catch (err) {
      setChangePasswordError(err.response?.data?.detail || "Failed to send code. Please try again.");
    } finally {
      setChangePasswordLoading(false);
    }
  };

  const handleChangePasswordConfirm = async () => {
    setChangePasswordError("");
    const code = changePasswordCode.trim();
    if (!code) {
      setChangePasswordError("Verification code is required.");
      return;
    }
    if (!changePasswordNew || changePasswordNew.length < 8) {
      setChangePasswordError("New password must be at least 8 characters.");
      return;
    }
    if (changePasswordNew !== changePasswordConfirm) {
      setChangePasswordError("New password and confirmation do not match.");
      return;
    }
    setChangePasswordLoading(true);
    try {
      await axios.post(
        `${API_BASE}/auth/change-password/`,
        {
          code,
          new_password: changePasswordNew,
          new_password_confirm: changePasswordConfirm,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
            "Content-Type": "application/json",
          },
        }
      );
      setChangePasswordStep(3);
      setSaveStatus({ open: true, message: "Password has been changed successfully.", severity: "success" });
    } catch (err) {
      setChangePasswordError(err.response?.data?.detail || "Invalid or expired code. Please request a new one.");
    } finally {
      setChangePasswordLoading(false);
    }
  };

  React.useEffect(() => {
    if (!escoSearchInput.trim()) {
      setEscoSuggestions([]);
      return;
    }

    let isActive = true;
    const controller = new AbortController();
    const fetchAutocomplete = async () => {
      setEscoLoading(true);
      try {
        const response = await axios.get(`http://localhost:8080/search`, {
          params: {
            text: escoSearchInput,
            language: 'en',
          },
          signal: controller.signal,
        });
        if (!isActive) return;

        const data = response.data;
        const results = Array.isArray(data?.results)
          ? data.results
          : Array.isArray(data?._embedded?.results)
          ? data._embedded.results
          : [];
        const normalized = results
          .filter(item => item?.uri)
          .map(item => {
            const label =
              item?.prefLabel ||
              item?.title ||
              item?.preferredLabel?.en ||
              item?.preferredLabel ||
              item?.label ||
              item?.name ||
              "";
            return { uri: item.uri, label };
          })
          .filter(item => item.label);
        setEscoSuggestions(normalized.slice(0, 10));
      } catch (err) {
        if (!isActive) return;
        console.error('ESCO suggestions error', err);
        setEscoSuggestions([]);
      } finally {
        if (isActive) setEscoLoading(false);
      }
    };

    const timer = setTimeout(fetchAutocomplete, 250);
    return () => {
      isActive = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [escoSearchInput]);

  React.useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const response = await axios.get(`${API_BASE}/auth/me/`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          },
        });
        setProfileData(response.data);
        setEditedData({
          faculty: response.data.faculty || "",
          university: response.data.university || "",
          phone: response.data.phone || "",
          position: response.data.position || "",
          esco_skills: Array.isArray(response.data.esco_skills) ? response.data.esco_skills : [],
        });
        setCvUrl(response.data.cv_url || null);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load profile data:", err);
        setError("Failed to load profile data");
        setLoading(false);
      }
    };

    fetchProfileData();
  }, []);

  React.useEffect(() => {
    if (loading) return;
    const fetchMyTickets = async () => {
      setMyTicketsLoading(true);
      try {
        const res = await authFetch("/auth/reports/?status=all&mine=1", { method: "GET" });
        if (res.ok) {
          const data = await res.json();
          setMyTickets(Array.isArray(data) ? data : []);
        } else {
          setMyTickets([]);
        }
      } catch (e) {
        setMyTickets([]);
      } finally {
        setMyTicketsLoading(false);
      }
    };
    fetchMyTickets();
  }, [loading]);

  const formatHistoryDate = React.useCallback((value) => {
    if (!value) return "Date unavailable";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "Date unavailable";
    return parsed.toLocaleDateString();
  }, []);

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        flex: 1,
        width: '100%',
        px: { xs: 2, md: 6 },
        py: 3,
      }}>
      <Typography variant="h4" sx={{ mt: 2, mb: 3, color: 'text.primary' }}>
        My Profile
      </Typography>

      <Stack
        spacing={4}
        sx={{
          width: '100%',
          maxWidth: { xs: '100%', sm: '800px' },
          mt: 4,
          mx: 'auto',
        }}>
        <Card
          sx={{
            p: { xs: 2, sm: 3 },
            transition: 'all 0.3s ease',
            '&:hover': { boxShadow: theme.shadows[8] },
            bgcolor:
              theme.palette.mode === 'dark'
                ? 'background.paper'
                : 'background.default',
          }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            mb={2}
            sx={{ flexWrap: 'nowrap', gap: 1 }}
          >
            <Typography variant="h6" color="text.primary" sx={{ minWidth: 0, flexShrink: 0 }}>
              Personal Info
            </Typography>
            <Button
              onClick={isEditing ? handleSave : handleEdit}
              variant={isEditing ? "contained" : "outlined"}
              color={isEditing ? "success" : "primary"}
              startIcon={isEditing ? <SaveIcon /> : <EditIcon />}
              size="small"
              sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
            >
              {isEditing ? "Save changes" : "Edit profile"}
            </Button>
          </Stack>
          <Divider sx={{ mb: 3 }} />

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={3}
            alignItems="flex-start"
          >
            <Box>
              <Avatar
                sx={{
                  width: { xs: 80, md: 120 },
                  height: { xs: 80, md: 120 },
                  fontSize: { xs: '2rem', md: '3rem' },
                  bgcolor: theme.palette.primary.main,
                }}>
                {profileData.first_name?.[0]}
                {profileData.last_name?.[0]}
              </Avatar>
            </Box>

            <Stack spacing={3} flexGrow={1}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                width="100%"
              >
                <TextField
                  label="First Name"
                  fullWidth
                  size="small"
                  value={profileData.first_name}
                  disabled
                />
                <TextField
                  label="Last Name"
                  fullWidth
                  size="small"
                  value={profileData.last_name}
                  disabled
                />
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Username"
                  fullWidth
                  size="small"
                  value={profileData.username}
                  disabled
                />
                <TextField
                  label="Email"
                  fullWidth
                  size="small"
                  value={profileData.email}
                  disabled
                  InputProps={{ startAdornment: <EmailRoundedIcon sx={{ mr: 1 }} /> }}
                />
              </Stack>

              {/* For non e-UVT users: Institution and Faculty on same row */}
              {!(profileData.study_type || profileData.study_program || profileData.specialization || profileData.study_year) ? (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    label="Institution/Company"
                    fullWidth
                    size="small"
                    value={
                      isEditing ? editedData.university : profileData.university
                    }
                    onChange={e =>
                      setEditedData(prev => ({ ...prev, university: e.target.value }))
                    }
                    disabled={!isEditing || lockInstitutionAndPosition || onlyPhoneEditable}
                  />
                  <TextField
                    label="Faculty"
                    fullWidth
                    size="small"
                    value={isEditing ? editedData.faculty : profileData.faculty}
                    onChange={e =>
                      setEditedData(prev => ({ ...prev, faculty: e.target.value }))
                    }
                    disabled={!isEditing || onlyPhoneEditable}
                  />
                </Stack>
              ) : (
                <TextField
                  label="Institution/Company"
                  fullWidth
                  size="small"
                  value={
                    isEditing ? editedData.university : profileData.university
                  }
                  onChange={e =>
                    setEditedData(prev => ({ ...prev, university: e.target.value }))
                  }
                  disabled={!isEditing || lockInstitutionAndPosition || onlyPhoneEditable}
                />
              )}

              <TextField
                label="Position"
                fullWidth
                size="small"
                value={isEditing ? editedData.position : profileData.position}
                onChange={e =>
                  setEditedData(prev => ({ ...prev, position: e.target.value }))
                }
                disabled={!isEditing || lockInstitutionAndPosition || onlyPhoneEditable}
                placeholder="e.g., Software Engineer, Student, Manager, etc."
                sx={{ mb: 2 }}
              />

              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" sx={{ mb: 0.5, display: 'block' }}>
                  Phone Number
                </Typography>
                <PhoneFieldProfile
                  value={isEditing ? editedData.phone : profileData.phone}
                  onChange={(value) => setEditedData(prev => ({ ...prev, phone: value }))}
                  disabled={!isEditing}
                />
              </Box>

              <Box sx={{ mb: 2 }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                  <Typography variant="subtitle2">ESCO Skills</Typography>
                  <Tooltip title="Search and add ESCO skills so your profile can match relevant opportunities.">
                    <InfoOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                  </Tooltip>
                </Stack>
                {!isEditing ? (
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    {(Array.isArray(profileData.esco_skills) ? profileData.esco_skills : []).map((skill, idx) => (
                      <Chip key={`${skill.uri || skill.label}-${idx}`} label={skill.label || skill.uri || "Unnamed skill"} />
                    ))}
                    {!profileData.esco_skills?.length && (
                      <Typography variant="body2" color="text.secondary">No skills added yet.</Typography>
                    )}
                  </Stack>
                ) : (
                  <>
                    <Autocomplete
                      sx={{ mb: 1 }}
                      options={escoSuggestions}
                      freeSolo
                      loading={escoLoading}
                      value={escoSelectedOption}
                      inputValue={escoSearchInput}
                      onInputChange={(event, newValue) => {
                        setEscoSearchInput(newValue);
                      }}
                      onChange={(event, newValue) => {
                        if (!newValue) return;
                        const newSkill = typeof newValue === 'string'
                          ? { uri: null, label: newValue }
                          : newValue;

                        setEditedData(prev => {
                          const existing = Array.isArray(prev.esco_skills) ? prev.esco_skills : [];
                          const duplicate = existing.some(s => s.uri === newSkill.uri && s.label === newSkill.label);
                          if (duplicate) return prev;
                          return { ...prev, esco_skills: [...existing, newSkill] };
                        });
                        setEscoSelectedOption(null);
                        setEscoSearchInput('');
                      }}
                      getOptionLabel={(option) => {
                        if (!option) return '';
                        if (typeof option === 'string') return option;
                        return option.label || option.uri || '';
                      }}
                      clearIcon={<CloseIcon sx={{ fontSize: '0.85rem', color: 'text.secondary', opacity: 0.45 }} />}
                      slotProps={{
                        clearIndicator: {
                          sx: {
                            p: 0.125,
                            width: 20,
                            height: 20,
                            mr: 0.25,
                            opacity: 0.90,
                            '&:hover': { opacity: 0.9 },
                          },
                        },
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Add a skill"
                          size="small"
                          placeholder="Search ESCO skills..."
                          InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                              <>
                                {escoLoading ? <CircularProgress color="inherit" size={18} /> : null}
                                {params.InputProps.endAdornment}
                              </>
                            ),
                          }}
                        />
                      )}
                      renderOption={(props, option) => (
                        <Box component="li" {...props}>
                          {option.label || option.uri}
                        </Box>
                      )}
                    />

                    {Array.isArray(editedData.esco_skills) && editedData.esco_skills.length > 0 ? (
                      <Stack direction="row" spacing={1} flexWrap="wrap">
                        {editedData.esco_skills.map((skill, idx) => (
                          <Chip
                            key={`${skill.uri || skill.label}-${idx}`}
                            label={skill.label || skill.uri || "Unnamed skill"}
                            onDelete={() => {
                              setEditedData(prev => ({
                                ...prev,
                                esco_skills: (prev.esco_skills || []).filter((_, i) => i !== idx),
                              }));
                            }}
                          />
                        ))}
                      </Stack>
                    ) : (
                      <Typography variant="body2" color="text.secondary">No skills added yet.</Typography>
                    )}
                  </>
                )}
              </Box>

              {/* Academic Information (e-UVT): show only if @e-uvt.ro email or all main academic fields are completed */}
              {(() => {
                const email = (profileData.email || '').trim().toLowerCase();
                const isEuvtEmail = email.endsWith('@e-uvt.ro');
                const mainFields = [profileData.faculty, profileData.study_type, profileData.study_program, profileData.specialization, profileData.study_year];
                const allAcademicComplete = mainFields.every(v => v != null && String(v).trim() !== '');
                return isEuvtEmail || allAcademicComplete;
              })() && (
                <Box
                  sx={{
                    mb: 3,
                    p: 2.5,
                    borderRadius: 3,
                    background: theme.palette.mode === 'dark' 
                      ? 'linear-gradient(135deg, rgba(25, 118, 210, 0.15) 0%, rgba(156, 39, 176, 0.1) 100%)'
                      : 'linear-gradient(135deg, rgba(25, 118, 210, 0.08) 0%, rgba(156, 39, 176, 0.05) 100%)',
                    border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(25, 118, 210, 0.3)' : 'rgba(25, 118, 210, 0.2)'}`,
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', gap: 0.75 }}>
                    <Box
                      sx={{
                        width: { xs: 36, sm: 32 },
                        height: { xs: 36, sm: 32 },
                        minWidth: { xs: 36, sm: 32 },
                        minHeight: { xs: 36, sm: 32 },
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'linear-gradient(135deg, #1976d2 0%, #9c27b0 100%)',
                        flexShrink: 0,
                      }}
                    >
                      <SchoolIcon sx={{ fontSize: { xs: '1.25rem', sm: '1.1rem' }, color: '#fff' }} />
                    </Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary', flex: 1, minWidth: 0 }}>
                      Academic Information
                    </Typography>
                    <Box
                      sx={{
                        px: 1.25,
                        py: 0.35,
                        borderRadius: 1,
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(0, 200, 83, 0.2)' : 'rgba(0, 200, 83, 0.1)',
                        border: '1px solid rgba(0, 200, 83, 0.3)',
                        flexShrink: 0,
                      }}
                    >
                      <Typography variant="caption" sx={{ color: '#00c853', fontWeight: 600, fontSize: '0.65rem', whiteSpace: 'nowrap' }}>
                        e-UVT
                      </Typography>
                    </Box>
                  </Stack>

                  {/* Main enrollment */}
                  <Stack spacing={1.5}>
                    {profileData.study_year && (
                      <Stack direction="row" alignItems="center" spacing={1.5}>
                        <Box
                          sx={{
                            minWidth: 44,
                            height: 44,
                            borderRadius: 2,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
                            boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)',
                          }}
                        >
                          <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '1.1rem' }}>
                            {profileData.study_year}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>
                            YEAR
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary', lineHeight: 1.2 }}>
                            {profileData.study_type || 'University Studies'}
                          </Typography>
                        </Box>
                      </Stack>
                    )}

                    {profileData.faculty && (
                      <Box sx={{ 
                        p: 1.5, 
                        borderRadius: 2, 
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                        border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)'}`,
                      }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          Faculty
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                          {profileData.faculty}
                        </Typography>
                      </Box>
                    )}

                    {profileData.study_program && (
                      <Box sx={{ 
                        p: 1.5, 
                        borderRadius: 2, 
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                        border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)'}`,
                      }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          Program
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                          {profileData.study_program}
                        </Typography>
                      </Box>
                    )}

                    {profileData.specialization && (
                      <Box sx={{ 
                        p: 1.5, 
                        borderRadius: 2, 
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                        border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)'}`,
                      }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          Specialization
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                          {profileData.specialization}
                        </Typography>
                      </Box>
                    )}
                  </Stack>

                  {/* Other enrollments (same block, subtle) */}
                  {Array.isArray(profileData.other_contexts) && profileData.other_contexts.length > 0 && (
                    <>
                      <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500, mt: 2.5, mb: 1, fontSize: '0.8rem' }}>
                        Other enrollments
                      </Typography>
                      <Stack spacing={2}>
                        {profileData.other_contexts.map((raw, idx) => {
                          if (typeof raw !== 'string' || !raw.trim()) return null;
                          const parts = raw.split('|');
                          const faculty = parts[0]?.trim() || '';
                          const studyType = parts[1]?.trim() || '';
                          const program = parts[2]?.trim() || '';
                          const specialization = parts[3]?.trim() || '';
                          const year = parts[5]?.trim() || '';
                          return (
                            <Stack key={idx} spacing={1} sx={{ pl: 1, borderLeft: `2px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'}` }}>
                              {faculty && (
                                <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary', fontSize: '0.875rem' }}>
                                  {faculty}
                                </Typography>
                              )}
                              <Stack direction="row" flexWrap="wrap" gap={1} sx={{ color: 'text.secondary' }}>
                                {year && (
                                  <Typography component="span" variant="caption" sx={{ fontSize: '0.75rem' }}>
                                    Year {year}
                                  </Typography>
                                )}
                                {studyType && (
                                  <Typography component="span" variant="caption" sx={{ fontSize: '0.75rem' }}>
                                    {year ? ' · ' : ''}{studyType}
                                  </Typography>
                                )}
                                {program && (
                                  <Typography component="span" variant="caption" sx={{ fontSize: '0.75rem' }}>
                                    · {program}
                                  </Typography>
                                )}
                                {specialization && (
                                  <Typography component="span" variant="caption" sx={{ fontSize: '0.75rem' }}>
                                    · {specialization}
                                  </Typography>
                                )}
                              </Stack>
                            </Stack>
                          );
                        })}
                      </Stack>
                    </>
                  )}
                </Box>
              )}

              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
                sx={{ mt: 3 }}
              >
                <Typography variant="subtitle1" sx={{ minWidth: 100 }}>
                  Upload CV
                </Typography>
                <input
                  type="file"
                  accept="application/pdf"
                  id="cv-upload"
                  style={{ display: 'none' }}
                  onChange={e => setCvFile(e.target.files[0])}
                />
                <label htmlFor="cv-upload">
                  <Button variant="outlined" component="span">
                    Choose File
                  </Button>
                </label>
                {cvFile && (
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={handleCVUpload}
                  >
                    Upload
                  </Button>
                )}
              </Stack>

              {cvUrl && (
                <Card
                  variant="outlined"
                  sx={{
                    mt: 2,
                    p: 2,
                    bgcolor:
                      theme.palette.mode === 'dark'
                        ? 'background.paper'
                        : 'grey.50',
                    borderLeft: `6px solid ${theme.palette.primary.main}`,
                  }}>
                  <Typography variant="subtitle2" gutterBottom>
                    CV Uploaded
                  </Typography>
                  <a
                    href={cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: theme.palette.primary.main,
                      textDecoration: 'underline',
                    }}>
                    View your uploaded CV
                  </a>
                </Card>
              )}

              {isEditing && (
                <Stack
                  direction="row"
                  spacing={2}
                  justifyContent="flex-end"
                  sx={{ mt: 2 }}
                >
                  <Button
                    variant="outlined"
                    onClick={handleCancel}
                    startIcon={<CancelIcon />}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    onClick={handleSave}
                    startIcon={<SaveIcon />}
                    color="success"
                  >
                    Save Changes
                  </Button>
                </Stack>
              )}

              <Box
                sx={{
                  mt: 3,
                  py: 1.5,
                  px: 2,
                  borderRadius: 1.5,
                  bgcolor: theme.palette.mode === "dark" ? "action.hover" : "grey.100",
                  borderLeft: "3px solid",
                  borderColor: "primary.main",
                }}
              >
                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic" }}>
                  If you would like to request account deletion or have any other account-related requests, please use{" "}
                  <Box component="span" sx={{ fontWeight: 600, color: "text.primary" }}>
                    Report a problem
                  </Box>
                  {" "}in the header. We&apos;ll respond as soon as we can.
                </Typography>
              </Box>
            </Stack>
          </Stack>
        </Card>

        {profileData.role === "student" && (
          <Card
            sx={{
              p: { xs: 2, sm: 3 },
              transition: "all 0.3s ease",
              "&:hover": { boxShadow: theme.shadows[8] },
              bgcolor:
                theme.palette.mode === "dark"
                  ? "background.paper"
                  : "background.default",
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <HistoryOutlinedIcon color="primary" />
              <Typography variant="h6" color="text.primary">
                Challenge history
              </Typography>
            </Stack>
            <Divider sx={{ mb: 2 }} />
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Past challenges you participated in, including the coordinator for each one.
            </Typography>

            {participationHistory.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No past challenge participation yet.
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {participationHistory.map((item, index) => (
                  <Box
                    key={`${item.project_id}-${item.application_type}-${item.team_name || "solo"}-${index}`}
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      border: `1px solid ${theme.palette.divider}`,
                      bgcolor: theme.palette.mode === "dark" ? "rgba(255,255,255,0.03)" : "grey.50",
                    }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      spacing={1.5}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "text.primary" }}>
                          {item.project_name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                          Coordinator: {item.coordinator_name || "Unavailable"}
                        </Typography>
                        {item.call_name && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            Call: {item.call_name}
                          </Typography>
                        )}
                        {item.challenge_category && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            Category: {item.challenge_category}
                          </Typography>
                        )}
                        {item.team_name && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            Team: {item.team_name}
                          </Typography>
                        )}
                      </Box>

                      <Stack alignItems={{ xs: "flex-start", sm: "flex-end" }} spacing={1}>
                        <Chip
                          size="small"
                          color={item.application_type === "team" ? "secondary" : "primary"}
                          variant="outlined"
                          label={item.application_type === "team" ? "Team" : "Individual"}
                        />
                        <Typography variant="caption" color="text.secondary">
                          Completed: {formatHistoryDate(item.completed_at)}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )}
          </Card>
        )}

        {!profileData.sso && (
          <Card
            sx={{
              p: { xs: 2, sm: 3 },
              transition: 'all 0.3s ease',
              '&:hover': { boxShadow: theme.shadows[8] },
              bgcolor:
                theme.palette.mode === 'dark'
                  ? 'background.paper'
                  : 'background.default',
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <LockOutlinedIcon color="primary" />
              <Typography variant="h6" color="text.primary">
                Change password
              </Typography>
            </Stack>
            <Divider sx={{ mb: 3 }} />
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              We&apos;ll send a verification code to your email, then you can set a new password.
            </Typography>
            <Button
              variant="contained"
              color="primary"
              onClick={() => setChangePasswordDialogOpen(true)}
            >
              Change password
            </Button>
          </Card>
        )}

        <Card
          sx={{
            p: { xs: 2, sm: 3 },
            transition: "all 0.3s ease",
            "&:hover": { boxShadow: theme.shadows[8] },
            bgcolor:
              theme.palette.mode === "dark"
                ? "background.paper"
                : "background.default",
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1} mb={2}>
            <ConfirmationNumberOutlinedIcon color="primary" />
            <Typography variant="h6" color="text.primary">
              My tickets
            </Typography>
          </Stack>
          <Divider sx={{ mb: 2 }} />
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Problem reports you submitted and their status.
          </Typography>
          {myTicketsLoading ? (
            <Box display="flex" justifyContent="center" py={2}>
              <CircularProgress size={28} />
            </Box>
          ) : myTickets.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No tickets yet. Use &quot;Report a problem&quot; in the header to submit one.
            </Typography>
          ) : (
            <List disablePadding>
              {myTickets.map((t) => (
                <ListItem
                  key={t.id}
                  disablePadding
                  button
                  onClick={() => setSelectedTicket(t)}
                  sx={{
                    py: 1,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                    "&:last-of-type": { borderBottom: "none" },
                  }}
                >
                  <ListItemText
                    primary={t.subject}
                    secondary={
                      <Typography variant="caption" color="text.secondary">
                        {new Date(t.created_at).toLocaleString()}
                      </Typography>
                    }
                  />
                  <Chip
                    size="small"
                    label={t.status === "resolved" ? "Resolved" : "Unresolved"}
                    color={t.status === "resolved" ? "success" : "warning"}
                  />
                </ListItem>
              ))}
            </List>
          )}
        </Card>

        {/* Ticket detail dialog */}
        <Dialog
          open={!!selectedTicket}
          onClose={() => setSelectedTicket(null)}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: { borderRadius: 2 } }}
        >
          {selectedTicket && (
            <>
              <DialogTitle>{selectedTicket.subject}</DialogTitle>
              <DialogContent dividers>
                <Stack spacing={2}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">What you wrote</Typography>
                    <Typography variant="body1" sx={{ whiteSpace: "pre-wrap" }}>{selectedTicket.description}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">Submitted</Typography>
                    <Typography variant="body2">{new Date(selectedTicket.created_at).toLocaleString()}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">Status</Typography>
                    <Chip
                      size="small"
                      label={selectedTicket.status === "resolved" ? "Resolved" : "Unresolved"}
                      color={selectedTicket.status === "resolved" ? "success" : "warning"}
                    />
                  </Box>
                  {selectedTicket.status === "resolved" && selectedTicket.resolution_message && (
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary">Resolution</Typography>
                      <Typography variant="body1" sx={{ whiteSpace: "pre-wrap" }}>{selectedTicket.resolution_message}</Typography>
                      {selectedTicket.resolved_at && (
                        <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5 }}>
                          Resolved on {new Date(selectedTicket.resolved_at).toLocaleString()}
                        </Typography>
                      )}
                    </Box>
                  )}
                  {selectedTicket.attachments && selectedTicket.attachments.length > 0 && (
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary" sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 1 }}>
                        <AttachFileIcon fontSize="small" /> Attachments
                      </Typography>
                      <Stack direction="row" flexWrap="wrap" gap={1}>
                        {selectedTicket.attachments.map((att) => (
                          <Button
                            key={att.id}
                            size="small"
                            variant="outlined"
                            startIcon={<AttachFileIcon />}
                            onClick={async () => {
                              try {
                                const res = await authFetch(att.url);
                                if (!res.ok) return;
                                const blob = await res.blob();
                                const u = URL.createObjectURL(blob);
                                window.open(u, "_blank");
                                setTimeout(() => URL.revokeObjectURL(u), 60000);
                              } catch (e) {
                                console.error(e);
                              }
                            }}
                          >
                            {att.original_name || `File ${att.id}`}
                          </Button>
                        ))}
                      </Stack>
                    </Box>
                  )}
                </Stack>
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setSelectedTicket(null)}>Close</Button>
              </DialogActions>
            </>
          )}
        </Dialog>

        <Dialog
          open={changePasswordDialogOpen}
          onClose={closeChangePasswordDialog}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: { borderRadius: 2 } }}
        >
          <DialogTitle>
            {changePasswordStep === 1 && "Change password"}
            {changePasswordStep === 2 && "Enter verification code"}
            {changePasswordStep === 3 && "Password changed"}
          </DialogTitle>
          <DialogContent>
            {changePasswordStep === 1 && (
              <>
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                  We&apos;ll send a 6-digit verification code to <strong>{profileData.email}</strong>. Enter it in the next step along with your new password.
                </Typography>
                {changePasswordError && (
                  <Alert severity="error" sx={{ mb: 2 }} onClose={() => setChangePasswordError("")}>
                    {changePasswordError}
                  </Alert>
                )}
                <DialogActions sx={{ px: 0, pb: 0 }}>
                  <Button onClick={closeChangePasswordDialog}>Cancel</Button>
                  <Button variant="contained" onClick={handleChangePasswordRequest} disabled={changePasswordLoading}>
                    {changePasswordLoading ? <CircularProgress size={24} /> : "Send code to my email"}
                  </Button>
                </DialogActions>
              </>
            )}
            {changePasswordStep === 2 && (
              <>
                <Alert severity="info" sx={{ mb: 2 }}>
                  A verification code has been sent to your email. Enter it below and choose a new password.
                </Alert>
                {changePasswordError && (
                  <Alert severity="error" sx={{ mb: 2 }} onClose={() => setChangePasswordError("")}>
                    {changePasswordError}
                  </Alert>
                )}
                <TextField
                  fullWidth
                  label="Verification code"
                  value={changePasswordCode}
                  onChange={(e) => setChangePasswordCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  inputProps={{ maxLength: 6, inputMode: "numeric" }}
                  sx={{ mb: 2 }}
                />
                <TextField
                  fullWidth
                  size="small"
                  label="New password"
                  type={showNewPassword ? "text" : "password"}
                  value={changePasswordNew}
                  onChange={(e) => setChangePasswordNew(e.target.value)}
                  placeholder="At least 8 characters"
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton aria-label="toggle new password" onClick={() => setShowNewPassword((s) => !s)} edge="end">
                          {showNewPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{ mb: 2 }}
                />
                <TextField
                  fullWidth
                  size="small"
                  label="Confirm new password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={changePasswordConfirm}
                  onChange={(e) => setChangePasswordConfirm(e.target.value)}
                  placeholder="Repeat new password"
                  error={changePasswordConfirm.length > 0 && changePasswordNew !== changePasswordConfirm}
                  helperText={changePasswordConfirm.length > 0 && changePasswordNew !== changePasswordConfirm ? "Passwords do not match" : ""}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton aria-label="toggle confirm password" onClick={() => setShowConfirmPassword((s) => !s)} edge="end">
                          {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{ mb: 2 }}
                />
                <DialogActions sx={{ px: 0, pb: 0 }}>
                  <Button onClick={() => setChangePasswordStep(1)} disabled={changePasswordLoading}>
                    Back
                  </Button>
                  <Button
                    variant="contained"
                    onClick={handleChangePasswordConfirm}
                    disabled={
                      changePasswordLoading ||
                      !changePasswordCode ||
                      changePasswordNew.length < 8 ||
                      changePasswordNew !== changePasswordConfirm
                    }
                    sx={{
                      "&.Mui-disabled": {
                        color: "grey.500",
                        backgroundColor: "action.disabledBackground",
                      },
                    }}
                  >
                    {changePasswordLoading ? <CircularProgress size={24} /> : "Change password"}
                  </Button>
                </DialogActions>
              </>
            )}
            {changePasswordStep === 3 && (
              <>
                <Alert severity="success" sx={{ mb: 2 }}>
                  Your password has been changed successfully.
                </Alert>
                <DialogActions sx={{ px: 0, pb: 0 }}>
                  <Button variant="contained" onClick={closeChangePasswordDialog}>
                    Close
                  </Button>
                </DialogActions>
              </>
            )}
          </DialogContent>
        </Dialog>
      </Stack>

      <Snackbar
        open={saveStatus.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={saveStatus.severity}
          sx={{ width: '100%' }}
        >
          {saveStatus.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
