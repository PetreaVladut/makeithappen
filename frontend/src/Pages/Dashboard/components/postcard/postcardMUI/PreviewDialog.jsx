import React, { useState } from "react";
import TopBarButtons from "./TopBarButtons";
import PreviewAboutTab from "./StepForm/PreviewAboutTab";
import MembersTab from "./MembersTab";
import { Dialog, DialogContent } from "@mui/material";
import Box from "@mui/material/Box";

const PreviewDialog = ({ open, onClose, data, hideParticipantsTab }) => {
    if (!data) return null;

    const [activeTab, setActiveTab] = useState("about");
    const hideParticipants = hideParticipantsTab ?? !data.id;

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="md"
            PaperProps={{
                sx: {
                    background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.97) 0%, rgba(15, 23, 42, 0.97) 100%)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
                }
            }}
        >
            <TopBarButtons activeTab={activeTab} setActiveTab={setActiveTab} onClose={onClose} hideParticipantsTab={hideParticipants} />
            <DialogContent
                sx={{
                    p: 4,
                    height: { xs: "90vh", sm: "600px" },
                    maxWidth: { xs: "95vw", sm: "900px" },
                    width: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    position: "relative",
                    textAlign: "center",
                    overflowX: "hidden",
                    overflowY: "auto",
                    background: 'transparent',
                }}>
                {activeTab === "about" && (
                    <PreviewAboutTab
                        data={data}
                        previewDocuments={(data.documents || []).map((d) => ({
                            name: d.name,
                            previewUrl: d.previewUrl,
                        }))}
                    />
                )}
                {activeTab === "members" && (
                    <MembersTab teamSize={data.teamSize} isPreview={true} />
                )}
            </DialogContent>
        </Dialog>
    );
};


export default PreviewDialog;