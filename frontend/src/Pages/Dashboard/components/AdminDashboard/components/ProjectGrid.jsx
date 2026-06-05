import { Box } from "@mui/material";
import { ProjectCard } from "../index.js";

export default function ProjectGrid({
    projects,
    updateProjectStatus,
    toggleProjectSelection,
    selectedIds,
    handleOpenDetails,
    onRequestDelete,
    onEditProject,
    getIndustryLabel,
    pinnedProjects = [],
    togglePinProject = () => {},
    showOnlyPinned = false,
    isReadOnlyAdmin = false,
    canSelectProject = () => true,
    canModerateProject = () => true,
}) {
    const sortedProjects = [...projects].sort((a, b) => {
        const aPinned = pinnedProjects.includes(a.id);
        const bPinned = pinnedProjects.includes(b.id);
        return (bPinned ? 1 : 0) - (aPinned ? 1 : 0);
    });

    const filtered = sortedProjects.filter(
        (project) => !showOnlyPinned || pinnedProjects.includes(project.id)
    );

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
                maxWidth: 1200,
                mx: "auto",
            }}
        >
            {filtered.map((project, index) => (
                <ProjectCard
                    key={project.id}
                    project={project}
                    index={index}
                    updateProjectStatus={updateProjectStatus}
                    toggleProjectSelection={toggleProjectSelection}
                    selectedIds={selectedIds}
                    handleOpenDetails={handleOpenDetails}
                    onRequestDelete={isReadOnlyAdmin ? undefined : onRequestDelete}
                    onEditProject={isReadOnlyAdmin ? undefined : onEditProject}
                    getIndustryLabel={getIndustryLabel}
                    pinnedProjects={pinnedProjects}
                    togglePinProject={togglePinProject}
                    showOnlyPinned={showOnlyPinned}
                    isReadOnlyAdmin={isReadOnlyAdmin}
                    canSelect={canSelectProject(project)}
                    canModerate={canModerateProject(project)}
                />
            ))}
        </Box>
    );
}
