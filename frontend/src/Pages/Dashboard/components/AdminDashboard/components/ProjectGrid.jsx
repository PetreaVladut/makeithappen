import { Grid } from "@mui/material";
import { ProjectCard } from "../index.js";

export default function ProjectGrid({
                                        projects,
                                        updateProjectStatus,
                                        toggleProjectSelection,
                                        selectedIds,
                                        handleOpenDetails,
                                        onRequestDelete,
                                        getIndustryLabel,
                                        pinnedProjects = [],
                                        togglePinProject = () => {},
                                        showOnlyPinned = false,
                                    }) {
    const sortedProjects = [...projects].sort((a, b) => {
        const aPinned = pinnedProjects.includes(a.id);
        const bPinned = pinnedProjects.includes(b.id);
        return (bPinned ? 1 : 0) - (aPinned ? 1 : 0);
    });

    return (
        <Grid container spacing={3}>
            {sortedProjects
                .filter((project) => !showOnlyPinned || pinnedProjects.includes(project.id))
                .map((project, index) => (
                    <Grid item xs={12} sm={6} md={4} key={project.id}>
                        <ProjectCard
                            project={project}
                            index={index}
                            updateProjectStatus={updateProjectStatus}
                            toggleProjectSelection={toggleProjectSelection}
                            selectedIds={selectedIds}
                            handleOpenDetails={handleOpenDetails}
                            onRequestDelete={onRequestDelete}
                            getIndustryLabel={getIndustryLabel}
                            pinnedProjects={pinnedProjects}
                            togglePinProject={togglePinProject}
                            showOnlyPinned={showOnlyPinned}
                        />
                    </Grid>
                ))}
        </Grid>
    );
}
