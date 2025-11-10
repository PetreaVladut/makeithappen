import React, { useState } from "react";
import { Dialog, DialogContent, Box, useTheme, useMediaQuery } from "@mui/material";
import TopBarButtons from "./TopBarButtons";
import InfoTab from "./InfoTab";
import AboutTab from "./StepForm/AboutTab";
import MembersTab from "./MembersTab";

const PreviewDialog = ({ open, onClose, data }) => {
    const [activeTab, setActiveTab] = useState("information");
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth={false}
            PaperProps={{
                sx: {
                    width: { xs: '95vw', sm: '1000px' },
                    height: { xs: '95vh', sm: '650px' },
                    borderRadius: 3,
                    background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.97) 0%, rgba(15, 23, 42, 0.97) 100%)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
                }
            }}
        >
            <TopBarButtons activeTab={activeTab} setActiveTab={setActiveTab} onClose={onClose} />
            <DialogContent
                sx={{
                    p: 0,
                    overflow: 'hidden',
                    height: '100%',
                    width: '100%',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                <Box sx={{ p: 4, overflowY: 'auto', flex: 1 }}>
                    {activeTab === "information" && (
                        <InfoTab
                            data={data}
                            authorName={data.author}
                            industries={[{ code: data.domain, name: data.domainName }]}
                        />
                    )}
                    {activeTab === "about" && <AboutTab description={data.description} />}
                    {activeTab === "members" && <MembersTab teamSize={data.teamSize} />}
                </Box>
            </DialogContent>
        </Dialog>
    );
};

export default PreviewDialog;
