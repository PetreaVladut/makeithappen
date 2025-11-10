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
  IconButton,
  Button,
  Snackbar,
  Alert,
} from "@mui/material";

import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import CancelIcon from "@mui/icons-material/Cancel";
import axios from "axios";
import { BASE_URL } from "../../Auth/Utilities/contants.js";

export default function ProfilePage() {
  const theme = useTheme();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [isEditing, setIsEditing] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState({ open: false, message: "", severity: "success" });
  const [editedData, setEditedData] = React.useState({
    faculty: "",
    university: "",
  });
  const [profileData, setProfileData] = React.useState({
    first_name: "",
    last_name: "",
    email: "",
    username: "",
    faculty: "",
    university: "",
  });
  const [cvFile, setCvFile] = React.useState(null);
  const [cvUrl, setCvUrl] = React.useState(null);   


  const canEdit = !profileData.username?.endsWith("_euvt");

  const handleEdit = () => {
    setEditedData({
      faculty: profileData.faculty || "",
      university: profileData.university || "",
    });
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedData({
      faculty: profileData.faculty || "",
      university: profileData.university || "",
    });
  };

  const handleSave = async () => {
    try {
      const response = await axios.patch(
        "/api/auth/me/",
        {
          faculty: editedData.faculty,
          university: editedData.university,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
            "Content-Type": "application/json",
          },
        }
      );
      setProfileData(prev => ({
        ...prev,
        faculty: editedData.faculty,
        university: editedData.university,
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
      const res = await axios.post("/api/auth/upload-cv/", formData, {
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

  React.useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const response = await axios.get("/api/auth/me/", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          },
        });
        setProfileData(response.data);
        setEditedData({
          faculty: response.data.faculty || "",
          university: response.data.university || "",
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
                            direction={{ xs: 'column', sm: 'row' }}
                            justifyContent="space-between"
                            alignItems={{ xs: 'flex-start', sm: 'center' }}
                            mb={2}
                        >
                            <Typography variant="h6" color="text.primary">
                                Personal Info
                            </Typography>
                            {canEdit && (
                                <IconButton
                                    onClick={isEditing ? handleSave : handleEdit}
                                    color={isEditing ? 'success' : 'primary'}>
                                    {isEditing ? <SaveIcon /> : <EditIcon />}
                                </IconButton>
                            )}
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

                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                    <TextField
                                        label="Faculty"
                                        fullWidth
                                        size="small"
                                        value={isEditing ? editedData.faculty : profileData.faculty}
                                        onChange={e =>
                                            setEditedData(prev => ({ ...prev, faculty: e.target.value }))
                                        }
                                        disabled={!isEditing}
                                    />
                                    <TextField
                                        label="University"
                                        fullWidth
                                        size="small"
                                        value={
                                            isEditing ? editedData.university : profileData.university
                                        }
                                        onChange={e =>
                                            setEditedData(prev => ({ ...prev, university: e.target.value }))
                                        }
                                        disabled={!isEditing}
                                    />
                                </Stack>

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
                                                    : '#f9f9f9',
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
                            </Stack>
                        </Stack>
                    </Card>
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
