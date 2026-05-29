import React, { useState } from "react";
import {
    Dialog,
    DialogContent,
    IconButton,
    useMediaQuery,
    useTheme
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import ProjectWizard from "./StepForm/ProjectWizard";
import PreviewDialog from "./PreviewDialog";

const PostCardMUI = ({ onSubmit, initialData }) => {
    const [isOpen, setIsOpen] = useState(true);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [formData, setFormData] = useState({});
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

    const handleClose = () => setIsOpen(false);
    const handlePreview = (data) => {
        setFormData(data);
        setIsPreviewOpen(true);
    };

    return (
        <>
            <Dialog
                open={isOpen}
                onClose={handleClose}
                fullScreen={isMobile} // pe mobil, modalul e full screen
                fullWidth
                maxWidth={false}
                PaperProps={{
                    sx: {
                        width: isMobile ? "100vw" : "1000px",
                        height: isMobile ? "100vh" : "650px",
                        borderRadius: isMobile ? 0 : 3,
                        background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.97) 0%, rgba(15, 23, 42, 0.97) 100%)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
                    }
                }}
            >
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
                    <IconButton
                        onClick={handleClose}
                        sx={{
                            position: 'absolute',
                            top: { xs: 38, sm: 8 },
                            right: 24,
                            bgcolor: "#b91c1c",
                            color: "white",
                            padding: "4px",
                            minWidth: "28px",
                            width: "32px", height: "32px",
                            zIndex: 1000,
                            "&:hover": { bgcolor: "#991b1b" },
                        }}
                    >
                        <CloseIcon sx={{ fontSize: 18 }} />
                    </IconButton>


                    <ProjectWizard
                        initialData={initialData}
                        onSubmit={(result) => {
                            if (result === null) {
                                setIsOpen(false);
                            }
                        }}
                        onPreview={handlePreview}
                    />
                </DialogContent>
            </Dialog>

            <PreviewDialog
                open={isPreviewOpen}
                data={formData}
                onClose={() => setIsPreviewOpen(false)}
                hideParticipantsTab={true}
            />
        </>
    );
};

export default PostCardMUI;
