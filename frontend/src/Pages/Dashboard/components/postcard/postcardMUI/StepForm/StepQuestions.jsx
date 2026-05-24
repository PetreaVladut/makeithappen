import React from "react";
import {
    Box,
    Typography,
    TextField,
    Button,
    IconButton,
    Stack,
    useTheme,
    Divider,
} from "@mui/material";
import DeleteIcon from '@mui/icons-material/Delete';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import PersonIcon from '@mui/icons-material/Person';
import GroupsIcon from '@mui/icons-material/Groups';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';

const StepQuestions = ({ data, setData, categorySettings }) => {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";
    const hasSelectedParentCall = Boolean(data.uvt_category);
    const applicationMode = categorySettings?.application_mode || 'both';
    const showIndividual = !hasSelectedParentCall || applicationMode === 'both' || applicationMode === 'individual_only';
    const showTeam = !hasSelectedParentCall || applicationMode === 'both' || applicationMode === 'team_only';

    const individualQuestions = data.application_questions || [];
    const teamQuestions = data.team_application_questions || [];

    const handleAddIndividualQuestion = () => {
        setData({
            ...data,
            application_questions: [...individualQuestions, { text: "" }]
        });
    };

    const handleAddTeamQuestion = () => {
        setData({
            ...data,
            team_application_questions: [...teamQuestions, { text: "" }]
        });
    };

    const handleRemoveIndividualQuestion = (index) => {
        const newQuestions = [...individualQuestions];
        newQuestions.splice(index, 1);
        setData({ ...data, application_questions: newQuestions });
    };

    const handleRemoveTeamQuestion = (index) => {
        const newQuestions = [...teamQuestions];
        newQuestions.splice(index, 1);
        setData({ ...data, team_application_questions: newQuestions });
    };

    const handleIndividualQuestionChange = (index, value) => {
        const newQuestions = [...individualQuestions];
        newQuestions[index].text = value;
        setData({ ...data, application_questions: newQuestions });
    };

    const handleTeamQuestionChange = (index, value) => {
        const newQuestions = [...teamQuestions];
        newQuestions[index].text = value;
        setData({ ...data, team_application_questions: newQuestions });
    };

    const inputStyles = {
        "& .MuiOutlinedInput-root": {
            backgroundColor: "#1e2a3a",
            borderRadius: 2,
            "& fieldset": {
                borderColor: "rgba(255,255,255,0.2)",
            },
            "&:hover fieldset": {
                borderColor: "rgba(255,255,255,0.4)",
            },
            "&.Mui-focused fieldset": {
                borderColor: "#3daa4a",
            },
        },
        "& .MuiInputBase-input": {
            color: "white",
        },
    };

    const buttonStyle = {
        mt: 2,
        py: 1.2,
        borderColor: isDark ? "rgba(255, 255, 255, 0.3)" : "rgba(0, 0, 0, 0.3)",
        color: "#fff",
        "&:hover": {
            borderColor: "#fff",
            bgcolor: "rgba(255, 255, 255, 0.05)"
        }
    };

    return (
        <Box sx={{ maxWidth: 700, mx: "auto", mt: 4, mb: 3 }}>
            <Box textAlign="center" mb={3}>
                <Typography
                    variant="h4"
                    fontWeight={700}
                    mb={1}
                    color="white"
                    sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}
                >
                    <HelpOutlineIcon sx={{ color: '#9c27b0' }} />
                    Application Questions
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    Add questions for applicants. You can set different questions for individual and team applicants.
                </Typography>
            </Box>

            <Box sx={{ width: "100%", maxWidth: 650, mx: "auto" }}>
                {/* Individual Applicants Section */}
                {showIndividual && (
                <Box sx={{ mb: 4 }}>
                    <Box display="flex" alignItems="center" gap={1} mb={2}>
                        <PersonIcon sx={{ color: "#4caf50" }} />
                        <Typography variant="h6" color="#4caf50" fontWeight={600}>
                            Individual Applicants
                        </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" mb={2}>
                        Questions shown when someone applies individually.
                    </Typography>

                    {individualQuestions.map((q, index) => (
                        <Box key={index} display="flex" alignItems="center" mb={2}>
                            <TextField
                                fullWidth
                                placeholder={`Question ${index + 1}`}
                                value={q.text}
                                onChange={(e) => handleIndividualQuestionChange(index, e.target.value)}
                                variant="outlined"
                                size="small"
                                sx={inputStyles}
                            />
                            <IconButton
                                color="error"
                                onClick={() => handleRemoveIndividualQuestion(index)}
                                sx={{ ml: 1 }}
                            >
                                <DeleteIcon />
                            </IconButton>
                        </Box>
                    ))}

                    <Button
                        variant="outlined"
                        startIcon={<AddCircleOutlineIcon />}
                        onClick={handleAddIndividualQuestion}
                        fullWidth
                        sx={{ ...buttonStyle, borderColor: "rgba(76, 175, 80, 0.5)", "&:hover": { borderColor: "#4caf50", bgcolor: "rgba(76, 175, 80, 0.1)" } }}
                    >
                        Add Individual Question
                    </Button>
                </Box>
                )}

                {showTeam && (
                    <>
                        {showIndividual && <Divider sx={{ my: 3, borderColor: "rgba(255,255,255,0.2)" }} />}

                        {/* Team Applicants Section */}
                        <Box>
                            <Box display="flex" alignItems="center" gap={1} mb={2}>
                                <GroupsIcon sx={{ color: "#2196f3" }} />
                                <Typography variant="h6" color="#2196f3" fontWeight={600}>
                                    Team Applicants
                                </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary" mb={2}>
                                Questions shown when a team applies to this project.
                            </Typography>

                            {teamQuestions.map((q, index) => (
                                <Box key={index} display="flex" alignItems="center" mb={2}>
                                    <TextField
                                        fullWidth
                                        placeholder={`Question ${index + 1}`}
                                        value={q.text}
                                        onChange={(e) => handleTeamQuestionChange(index, e.target.value)}
                                        variant="outlined"
                                        size="small"
                                        sx={inputStyles}
                                    />
                                    <IconButton
                                        color="error"
                                        onClick={() => handleRemoveTeamQuestion(index)}
                                        sx={{ ml: 1 }}
                                    >
                                        <DeleteIcon />
                                    </IconButton>
                                </Box>
                            ))}

                            <Button
                                variant="outlined"
                                startIcon={<AddCircleOutlineIcon />}
                                onClick={handleAddTeamQuestion}
                                fullWidth
                                sx={{ ...buttonStyle, borderColor: "rgba(33, 150, 243, 0.5)", "&:hover": { borderColor: "#2196f3", bgcolor: "rgba(33, 150, 243, 0.1)" } }}
                            >
                                Add Team Question
                            </Button>
                        </Box>
                    </>
                )}
            </Box>
        </Box>
    );
};

export default StepQuestions;
