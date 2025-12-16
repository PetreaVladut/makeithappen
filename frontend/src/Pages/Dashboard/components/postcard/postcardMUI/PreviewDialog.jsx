import React, { useState } from "react";
import TopBarButtons from "./TopBarButtons";
import PreviewAboutTab from "./StepForm/PreviewAboutTab";
import MembersTab from "./MembersTab";
import { Dialog, DialogContent } from "@mui/material";
import Box from "@mui/material/Box";

const PreviewDialog = ({ open, onClose, data }) => {
    if (!data) return null;

    const [activeTab, setActiveTab] = useState("about");

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
            <TopBarButtons activeTab={activeTab} setActiveTab={setActiveTab} onClose={onClose} />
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