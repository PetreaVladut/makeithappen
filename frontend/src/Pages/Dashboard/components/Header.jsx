import React, { useState, useEffect } from "react";
import {
  Stack,
  IconButton,
  Menu,
  MenuItem,
  Badge,
  Typography,
  CircularProgress,
  Box,
  Button,
  Chip,
  Fade,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import BugReportOutlinedIcon from "@mui/icons-material/BugReportOutlined";
import NavbarBreadcrumbs from "./NavbarBreadcrumbs.jsx";

import Search from "./Search.jsx";
import { useNotifications } from "./NotificationContext.jsx";
import { authFetch } from "../../Auth/Utilities/authFetch";
import GoogleTranslateWidget from "../../../components/GoogleTranslateWidget.jsx";

// Styled notification button with search bar background
const StyledNotificationButton = styled(IconButton)({
  width: 42,
  height: 42,
  borderRadius: '50%',
  backgroundColor: '#1e2a3a',
  border: '1px solid rgba(255,255,255,0.2)',
  color: 'rgba(255,255,255,0.8)',
  transition: 'all 0.3s ease',
  '&:hover': {
    backgroundColor: '#2a3a4a',
    borderColor: 'rgba(255,255,255,0.4)',
  },
});

export default function Header({ title, calendarMilestones = [], reportDialogOpen: reportDialogOpenProp, onCloseReportDialog, onOpenReportDialog, showUtilityControls = true }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const { notifications, loading, markAsRead, markAllAsRead } = useNotifications();
  const [localNotifications, setLocalNotifications] = useState([]);

  // Report a problem dialog (controlled from Dashboard when on mobile so AppNavbar can open it)
  const [reportDialogOpenLocal, setReportDialogOpenLocal] = useState(false);
  const reportDialogOpen = reportDialogOpenProp !== undefined ? reportDialogOpenProp : reportDialogOpenLocal;
  const [reportSubject, setReportSubject] = useState("");
  const [reportDescription, setReportDescription] = useState("");
  const [reportFiles, setReportFiles] = useState([]);
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportMessage, setReportMessage] = useState({ text: "", severity: "info" });
  const MAX_REPORT_FILES = 3;
  const ALLOWED_REPORT_EXTENSIONS = [".jpg", ".jpeg", ".png", ".pdf"];
  const handleOpenReportDialog = onOpenReportDialog ?? (() => setReportDialogOpenLocal(true));
  const handleCloseReportDialog = () => {
    if (onCloseReportDialog) onCloseReportDialog();
    else setReportDialogOpenLocal(false);
    setReportSubject("");
    setReportDescription("");
    setReportFiles([]);
    setReportMessage({ text: "", severity: "info" });
  };
  const checkFileType = (name) => {
    const ext = name.slice(name.lastIndexOf(".")).toLowerCase();
    return ALLOWED_REPORT_EXTENSIONS.includes(ext);
  };
  const handleReportFilesChange = (e) => {
    const chosen = Array.from(e.target.files || []);
    const valid = chosen.filter((f) => checkFileType(f.name));
    const invalid = chosen.filter((f) => !checkFileType(f.name));
    if (invalid.length) {
      setReportMessage({ text: "Only .jpg, .jpeg, .png and .pdf are allowed. Other files were ignored.", severity: "warning" });
    }
    setReportFiles((prev) => {
      const next = [...prev, ...valid].slice(0, MAX_REPORT_FILES);
      if (next.length > MAX_REPORT_FILES) setReportMessage({ text: `Maximum ${MAX_REPORT_FILES} files. Only the first ${MAX_REPORT_FILES} were kept.`, severity: "warning" });
      return next.slice(0, MAX_REPORT_FILES);
    });
  };
  const removeReportFile = (index) => {
    setReportFiles((prev) => prev.filter((_, i) => i !== index));
  };
  const handleSubmitReport = async () => {
    const subject = (reportSubject || "").trim();
    const description = (reportDescription || "").trim();
    if (!subject) {
      setReportMessage({ text: "Please enter a subject.", severity: "error" });
      return;
    }
    if (!description) {
      setReportMessage({ text: "Please describe the problem.", severity: "error" });
      return;
    }
    setReportSubmitting(true);
    setReportMessage({ text: "", severity: "info" });
    try {
      let body;
      if (reportFiles.length > 0) {
        const formData = new FormData();
        formData.append("subject", subject);
        formData.append("description", description);
        reportFiles.forEach((f) => formData.append("files", f));
        body = formData;
      } else {
        body = JSON.stringify({ subject, description });
      }
      const res = await authFetch("/auth/reports/", {
        method: "POST",
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setReportMessage({ text: "Report submitted successfully. We will look into it.", severity: "success" });
        setTimeout(handleCloseReportDialog, 1500);
      } else {
        setReportMessage({ text: data.error || "Failed to submit report.", severity: "error" });
      }
    } catch (err) {
      setReportMessage({ text: "Failed to submit report.", severity: "error" });
    } finally {
      setReportSubmitting(false);
    }
  };

  useEffect(() => {
    setLocalNotifications(notifications);
  }, [notifications]);

  const handleOpenMenu = (event) => setAnchorEl(event.currentTarget);
  const handleCloseMenu = () => setAnchorEl(null);

  const handleFadeOutAndMarkAsRead = (id) => {
    setLocalNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, fadingOut: true } : n))
    );
    setTimeout(async () => {
      await markAsRead(id);
    }, 300);
  };

  const handleFadeOutAll = () => {
    setLocalNotifications((prev) => prev.map((n) => ({ ...n, fadingOut: true })));
    setTimeout(async () => {
      await markAllAsRead();
    }, 300);
  };

  const unreadCount = notifications.length;

  return (
    <>
    <Stack
      direction="row"
      sx={{
        display: { xs: "none", md: "flex" },
        width: "100%",
        alignItems: "center",
        justifyContent: "space-between",
        maxWidth: { sm: "100%", md: "1700px" },
        pt: 1.5,
      }}
      spacing={2}
    >
      {/* Left section - Breadcrumbs (narrower so search sits more left) */}
      <Box sx={{ flex: '0 1 auto', minWidth: 0, maxWidth: '28%', display: 'flex', justifyContent: 'flex-start' }}>
        <NavbarBreadcrumbs title={title} />
      </Box>

      {/* Center section - Search Bar (shifted left to leave room for controls) */}
      <Box sx={{
        flex: '1 1 auto',
        minWidth: 0,
        maxWidth: 380,
        display: 'flex',
        justifyContent: 'flex-start',
      }}>
        <Search />
      </Box>

      {/* Right section - Controls (always visible and clickable) */}
      <Box sx={{ flex: '0 0 auto', display: 'flex', justifyContent: 'flex-end', position: 'relative', zIndex: 10 }}>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
          <GoogleTranslateWidget variant="inline" />

          <Box
            component="button"
            onClick={handleOpenReportDialog}
            style={{
              minWidth: 'fit-content',
              height: '42px',
              borderRadius: '50px',
              backgroundColor: '#1e2a3a',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#fff',
              paddingLeft: '20px',
              paddingRight: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              fontSize: '0.8125rem',
              fontWeight: 500,
              fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
              textTransform: 'none',
              transition: 'all 0.3s ease',
            }}
            sx={{
              '&:hover': {
                backgroundColor: '#2a3a4a !important',
                borderColor: 'rgba(255,255,255,0.4)',
              },
            }}
          >
            <BugReportOutlinedIcon fontSize="small" sx={{ color: 'rgba(255,255,255,0.7)' }} />
            Report a problem
          </Box>

          {showUtilityControls && (
            <>
              <Box
                onClick={handleOpenMenu}
                component="button"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  backgroundColor: '#1e2a3a',
                  border: '1px solid rgba(255,255,255,0.2)',
                  color: 'rgba(255,255,255,0.8)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
                sx={{
                  '&:hover': {
                    backgroundColor: '#2a3a4a !important',
                    borderColor: 'rgba(255,255,255,0.4)',
                  },
                }}
              >
                <Badge badgeContent={unreadCount} color="error">
                  <NotificationsRoundedIcon />
                </Badge>
              </Box>

              <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleCloseMenu}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                PaperProps={{
                  sx: {
                    width: 340,
                    p: 1.5,
                    maxHeight: 420,
                    bgcolor: "#1e2a3a !important",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: 3,
                    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                    marginTop: 1,
                  },
                }}
              >
                <Box
                  sx={{
                    px: 2,
                    py: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderBottom: "1px solid rgba(255,255,255,0.1)",
                  }}
                >
                  <Typography variant="h6" fontWeight="bold" sx={{ color: '#fff' }}>
                    Notifications
                  </Typography>

                  {notifications.length > 0 && (
                    <Button
                      onClick={handleFadeOutAll}
                      size="small"
                      sx={{
                        textTransform: "none",
                        fontSize: 13,
                        color: '#2196f3',
                        '&:hover': {
                          backgroundColor: 'rgba(33, 150, 243, 0.1)',
                        }
                      }}
                    >
                      Mark all as read
                    </Button>
                  )}
                </Box>

                {loading ? (
                  <Box display="flex" justifyContent="center" py={2}>
                    <CircularProgress size={25} sx={{ color: '#2196f3' }} />
                  </Box>
                ) : localNotifications.length === 0 ? (
                  <Typography align="center" sx={{ py: 2, color: 'rgba(255,255,255,0.5)' }}>
                    No notifications
                  </Typography>
                ) : (
                  localNotifications.map((n) => (
                    <Fade
                      in={!n.fadingOut}
                      timeout={300}
                      key={n.id}
                      unmountOnExit
                    >
                      <MenuItem
                        onClick={() => handleFadeOutAndMarkAsRead(n.id)}
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-start",
                          gap: 0.5,
                          p: 1.2,
                          mb: 0.8,
                          borderRadius: 2,
                          whiteSpace: "normal",
                          wordBreak: "break-word",
                          bgcolor: 'rgba(33, 150, 243, 0.15)',
                          border: '1px solid rgba(255,255,255,0.08)',
                          "&:hover": {
                            bgcolor: 'rgba(33, 150, 243, 0.25)',
                            transform: "scale(1.01)",
                          },
                          transition: "all 0.3s ease",
                        }}
                      >
                        <Typography
                          variant="body2"
                          sx={{ color: "#fff", fontWeight: 500 }}
                        >
                          {n.message}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ alignSelf: "flex-end", color: 'rgba(255,255,255,0.5)' }}
                        >
                          {new Date(n.created_at).toLocaleString()}
                        </Typography>
                      </MenuItem>
                    </Fade>
                  ))
                )}
              </Menu>
            </>
          )}
        </Stack>
      </Box>
    </Stack>

    <Dialog
            open={reportDialogOpen}
            onClose={handleCloseReportDialog}
            maxWidth="sm"
            fullWidth
            PaperProps={{
              sx: {
                borderRadius: 3,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                minHeight: 420,
                maxHeight: '90vh',
                background: 'linear-gradient(160deg, rgba(28, 40, 58, 0.98) 0%, rgba(22, 32, 48, 0.98) 100%)',
                backdropFilter: 'blur(20px)',
                boxShadow: '0 24px 64px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.08)',
              },
            }}
            slotProps={{
              backdrop: {
                sx: { backdropFilter: 'blur(6px)', bgcolor: 'rgba(0,0,0,0.4)' },
              },
            }}
          >
            <DialogTitle
              sx={{
                flexShrink: 0,
                color: '#fff',
                fontWeight: 600,
                fontSize: '1.25rem',
                pt: 2.5,
                pb: 1.5,
                px: 3,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                borderBottom: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <BugReportOutlinedIcon sx={{ color: 'rgba(33, 150, 243, 0.9)', fontSize: 28 }} />
              Report a problem
            </DialogTitle>
            <DialogContent sx={{ px: 3, pt: 2.5, pb: 1, flex: '1 1 auto', minHeight: 0, overflow: 'auto' }}>
              <TextField
                autoFocus
                margin="dense"
                label="Subject"
                fullWidth
                variant="outlined"
                value={reportSubject}
                onChange={(e) => setReportSubject(e.target.value)}
                sx={{
                  mt: 0.5,
                  '& .MuiOutlinedInput-root': {
                    color: '#fff',
                    borderRadius: 2,
                    bgcolor: 'rgba(255,255,255,0.04)',
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' },
                    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                    '&.Mui-focused fieldset': { borderColor: '#2196f3', borderWidth: 1.5 },
                  },
                  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                  '& .MuiInputLabel-root.Mui-focused': { color: '#2196f3' },
                }}
              />
              <TextField
                margin="dense"
                label="Description"
                fullWidth
                multiline
                variant="outlined"
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                InputLabelProps={{ shrink: true }}
                inputProps={{ style: { resize: 'none' } }}
                sx={{
                  mt: 2.5,
                  '& .MuiOutlinedInput-root': {
                    color: '#fff',
                    borderRadius: 2,
                    bgcolor: 'rgba(255,255,255,0.04)',
                    alignItems: 'flex-start',
                    minHeight: 200,
                    maxHeight: 200,
                    overflow: 'hidden',
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' },
                    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                    '&.Mui-focused fieldset': { borderColor: '#2196f3', borderWidth: 1.5 },
                    '& textarea': {
                      height: '180px !important',
                      minHeight: '180px !important',
                      maxHeight: '180px !important',
                      overflowY: 'auto !important',
                      resize: 'none',
                    },
                  },
                  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.6)' },
                  '& .MuiInputLabel-root.Mui-focused': { color: '#2196f3' },
                }}
              />
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', display: 'block', mt: 1.5, mb: 0.5 }}>
                Attachments (optional, max {MAX_REPORT_FILES}): .jpg, .jpeg, .png, .pdf
              </Typography>
              <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1} sx={{ mb: 1 }}>
                <Button
                  variant="outlined"
                  size="small"
                  component="label"
                  sx={{
                    color: 'rgba(255,255,255,0.8)',
                    borderColor: 'rgba(255,255,255,0.3)',
                    '&:hover': { borderColor: 'rgba(255,255,255,0.5)', bgcolor: 'rgba(255,255,255,0.06)' },
                  }}
                >
                  Choose files
                  <input
                    type="file"
                    hidden
                    accept=".jpg,.jpeg,.png,.pdf"
                    multiple
                    onChange={handleReportFilesChange}
                    disabled={reportFiles.length >= MAX_REPORT_FILES}
                  />
                </Button>
                {reportFiles.map((f, i) => (
                  <Chip
                    key={i}
                    label={f.name}
                    size="small"
                    onDelete={() => removeReportFile(i)}
                    sx={{
                      color: 'rgba(255,255,255,0.9)',
                      bgcolor: 'rgba(255,255,255,0.1)',
                      '& .MuiChip-deleteIcon': { color: 'rgba(255,255,255,0.7)' },
                    }}
                  />
                ))}
              </Stack>
              {reportMessage.text && (
                <Typography
                  sx={{
                    mt: 1.5,
                    px: 1.5,
                    py: 1,
                    borderRadius: 2,
                    bgcolor: reportMessage.severity === 'error' ? 'rgba(244, 67, 54, 0.12)' : 'rgba(76, 175, 80, 0.12)',
                    color: reportMessage.severity === 'error' ? '#f44336' : '#66bb6a',
                    fontSize: '0.875rem',
                  }}
                >
                  {reportMessage.text}
                </Typography>
              )}
            </DialogContent>
            <DialogActions sx={{ flexShrink: 0, px: 3, py: 2, gap: 1.5, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <Button
                onClick={handleCloseReportDialog}
                sx={{
                  color: 'rgba(255,255,255,0.7)',
                  textTransform: 'none',
                  borderRadius: 2,
                  px: 2,
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.06)', color: '#fff' },
                }}
              >
                Cancel
              </Button>
              {reportSubmitting ? (
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, px: 2.5, py: 0.75, borderRadius: 2, bgcolor: 'rgba(33,150,243,0.3)', border: '1px solid rgba(33,150,243,0.5)' }}>
                  <CircularProgress size={16} style={{ color: '#90caf9' }} />
                  <span style={{ color: '#90caf9', fontSize: '0.875rem', fontWeight: 500 }}>Sending…</span>
                </Box>
              ) : (
                <Button
                  variant="contained"
                  onClick={handleSubmitReport}
                  sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    px: 2.5,
                    boxShadow: '0 4px 14px rgba(33, 150, 243, 0.35)',
                    '&:hover': { boxShadow: '0 6px 20px rgba(33, 150, 243, 0.4)' },
                  }}
                >
                  Submit
                </Button>
              )}
            </DialogActions>
          </Dialog>
    </>
  );
}
