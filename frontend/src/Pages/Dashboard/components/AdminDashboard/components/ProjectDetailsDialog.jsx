import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import ProjectDetailsContent from '../ProjectDetailsContent';
import { AnimatePresence, motion } from 'framer-motion';

export default function ProjectDetailsDialog({ selectedProject, handleCloseDetails, handleOpenDetails, isReadOnlyAdmin = false }) {
    return (
        <AnimatePresence mode="wait">
            {selectedProject && (
                <motion.div
                    key={selectedProject.id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -30 }}
                    transition={{ duration: 0.3 }}
                >
                    <Dialog
                        open={!!selectedProject}
                        onClose={handleCloseDetails}
                        maxWidth="sm"
                        fullWidth
                    >
                        <DialogTitle>Project Details</DialogTitle>
                        <DialogContent dividers>
                            <ProjectDetailsContent project={selectedProject} onRelatedClick={handleOpenDetails} readOnly={isReadOnlyAdmin} />
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={handleCloseDetails}>Close</Button>
                        </DialogActions>
                    </Dialog>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
