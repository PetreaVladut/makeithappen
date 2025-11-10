import React from "react";
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  Divider,
  Button,
  IconButton,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { keyframes } from "@mui/system";

const gradientAnimation = keyframes`
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
`;

const AdminProjectPopup = ({ project, open, onClose, onAccept, onReject }) => {
  if (!project) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogContent
        sx={{
          p: 4,
          textAlign: "center",
          borderRadius: 2,
          color: "white",
          background: "linear-gradient(45deg, #010f24, #000000, #0a002a)",
          backgroundSize: "400% 400%",
          animation: `${gradientAnimation} 7s ease infinite`,
          position: "relative",
        }}
      >
        <IconButton
          onClick={onClose}
          sx={{
            position: "absolute",
            top: 8,
            right: 8,
            bgcolor: "#ff9bbe",
            color: "white",
            "&:hover": { bgcolor: "#ff7ca0" },
          }}
        >
          <CloseIcon />
        </IconButton>

        <Typography variant="h4" fontWeight="bold" mb={2}>
          {project.title}
        </Typography>

        <Typography variant="subtitle1" sx={{ color: "lightgray" }} mb={2}>
          Domain: {project.domain}
        </Typography>

        <Divider sx={{ my: 3, bgcolor: "rgba(255,255,255,0.2)" }} />

        <Typography variant="h6" mb={2}>
          Project Timeline
        </Typography>
        <Typography mb={2}>
          {project.start} ➔ {project.end}
        </Typography>

        <Divider sx={{ my: 3, bgcolor: "rgba(255,255,255,0.2)" }} />

        <Typography variant="h6" mb={2}>
          Description
        </Typography>
        <Typography
          sx={{
            bgcolor: "rgba(255,255,255,0.1)",
            p: 2,
            borderRadius: 2,
            color: "white",
            minHeight: 100,
            fontSize: "1rem",
          }}
        >
          {project.description || "No description provided."}
        </Typography>

        <Divider sx={{ my: 3, bgcolor: "rgba(255,255,255,0.2)" }} />

        <Box display="flex" justifyContent="center" gap={2} mt={3}>
          <Button
            variant="contained"
            color="success"
            onClick={onAccept}
            sx={{ px: 4 }}
          >
            Accept Project
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={onReject}
            sx={{ px: 4 }}
          >
            Reject Project
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default AdminProjectPopup;
