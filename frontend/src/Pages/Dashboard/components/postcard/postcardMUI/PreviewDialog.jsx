import React, { useState } from "react";
import TopBarButtons from "./TopBarButtons";
import InfoTab from "./InfoTab";
import AboutTab from "./StepForm/AboutTab";
import MembersTab from "./MembersTab";
import { Dialog, DialogContent } from "@mui/material";
import Box from "@mui/material/Box";

const PreviewDialog = ({ open, onClose, data }) => {
    if (!data) return null;

    const [activeTab, setActiveTab] = useState("information");

    const glassStyle = {
        background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
        borderRadius: '16px',
        color: '#fff',
        padding: 2,
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
            <TopBarButtons activeTab={activeTab} setActiveTab={setActiveTab} onClose={onClose} />
            <DialogContent
                sx={{
                p: 4,
                height: { xs: "90vh", sm: "522px" },
                maxWidth: { xs: "95vw", sm: "900px" },
                width: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-around",
                position: "relative",
                textAlign: "center",
                overflowX: "hidden",
            }}>
                {activeTab === "information" && (
                    <InfoTab
                        data={data}
                        authorName={data.author}
                        industries={[{ code: data.domain, name: data.domainName }]}
                    />
                )}
                {activeTab === "about" && (
                    <AboutTab
                        description={data.description}
                        previewDocuments={(data.documents || []).map((d) => ({
                            name: d.name,
                            previewUrl: d.previewUrl,
                        }))}
                    />
                )}
                {activeTab === "members" && <MembersTab teamSize={data.teamSize} />}
            </DialogContent>
        </Dialog>
    );
};


export default PreviewDialog;