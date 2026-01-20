import React from "react";
import { Box, Typography, Divider, Button, Stack, useMediaQuery, useTheme } from "@mui/material";
import DescriptionIcon from "@mui/icons-material/Description";
import { renderFormattedHTML } from "../utils/htmlRender.jsx";

const AboutTab = ({ description, previewDocuments = [] }) => {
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

    return (
        <Box
            sx={{
                maxWidth: { xs: "92%", sm: 700 },
                width: "100%",
                mx: "auto",
                mt: { xs: 0, sm: 1.5 },
                ...glassStyle,
            }}
        >
            <Box sx={{ mt: { xs: 1, sm: 4 } }}>
                <Typography
                    variant="h5"
                    fontWeight="bold"
                    mb={3}
                    fontSize={isMobile ? "1.1rem" : "1.5rem"}
                    textAlign="center"
                >
                    About this project
                </Typography>

                <Box
                    sx={{
                        px: 4,
                        py: 3,
                        borderRadius: 2,
                        fontSize: "1rem",
                        color: "#fff",
                        lineHeight: 1.8,
                        mb: 4,
                        mx: "auto",
                        maxWidth: 650,
                        boxShadow: 1,
                        ...glassStyle,
                        textAlign: 'left'
                    }}
                >
                    {description ? renderFormattedHTML(description) : "No description provided."}
                </Box>

                <Divider sx={{ width: "60%", mx: "auto", my: 3 }} />

                {previewDocuments?.length > 0 ? (
                    <Stack
                        direction="row"
                        justifyContent="center"
                        spacing={2}
                        mt={2}
                        flexWrap="wrap"
                    >
                        {previewDocuments.map((doc, idx) => (
                            <Button
                                key={idx}
                                variant="contained"
                                endIcon={<DescriptionIcon />}
                                onClick={() => window.open(doc.previewUrl, "_blank")}
                                sx={{
                                    fontSize: isMobile ? "0.75rem" : "0.9rem",
                                    py: isMobile ? 1 : 1.5,
                                    px: isMobile ? 2 : 3,
                                }}
                            >
                                Document {idx + 1}
                            </Button>
                        ))}
                    </Stack>
                ) : (
                    <Typography
                        textAlign="center"
                        fontWeight={600}
                        mt={2}
                        fontSize={isMobile ? "0.8rem" : "1rem"}
                    >
                        No documents uploaded for this project.
                    </Typography>
                )}
            </Box>
        </Box>
    );
};

export default AboutTab;
