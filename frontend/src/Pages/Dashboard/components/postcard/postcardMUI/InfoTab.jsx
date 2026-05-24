import React, { useState } from "react";
import {
    Box,
    Typography,
    Divider,
    Paper,
    IconButton,
    useMediaQuery,
    useTheme,
} from "@mui/material";
import { ThumbUpAlt, Favorite, Chat, CalendarToday } from "@mui/icons-material";
import { getCategoryIcon } from "./utils/categoryIcons.jsx";

const industryList = [
    { code: "aia", label: "Agriculture and Food Industry" },
    { code: "eecs", label: "Energy Efficiency and Sustainable Construction" },
    { code: "icc", label: "Cultural and Creative Industries" },
    { code: "imp", label: "Manufacturing and Processing Industry" },
    { code: "ta", label: "IT&C and Automotive" },
    { code: "tsc", label: "Tourism, Health and Quality of Life" },
];

const InfoTab = ({ data, authorName }) => {
    const { projectName, domain, teamSize, startDate, endDate, uvt_category, uvt_category_details } = data;
    const hasParentCall = Boolean(uvt_category_details || uvt_category);
    const [isLiked, setIsLiked] = useState(false);
    const [isFavorite, setIsFavorite] = useState(false);
    const [individualApplicants, setIndividualApplicants] = useState(0);
    const [teamApplicants, setTeamApplicants] = useState(0);

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    const glassStyle = {
        background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
        borderRadius: '16px',
        color: '#fff',
        padding: 2,
    };

    const domainLabel =
        industryList.find((item) => item.code === domain)?.label || domain;

    return (
        <Box
            sx={{
                maxWidth: { xs: "92%", sm: 700 },
                width: "100%",
                mx: "auto",
                mt: { xs: 2.5, sm: 0 },
                ...glassStyle,
            }}
        >
            <Typography
                    ...(!hasParentCall ? [`Team Applicants: ${teamApplicants}`] : []),
                mb={isMobile ? 0.5 : 1}
                fontWeight="bold"
                textAlign="center"
            >
                {projectName} {getCategoryIcon(domain)}
            </Typography>

            <Typography
                color="textSecondary"
                mb={isMobile ? 2 : 3}
                textAlign="center"
            >
                Posted by: {authorName || "Loading..."}
            </Typography>

            <Divider sx={{ my: isMobile ? 1.5 : 2 }} />

            <Box display="flex" flexWrap="wrap" gap={2} justifyContent="center" mb={3}>
                {[
                    `Category: ${domainLabel}`,
                    `Accepted participants: ${individualApplicants}`,
                    ...(!hasParentCall ? [`Team Applicants: ${teamApplicants}`] : []),
                    `Needed participants: ${teamSize}`,
                ].map((text, idx) => (
                    <Paper
                        key={idx}
                        sx={{ p: 2, ...glassStyle }}
                    >
                        {text}
                    </Paper>
                ))}
            </Box>

            <Divider sx={{ my: isMobile ? 1.5 : 2 }} />

            <Typography
                variant="h6"
                mb={isMobile ? 1.5 : 2}
                fontWeight="bold"
                display="flex"
                alignItems="center"
                justifyContent="center"
            >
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
                <Typography>
                    {startDate || "Start"}
                </Typography>
                <Box sx={{ flexGrow: 1, height: 2, bgcolor: "gray", mx: 2 }} />
                <Typography>
                    {endDate || "End"}
                </Typography>
            </Box>

            <Box display="flex" justifyContent="space-around" gap={4} mt={1}>
                <IconButton
                    onClick={() => setIsLiked((prev) => !prev)}
                    sx={{ p: isMobile ? 0.5 : 1 }}
                >
                    <ThumbUpAlt
                        color={isLiked ? "primary" : "disabled"}
                        sx={{ fontSize: isMobile ? 20 : 24 }}
                    />
                </IconButton>

                <IconButton sx={{ p: isMobile ? 0.5 : 1 }}>
                    <Chat sx={{ fontSize: isMobile ? 20 : 24, color: '#9c27b0' }} />
                </IconButton>

                <IconButton
                    onClick={() => setIsFavorite((prev) => !prev)}
                    sx={{ p: isMobile ? 0.5 : 1 }}
                >
                    <Favorite
                        color={isFavorite ? "error" : "disabled"}
                        sx={{ fontSize: isMobile ? 20 : 24 }}
                    />
                </IconButton>
            </Box>
        </Box>
    );
};

export default InfoTab;
