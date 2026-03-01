import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  TextField,
  Select,
  MenuItem,
  Typography,
  IconButton,
  Paper,
  Divider,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  ThumbUpAlt,
  Favorite,
  Laptop,
  BusinessCenter,
  Settings,
  Palette as PaletteIcon,
  Biotech,
  LocalHospital,
  School as SchoolIcon,
  Gavel,
  Folder,
  Celebration,
  RocketLaunch,
  Description,
  Chat,
  Edit,
  Cancel,
  CalendarToday
} from "@mui/icons-material";
import CloseIcon from "@mui/icons-material/Close";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

import StepSidebarMUI from "./postcardMUI/StepSideBarMUI.jsx";
import TopBarButtons from "./postcardMUI/TopBarButtons.jsx";
import { API_BASE } from "../../../Auth/Utilities/contants.js";

const modules = {
  toolbar: [
    [{ header: [1, 2, false] }],
    ["bold", "italic", "underline", "strike", "blockquote"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["link"],
    ["clean"],
  ],
};

const formats = [
  "header",
  "bold",
  "italic",
  "underline",
  "strike",
  "blockquote",
  "list",
  "bullet",
  "link",
];

const getCategoryIcon = (category) => {
  const iconStyle = { fontSize: 24 };
  switch (category) {
    case "IT": return <Laptop sx={{ ...iconStyle, color: '#2196f3' }} />;
    case "Business": return <BusinessCenter sx={{ ...iconStyle, color: '#4caf50' }} />;
    case "Engineering": return <Settings sx={{ ...iconStyle, color: '#ff9800' }} />;
    case "Art": return <PaletteIcon sx={{ ...iconStyle, color: '#9c27b0' }} />;
    case "Science": return <Biotech sx={{ ...iconStyle, color: '#00bcd4' }} />;
    case "Medicine": return <LocalHospital sx={{ ...iconStyle, color: '#f44336' }} />;
    case "Education": return <SchoolIcon sx={{ ...iconStyle, color: '#3f51b5' }} />;
    case "Law": return <Gavel sx={{ ...iconStyle, color: '#795548' }} />;
    default: return <Folder sx={{ ...iconStyle, color: '#757575' }} />;
  }
};

const renderFormattedHTML = (htmlContent) => {
  return <div dangerouslySetInnerHTML={{ __html: htmlContent }} />;
};


const PostCardMUI = ({ onSubmit }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [isOpen, setIsOpen] = useState(true);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [activeTab, setActiveTab] = useState("information");

  const [projectName, setProjectName] = useState("");
  const [domain, setDomain] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [teamSize, setTeamSize] = useState("");
  const [individualApplicants, setIndividualApplicants] = useState(0);
  const [teamApplicants, setTeamApplicants] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [industries, setIndustries] = useState([]);
  const [authorName, setAuthorName] = useState("");
  const [errors, setErrors] = useState({});
  const [backendErrors, setBackendErrors] = useState(null);
  const [postSuccess, setPostSuccess] = useState(false);

  const steps = ["Share Idea", "Add Description", "Final Step"];

  const onClose = () => {
    setIsOpen(false);
    setPostSuccess(false);
  };

  const handleFinish = async () => {
    const industry = industries.find((i) => i.code === domain);
    const industryId = industry?.id;
    if (!validateForm()) return;

    const postPayload = {
      industrie: industryId,
      nume: projectName,
      descriere: description,
      data_inceput: startDate,
      data_final: endDate,
      nr_max_de_utilizatori: parseInt(teamSize),
    };

    try {
      const res = await axios.post(`${API_BASE}/posts/create/`, postPayload, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          "Content-Type": "application/json",
        },
      });
      console.log("Post created:", res.data);
      if (typeof onSubmit === "function") {
        onSubmit(res.data);
      }
      setPostSuccess(true);
    } catch (err) {
      console.error("Failed to create post", err);
      if (err.response && err.response.data) {
        setBackendErrors(err.response.data);
      }
    }
  };

  const handleApply = (formLink, type) => {
    window.open(formLink, "_blank");
    if (type === "individual") {
      setIndividualApplicants((prev) => prev + 1);
    } else if (type === "team") {
      setTeamApplicants((prev) => prev + 1);
    }
  };

  useEffect(() => {
    const fetchIndustries = async () => {
      try {
        const res = await fetch(`${API_BASE}/posts/industries/`);
        const data = await res.json();
        setIndustries(data);
      } catch (err) {
        console.error("Failed to fetch industries", err);
      }
    };

    fetchIndustries();
  }, []);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/me/`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          },
        });
        const data = await res.json();
        const name = `${data.first_name} ${data.last_name} (${data.username})`;
        setAuthorName(name);
      } catch (err) {
        console.error("Failed to fetch user data", err);
      }
    };
    fetchUser();
  }, []);



  return (
    <>
      <Dialog open={isOpen} onClose={onClose} maxWidth="md" fullWidth PaperProps={{
        sx: {
          background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.97) 0%, rgba(15, 23, 42, 0.97) 100%)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
        }
      }}>
        <DialogContent
          sx={{
            display: "flex",
            p: 0,
            height: { xs: "90vh", sm: "600px" },
            width: "100%",
            maxWidth: { xs: "95vw", sm: "900px" },
            overflow: "hidden",
            borderRadius: 2,
          }}
        >
          {!isMobile && <StepSidebarMUI currentStep={currentStep} />}

          <Box
            sx={{
              flexGrow: 1,
              height: "100%",
              width: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-around",
              px: { xs: 2, sm: 6 },
              position: "relative",
            }}
          >
            <IconButton
              onClick={onClose}
              sx={{
                position: "absolute",
                top: 8,
                right: 8,
                bgcolor: "#b91c1c",
                color: "white",
                "&:hover": { bgcolor: "#991b1b" },
              }}
            >
              <CloseIcon />
            </IconButton>

            {postSuccess ? (
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "space-around",
                  height: "100%",
                  textAlign: "center",
                  gap: 2,
                }}
              >
                <Typography variant="h4" color="success.main" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                  <Celebration sx={{ color: '#ffc107' }} />
                  The post has been created successfully!
                </Typography>
                <Button
                  variant="contained"
                  onClick={() => {
                    setPostSuccess(false);
                    onClose();
                  }}
                >
                  Close
                </Button>
              </Box>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, x: 100 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  transition={{ duration: 0.3 }}
                  style={{ width: "100%", maxWidth: 500 }}
                >
                  {currentStep === 0 && (
                    <>
                      <Typography variant="h5" textAlign="center" mb={4} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                        Share Your Project Idea
                        <RocketLaunch sx={{ color: '#ff5722' }} />
                      </Typography>
                      <TextField
                        label="Project Name"
                        fullWidth
                        margin="normal"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value.slice(0, 45))}
                        error={!!errors.projectName}
                        helperText={errors.projectName || ""}
                      />

                      <Select
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                        displayEmpty
                        fullWidth
                        margin="normal"
                        error={!!errors.domain}
                        sx={{ textAlign: "center" }}
                        inputProps={{ style: { textAlign: "center" } }}
                        renderValue={(selected) => {
                          if (!selected) return <em style={{ opacity: 0.6 }}>Select a domain</em>;
                          const selectedIndustry = industries.find((i) => i.code === selected);
                          return selectedIndustry?.label
                            ? `${getCategoryIcon(selected)} ${selectedIndustry.label}`
                            : selected;
                        }}
                      >
                        <MenuItem value="" disabled>
                          <em>Select a domain</em>
                        </MenuItem>
                        {industries.map((ind) => (
                          <MenuItem key={ind.id} value={ind.code}>
                            {getCategoryIcon(ind.code)} {ind.label}
                          </MenuItem>
                        ))}
                      </Select>
                      {errors.domain && (
                        <Typography variant="caption" color="error" sx={{ pl: 1 }}>
                          {errors.domain}
                        </Typography>
                      )}

                      <Box
                        display="flex"
                        flexDirection={{ xs: "column", sm: "row" }}
                        gap={2}
                        mt={3}
                      >
                        <TextField
                          type="date"
                          label="Start Date"
                          InputLabelProps={{ shrink: true }}
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          fullWidth
                          error={!!errors.startDate}
                          helperText={errors.startDate || ""}
                          inputProps={{ style: { textAlign: "center" } }}
                        />

                        <TextField
                          type="date"
                          label="End Date"
                          InputLabelProps={{ shrink: true }}
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          fullWidth
                          error={!!errors.endDate}
                          helperText={errors.endDate || ""}
                          inputProps={{ style: { textAlign: "center" } }}
                        />
                      </Box>
                    </>
                  )}

                  {currentStep === 1 && (
                    <>
                      <Typography variant="h5" textAlign="center" mb={4}>
                        Add Project Description
                        <Edit sx={{ ml: 1, color: '#2196f3' }} />
                      </Typography>
                      <Box
                        sx={{
                          width: '100%',
                          '.ql-container': {
                            height: '300px',
                            background: 'linear-gradient(180deg, rgba(5, 7, 11, 0.95) 0%, rgba(20, 29, 47, 0.95) 100%)',
                            color: 'white',
                            borderRadius: '0 0 12px 12px',
                            fontSize: '1rem',
                            border: '1px solid rgba(189, 202, 212, 0.2)',
                            borderTop: 'none',
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              border: '1px solid rgba(54, 97, 133, 0.3)',
                              borderTop: 'none',
                            }
                          },
                          '.ql-toolbar': {
                            background: 'linear-gradient(180deg, rgba(20, 28, 48, 0.98) 0%, rgba(12, 16, 23, 0.98) 100%)',
                            borderRadius: '12px 12px 0 0',
                            border: '1px solid rgba(66, 153, 225, 0.2)',
                            borderBottom: 'none',
                            padding: '12px',
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '8px',
                            justifyContent: 'space-around',
                          },
                          '.ql-editor': {
                            minHeight: '300px',
                            fontSize: '1rem',
                            lineHeight: '1.8',
                            color: 'white',
                            padding: '20px',
                            '&::-webkit-scrollbar': {
                              width: '8px',
                              background: 'transparent',
                            },
                            '&::-webkit-scrollbar-thumb': {
                              background: 'linear-gradient(180deg, rgba(66, 153, 225, 0.3) 0%, rgba(59, 130, 246, 0.5) 100%)',
                              borderRadius: '4px',
                              '&:hover': {
                                background: 'linear-gradient(180deg, rgba(66, 153, 225, 0.5) 0%, rgba(59, 130, 246, 0.7) 100%)',
                              }
                            }
                          },
                          '.ql-stroke': {
                            stroke: '#024A76',
                          },
                          '.ql-fill': {
                            fill: '#024A76',
                          },
                          '.ql-picker': {
                            color: '#024A76',
                          },
                          '.ql-picker-options': {
                            background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.98) 0%, rgba(20, 29, 47, 0.98) 100%)',
                            border: '1px solid rgba(66, 153, 225, 0.2)',
                            borderRadius: '8px',
                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
                            padding: '8px 0',
                          },
                          '.ql-picker-item': {
                            color: '#024A76',
                            padding: '8px 20px',
                            transition: 'all 0.2s ease',
                            '&:hover': {
                              color: '#33A749',
                              backgroundColor: 'rgba(2, 74, 118, 0.1)',
                            },
                          },
                          '.ql-picker-label': {
                            padding: '4px 12px',
                            border: '1px solid rgba(66, 153, 225, 0.2)',
                            borderRadius: '6px',
                            transition: 'all 0.2s ease',
                            '&:hover': {
                              borderColor: 'rgba(66, 153, 225, 0.4)',
                            }
                          },
                          '.ql-active': {
                            color: '#33A749 !important',
                            '.ql-stroke': {
                              stroke: '#33A749',
                            },
                            '.ql-fill': {
                              fill: '#33A749',
                            }
                          },
                          '.ql-formats': {
                            margin: '0 4px',
                            '& button': {
                              width: '32px',
                              height: '32px',
                              padding: '6px',
                              border: '1px solid rgba(66, 153, 225, 0.2)',
                              borderRadius: '6px',
                              transition: 'all 0.2s ease',
                              '&:hover': {
                                backgroundColor: 'rgba(144, 202, 249, 0.1)',
                                borderColor: 'rgba(66, 153, 225, 0.4)',
                                '.ql-stroke': {
                                  stroke: '#33A749',
                                },
                                '.ql-fill': {
                                  fill: '#33A749',
                                }
                              },
                            },
                          },
                          '.ql-tooltip': {
                            background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.98) 0%, rgba(20, 29, 47, 0.98) 100%)',
                            border: '1px solid rgba(51, 167, 73, 0.3)',
                            borderRadius: '8px',
                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
                            padding: '12px 16px',
                            color: '#024A76',
                            '& input': {
                              backgroundColor: 'rgba(2, 74, 118, 0.1)',
                              border: '1px solid rgba(51, 167, 73, 0.3)',
                              borderRadius: '6px',
                              color: 'white',
                              padding: '6px 12px',
                              marginRight: '8px',
                              transition: 'all 0.2s ease',
                              '&:focus': {
                                outline: 'none',
                                borderColor: '#33A749',
                                backgroundColor: 'rgba(2, 74, 118, 0.15)',
                              },
                            },
                            '& a': {
                              color: '#33A749',
                              textDecoration: 'none',
                              marginRight: '8px',
                              padding: '4px 8px',
                              borderRadius: '4px',
                              transition: 'all 0.2s ease',
                              '&:hover': {
                                backgroundColor: 'rgba(51, 167, 73, 0.1)',
                              },
                            },
                            '&.ql-editing': {
                              left: '50% !important',
                              transform: 'translateX(-50%)',
                            }
                          },
                        }}
                      >
                        <ReactQuill
                          theme="snow"
                          value={description}
                          onChange={setDescription}
                          modules={modules}
                          formats={formats}
                          placeholder=""
                        />
                      </Box>
                      {errors.description && (
                        <Typography color="error" sx={{ mt: 1, textAlign: 'center' }}>
                          {errors.description}
                        </Typography>
                      )}
                    </>
                  )}

                  {currentStep === 2 && (
                    <>
                      <Typography variant="h5" textAlign="center" mb={4} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                        Final Step
                        <Celebration sx={{ color: '#ffc107' }} />
                      </Typography>
                      <TextField
                        label="Team Members Needed"
                        type="number"
                        fullWidth
                        value={teamSize}
                        onChange={(e) => {
                          const value = parseInt(e.target.value);
                          if (!isNaN(value) && value >= 1) {
                            setTeamSize(value.toString());
                          } else if (e.target.value === "") {
                            setTeamSize("");
                          }
                        }}
                        error={!!errors.teamSize}
                        helperText={errors.teamSize || ""}
                        inputProps={{
                          min: 1,
                          style: { textAlign: "center" },
                        }}
                      />

                      <Box textAlign="center" mt={3}>
                        <Button
                          variant="contained"
                          color="success"
                          onClick={() => setIsPreviewOpen(true)}
                        >
                          Preview Project
                        </Button>
                      </Box>
                    </>
                  )}

                  <Box display="flex" flexDirection="column" alignItems="center" mt={5}>
                    <Box display="flex" justifyContent="space-around" gap={2}>
                      {currentStep > 0 && (
                        <Button
                          variant="contained"
                          color="primary"
                          onClick={() => setCurrentStep((prev) => prev - 1)}
                        >
                          Back
                        </Button>
                      )}
                      <Button
                        variant="contained"
                        color="success"
                        onClick={() => {
                          if (currentStep === steps.length - 1) {
                            handleFinish();
                          } else {
                            const validationPassed = (() => {
                              const tempErrors = {};

                              if (currentStep === 0) {
                                if (!projectName) tempErrors.projectName = "Project name is required.";
                                if (!domain) tempErrors.domain = "Domain is required.";
                                if (!startDate) tempErrors.startDate = "Start date is required.";
                                if (!endDate) tempErrors.endDate = "End date is required.";
                                if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
                                  tempErrors.endDate = "End date must be after start date.";
                                }
                              }

                              if (currentStep === 1) {
                                if (!description) tempErrors.description = "Description is required.";
                              }

                              if (currentStep === 2) {
                                if (!teamSize || parseInt(teamSize) < 1) {
                                  tempErrors.teamSize = "Team size must be at least 1.";
                                }
                              }

                              setErrors(tempErrors);
                              return Object.keys(tempErrors).length === 0;
                            })();

                            if (validationPassed) {
                              setCurrentStep((prev) => prev + 1);
                            }
                          }
                        }}
                      >
                        {currentStep === steps.length - 1 ? "Finish" : "Next"}
                      </Button>
                    </Box>

                    {/* Backend validation errors */}
                    {backendErrors && (
                      <Box mt={2} sx={{ maxWidth: 400, textAlign: "center" }}>
                        {Object.entries(backendErrors).map(([key, messages]) => (
                          <Typography key={key} variant="body2" color="error">
                            {messages.join(", ")}
                          </Typography>
                        ))}
                      </Box>
                    )}
                  </Box>
                </motion.div>
              </AnimatePresence>
            )}
          </Box>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogContent
          sx={{
            p: 0,
            height: { xs: "90vh", sm: "600px" },
            maxWidth: { xs: "95vw", sm: "900px" },
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-around",
            position: "relative",
            textAlign: "center",
            overflowX: "hidden",
          }}
        >
          <TopBarButtons
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onClose={() => setIsPreviewOpen(false)}
          />

          <Box
            sx={{
              width: "100%",
              height: "100%",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-around",
              p: { xs: 2, sm: 4 },
              textAlign: "center",
            }}
          >
            {activeTab === "information" && (
              <Box sx={{ maxWidth: 600, width: "100%" }}>
                <Typography variant="h4" mb={1}>
                  {projectName} {getCategoryIcon(domain)}
                </Typography>
                <Typography color="textSecondary" mb={3}>
                  Posted by: {authorName || "Loading..."}
                </Typography>

                <Divider sx={{ my: 2 }} />

                <Box
                  display="flex"
                  flexWrap="wrap"
                  gap={2}
                  justifyContent="space-around"
                  mb={3}
                >
                  <Paper sx={{ p: 2 }}>
                    Category: {industries.find((i) => i.code === domain)?.label || "N/A"}
                  </Paper>
                  <Paper sx={{ p: 2 }}>
                    Accepted participants: {individualApplicants}
                  </Paper>
                  <Paper sx={{ p: 2 }}>Team Applicants: {teamApplicants}</Paper>
                  <Paper sx={{ p: 2 }}>Needed participants: {teamSize}</Paper>
                </Box>

                <Divider sx={{ my: 2 }} />

                <Typography variant="h6" mb={2}>
                  <CalendarToday sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 18, color: '#2196f3' }} />
                  Timeline
                </Typography>
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="space-around"
                  gap={2}
                  mb={3}
                >
                  <Typography>{startDate || "Start"}</Typography>
                  <Box
                    sx={{ flexGrow: 1, height: 2, bgcolor: "gray", mx: 2 }}
                  />
                  <Typography>{endDate || "End"}</Typography>
                </Box>

                <Box display="flex" justifyContent="space-around" gap={4} mt={2}>
                  <IconButton onClick={() => setIsLiked(!isLiked)}>
                    <ThumbUpAlt color={isLiked ? "primary" : "disabled"} />
                  </IconButton>
                  <IconButton>
                    <Chat sx={{ fontSize: 24, color: '#9c27b0' }} />
                  </IconButton>
                  <IconButton onClick={() => setIsFavorite(!isFavorite)}>
                    <Favorite color={isFavorite ? "error" : "disabled"} />
                  </IconButton>
                </Box>
              </Box>
            )}

            {activeTab === "about" && (
              <Box
                sx={{
                  maxWidth: 700,
                  width: "100%",
                  mx: "auto",
                  textAlign: "center",
                  mt: 4,
                }}
              >
                <Typography variant="h5" fontWeight="bold" mb={3}>
                  About this project
                </Typography>

                <Box
                  sx={{
                    bgcolor: 'rgba(15, 23, 42, 0.6)',
                    px: 4,
                    py: 3,
                    borderRadius: 2,
                    fontSize: "1rem",
                    color: "white",
                    lineHeight: 1.8,
                    mb: 4,
                    mx: "auto",
                    maxWidth: 650,
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                    border: '1px solid rgba(66, 153, 225, 0.2)',
                  }}
                >
                  {description ? renderFormattedHTML(description) : "No description provided."}
                </Box>

                <Divider sx={{ width: "60%", mx: "auto", my: 3 }} />

                <Button
                  variant="contained"
                  color="primary"
                  endIcon={<Description />}
                  onClick={() =>
                    window.open("https://docs.google.com", "_blank")
                  }
                >
                  View Documents
                </Button>
              </Box>
            )}

            {activeTab === "members" && (
              <Box sx={{ maxWidth: 600, width: "100%", mt: -3 }}>
                <Typography variant="h4" mb={1} mt={-2}>
                  Apply for this project
                </Typography>

                {(() => {
                  const max = parseInt(teamSize || 0);
                  const totalApplicants = individualApplicants + teamApplicants;
                  const isTeamFull = totalApplicants >= max;

                  return (
                    <>
                      <Box
                        display="flex"
                        justifyContent="space-around"
                        gap={2}
                        mt={2}
                      >
                        <Button
                          variant="contained"
                          disabled={true}
                        >
                          APPLY INDIVIDUALLY
                        </Button>
                        <Button
                          variant="contained"
                          color="success"
                          disabled={true}
                        >
                          APPLY AS A TEAM
                        </Button>
                      </Box>

                      <Typography mt={3}>
                        Already accepted members: {totalApplicants} out of {max}
                      </Typography>

                      <Box
                        mt={2}
                        sx={{
                          backgroundColor: "#eee",
                          height: 10,
                          borderRadius: 5,
                        }}
                      >
                        <Box
                          sx={{
                            backgroundColor: isTeamFull
                              ? "error.main"
                              : "success.main",
                            width: `${(totalApplicants / max) * 100 || 0}%`,
                            height: "100%",
                            borderRadius: 5,
                            transition: "width 0.5s ease",
                          }}
                        />
                      </Box>

                      {isTeamFull && (
                        <Typography mt={2} color="error">
                          Team is full. Applications are closed.
                        </Typography>
                      )}
                    </>
                  );
                })()}

                {mode !== "create" && activeTab === "participants" && (
                  <Box sx={{ textAlign: 'center', width: '100%' }}>
                    <Typography variant="h4" fontWeight="bold" mb={3}>
                      All Participants
                    </Typography>

                    {participants.length > 0 ? (
                      <List sx={{ maxWidth: 600, margin: '0 auto', backgroundColor: '#2d2d2d', borderRadius: 2 }}>
                        {participants.map((p) => (
                          <ListItem key={p.id} disablePadding>
                            <ListItemButton
                              onClick={() => window.open(p.cvLink, "_blank")}
                              sx={{
                                borderBottom: '1px solid #444',
                                '&:hover': {
                                  backgroundColor: '#424242',
                                }
                              }}
                            >
                              <ListItemText
                                primary={p.name}
                                primaryTypographyProps={{ color: 'white', fontSize: '1rem' }}
                              />
                            </ListItemButton>
                          </ListItem>
                        ))}
                      </List>
                    ) : (
                      <Typography color="gray">No participants have applied yet.</Typography>
                    )}
                  </Box>
                )}


              </Box>
            )}
          </Box>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PostCardMUI;
