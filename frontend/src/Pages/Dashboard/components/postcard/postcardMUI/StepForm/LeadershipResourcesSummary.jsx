import React from "react";
import {
    Box,
    Paper,
    Stack,
    Typography,
    useMediaQuery,
    useTheme,
} from "@mui/material";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import HandymanIcon from "@mui/icons-material/Handyman";
import SchoolIcon from "@mui/icons-material/School";
import { normalizeLeadershipResources } from "../utils/leadershipResources.js";

const sectionSx = {
    p: 2,
    borderRadius: 2,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.04)",
};

const itemSx = {
    p: 1.5,
    borderRadius: 2,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(10,15,30,0.35)",
};

const ResourceSection = ({ icon, title, subtitle, items, isMobile }) => {
    if (!items.length) return null;

    return (
        <Paper sx={sectionSx}>
            <Typography
                variant="h6"
                fontWeight={700}
                mb={0.75}
                fontSize={isMobile ? "0.98rem" : "1.08rem"}
                sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
            >
                {icon}
                {title}
            </Typography>
            <Typography variant="body2" color="rgba(255,255,255,0.72)" mb={1.5}>
                {subtitle}
            </Typography>
            <Stack spacing={1.25}>
                {items.map((item, index) => (
                    <Paper key={`${title}-${index}`} sx={itemSx}>
                        <Typography fontWeight={700} color="#fff" mb={0.5}>
                            {item.title || "Resource"}
                        </Typography>
                        <Typography variant="body2" color="rgba(255,255,255,0.78)">
                            {item.details || "No details provided."}
                        </Typography>
                    </Paper>
                ))}
            </Stack>
        </Paper>
    );
};

const LeadershipResourcesSummary = ({ leadershipAcknowledged, initiatorResources, universityResources }) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
    const providedResources = normalizeLeadershipResources(initiatorResources);
    const requestedResources = normalizeLeadershipResources(universityResources);

    if (!leadershipAcknowledged && providedResources.length === 0 && requestedResources.length === 0) {
        return null;
    }

    return (
        <Box sx={{ maxWidth: 650, mx: "auto", mb: 3 }}>
            <Typography
                variant="h5"
                fontWeight="bold"
                mb={2}
                fontSize={isMobile ? "1.05rem" : "1.35rem"}
                textAlign="center"
            >
                Leadership & resources
            </Typography>

            <Stack spacing={2}>
                {leadershipAcknowledged && (
                    <Paper sx={{ ...sectionSx, background: "rgba(61,170,74,0.14)", borderColor: "rgba(61,170,74,0.28)" }}>
                        <Typography
                            variant="subtitle1"
                            fontWeight={700}
                            sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
                        >
                            <AssignmentTurnedInIcon sx={{ color: "#7bd389" }} />
                            Leadership commitment acknowledged
                        </Typography>
                        <Typography variant="body2" color="rgba(255,255,255,0.8)" mt={0.75}>
                            The initiator confirmed they will coordinate the project delivery and lead execution.
                        </Typography>
                    </Paper>
                )}

                <ResourceSection
                    icon={<HandymanIcon sx={{ color: "#64b5f6" }} />}
                    title="Resources the initiator will employ"
                    subtitle="Operational assets, expertise, access, or budget already committed by the project side."
                    items={providedResources}
                    isMobile={isMobile}
                />

                <ResourceSection
                    icon={<SchoolIcon sx={{ color: "#ffcc80" }} />}
                    title="Resources requested from the university"
                    subtitle="Support expected from the academic side to help deliver the challenge effectively."
                    items={requestedResources}
                    isMobile={isMobile}
                />
            </Stack>
        </Box>
    );
};

export default LeadershipResourcesSummary;