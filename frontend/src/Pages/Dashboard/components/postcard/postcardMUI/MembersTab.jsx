import React, { useState } from "react";
import {
    Box,
    Typography,
    Button,
    useMediaQuery,
    useTheme,
} from "@mui/material";

const MembersTab = ({ teamSize }) => {
    const [individualApplicants, setIndividualApplicants] = useState(0);
    const [teamApplicants, setTeamApplicants] = useState(0);

    const max = parseInt(teamSize || 0);
    const total = individualApplicants + teamApplicants;
    const isFull = total >= max;

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    const handleApply = (link, type) => {
        window.open(link, "_blank");
        if (type === "individual") setIndividualApplicants(prev => prev + 1);
        else setTeamApplicants(prev => prev + 1);
    };

    const glassStyle = {
        background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
        borderRadius: '16px',
        color: '#fff',
        padding: 2,
    };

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
            <Box sx={{ mt: isMobile ? 1.5 : 2 }}>
                <Typography
                    variant="h4"
                    fontSize={isMobile ? "1.1rem" : "2rem"}
                    mb={isMobile ? 1.5 : 2}
                    fontWeight="bold"
                    textAlign="center"
                >
                    Apply for this project
                </Typography>

                <Box
                    display="flex"
                    flexDirection={{ xs: "column", sm: "row" }}
                    justifyContent="center"
                    alignItems="stretch"
                    gap={2}
                    mt={2}
                >
                    <Button
                        fullWidth
                        variant="contained"
                        color="success"
                        // disabled={true}
                        // onClick={() => handleApply("https://example.com/apply/individual", "individual")}
                        sx={{
                            whiteSpace: "normal",
                            textAlign: "center",
                            px: 2,
                            py: 1,
                            minWidth: 120,
                        }}
                    >
                        APPLY INDIVIDUALLY
                    </Button>
                    <Button
                        fullWidth
                        variant="contained"
                        color="info"
                        // disabled={isFull}
                        // onClick={() => handleApply("https://example.com/apply/team", "team")}
                        disabled={true}
                        sx={{
                            whiteSpace: "normal",
                            textAlign: "center",
                            px: 2,
                            py: 1,
                            minWidth: 120,
                            color: '#fff'
                        }}
                    >
                        APPLY AS A TEAM (soon!)
                    </Button>
                </Box>

                <Typography
                    mt={3}
                    fontSize={isMobile ? "0.8rem" : "1rem"}
                    textAlign="center"
                >
                    Already accepted members: {total} out of {max}
                </Typography>

                <Box mt={2} sx={{ backgroundColor: "rgba(255,255,255,0.15)", height: 10, borderRadius: 5 }}>
                    <Box
                        sx={{
                            backgroundColor: isFull ? "#e57373" : "#81c784",
                            width: `${(total / max) * 100}%`,
                            height: "100%",
                            borderRadius: 5,
                            transition: "width 0.5s ease",
                        }}
                    />
                </Box>

                {isFull && (
                    <Typography
                        mt={2}
                        color="error"
                        fontSize={isMobile ? "0.8rem" : "1rem"}
                        textAlign="center"
                    >
                        Team is full. Applications are closed.
                    </Typography>
                )}
            </Box>
        </Box>
    );
};

export default MembersTab;
