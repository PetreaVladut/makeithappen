import * as React from "react";
import { alpha } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import AddIcon from "@mui/icons-material/Add";
import { Dialog, DialogContent } from "@mui/material";
import { useLocation } from "react-router-dom";
import { useTheme, useMediaQuery } from "@mui/material";
import { motion } from "framer-motion";
import AppNavbar from "./components/AppNavbar.jsx";
import Header from "./components/Header.jsx";
import SideMenu from "./components/SideMenu.jsx";
import AppTheme from "../../Customization/shared-theme/AppTheme.jsx";
import Postari from "./components/Postari.jsx";
import TopBarButtons from "./components/postcard/postcardMUI/TopBarButtons.jsx";
import PostCardMUI from "./components/postcard/postcardMUI/PostCardMUI.jsx";
import PendingProjectsPopup from "./components/PendingProjectsPopup.jsx";
import MyProfile from "./components/MyProfile.jsx";
import { SearchProvider, useSearch } from "./components/Search.jsx";
import { NotificationProvider } from "./components/NotificationContext.jsx";
import CreateTeam from "./components/Team/CreateTeam.jsx";
import JoinTeam from "./components/Team/JoinTeam.jsx";
import TeamPage from "./components/Team/TeamPage.jsx";
import TeamAbout from "./components/Team/TeamAbout.jsx";
import RoleSelectionDialog from "./components/RoleSelectionDialog.jsx";


import {
    chartsCustomizations,
    dataGridCustomizations,
    datePickersCustomizations,
    treeViewCustomizations,
} from "./theme/customizations/index.jsx";

const xThemeComponents = {
    ...chartsCustomizations,
    ...dataGridCustomizations,
    ...datePickersCustomizations,
    ...treeViewCustomizations,
};

import { Card, CardActionArea, CardContent } from "@mui/material";
import SideMenuMobile from "./components/SideMenuMobile.jsx";
import { CreateDialogProvider, useCreateDialog } from "./CreateDialogContext.jsx";
import { useEffect, useState } from "react";
import { authFetch } from "../Auth/Utilities/authFetch.jsx";

// helper pentru preview
const stripHtml = (html) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    const text = tmp.textContent || tmp.innerText || "";
    return text.length > 100 ? text.substring(0, 100) + "..." : text;
};

const PostPreviewCard = ({ title, description, category, onClick, statusBadge }) => {
    const isTeamBadge = statusBadge && statusBadge.includes("Team:");
    const badgeColor = isTeamBadge
        ? "primary.main"
        : statusBadge === "Published"
            ? "success.main"
            : statusBadge === "Pending"
                ? "warning.main"
                : "error.main";

    return (
        <Card
            sx={(theme) => ({
                width: 250,
                height: 250,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-around",
                textAlign: "center",
                bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.100',
                color: "text.primary",
                borderRadius: 3,
                position: "relative",
                transition: "transform 0.2s, box-shadow 0.2s",
                border: `1px solid ${theme.palette.divider}`,
                "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: theme.palette.mode === 'dark'
                        ? "0 4px 20px rgba(0,0,0,0.6)"
                        : "0 4px 20px rgba(0,0,0,0.15)",
                },
            })}
        >
            {statusBadge && (
                <Box
                    sx={{
                        position: "absolute",
                        top: 12,
                        right: 12,
                        bgcolor: badgeColor,
                        color: "white",
                        fontSize: 12,
                        fontWeight: "bold",
                        px: 1.5,
                        py: 0.5,
                        borderRadius: 1,
                        zIndex: 1,
                        pointerEvents: "none",
                        maxWidth: "calc(100% - 24px)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                    }}
                >
                    {statusBadge}
                </Box>
            )}
            <CardActionArea onClick={onClick} sx={{ height: "100%", p: 2 }}>
                <CardContent>
                    <Typography variant="h6" fontWeight="bold" gutterBottom>
                        {title}
                    </Typography>
                    <Typography variant="subtitle2" color="primary.light" gutterBottom>
                        {category}
                    </Typography>
                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            display: "-webkit-box",
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: "vertical",
                        }}
                    >
                        {stripHtml(description)}
                    </Typography>
                </CardContent>
            </CardActionArea>
        </Card>
    );
};


function DashboardContent(props) {
    const {
        createMode,
        createKey,
        openDialog,
        closeDialog,
    } = useCreateDialog(); // ✅ Use context
    const [adminSelectedPost, setAdminSelectedPost] = React.useState(null);
    const [selectedPost, setSelectedPost] = React.useState(null);
    const [activeTab, setActiveTab] = React.useState("about");
    const location = useLocation();
    const { searchTerm, statusFilter } = useSearch();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
    const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
    const toggleMobileDrawer = (open) => () => setMobileDrawerOpen(open);
    const [posts, setPosts] = React.useState({
        home: [],
        applied: [],
        accepted: [],
        rejected: [],
        myIdeas: [],
    });

    useEffect(() => {
        if (selectedPost) {
            setActiveTab("about");
        }
    }, [selectedPost]);

    // Close post dialog when navigating away from dashboard
    useEffect(() => {
        if (location.pathname !== "/dashboard" && location.pathname !== "/my-ideas") {
            setSelectedPost(null);
        }
    }, [location.pathname]);

    const [userData, setUserData] = useState(null);
    const [showRoleSelection, setShowRoleSelection] = useState(false);

    useEffect(() => {
        authFetch("/auth/me/", { method: "GET" })
            .then((res) => res.json())
            .then((data) => {
                setUserData(data);
                // Show pop-up whenever user needs role selection
                if (data.needs_role_selection) {
                    setShowRoleSelection(true);
                } else {
                    setShowRoleSelection(false);
                }
            })
            .catch((err) => console.error("User fetch error:", err));
    }, []);

    const handleRoleSelected = (updatedUserData) => {
        setUserData(updatedUserData);
        setShowRoleSelection(false);
        // Dispatch custom event to notify SideMenu about role change
        window.dispatchEvent(new CustomEvent('userRoleUpdated', { detail: updatedUserData }));
    };

    const role = userData?.role || "";

    React.useEffect(() => {
        const fetchAll = async () => {
            try {
                const [postsRes, indsRes, myPostsRes, appsRes] = await Promise.all([
                    fetch("/api/posts/public/"),
                    fetch("/api/posts/industries/"),
                    fetch("/api/posts/my-posts/", {
                        headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` },
                    }),
                    fetch("/api/applications/posts/my-applications/", {
                        headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` },
                    }),
                ]);
                const [postsData, indsData, myPostsData, appsData] = await Promise.all([
                    postsRes.json(),
                    indsRes.json(),
                    myPostsRes.json(),
                    appsRes.json(),
                ]);

                const indMap = {};
                indsData.forEach((i) => (indMap[i.id] = i.label));
                const postMap = {};
                postsData.forEach((p) => {
                    postMap[p.id] = {
                        id: p.id,
                        title: p.nume,
                        description: p.descriere,
                        domain: indMap[p.industrie] || "Necunoscut",
                        individuals: p.nr_de_utilizatori,
                        teams: 0,
                        size: p.nr_max_de_utilizatori,
                        start: p.data_inceput,
                        end: p.data_final,
                        username: p.username,
                        numePrenume: p.numePrenume,
                        documents: p.documents,
                        application_questions: p.application_questions || [],
                        team_application_questions: p.team_application_questions || [],
                        milestones: p.milestones || [],
                    };
                });

                const myIdeasParsed = myPostsData.map((p) => ({
                    id: p.id,
                    title: p.nume,
                    description: p.descriere,
                    domain: indMap[p.industrie] || "Necunoscut",
                    individuals: p.nr_de_utilizatori,
                    teams: 0,
                    size: p.nr_max_de_utilizatori,
                    start: p.data_inceput,
                    end: p.data_final,
                    username: p.username,
                    numePrenume: p.numePrenume,
                    enable_disable: p.enable_disable,
                    isPending: p.isPending,
                    documents: p.documents,
                    application_questions: p.application_questions || [],
                    team_application_questions: p.team_application_questions || [],
                    milestones: p.milestones || [],
                }));

                const grouped = { applied: [], accepted: [], rejected: [] };
                if (Array.isArray(appsData.applications)) {
                    appsData.applications.forEach((a) => {
                        const base = postMap[a.idea_id];
                        if (!base) return;
                        const entry = {
                            ...base,
                            status: a.status,
                            applied_at: a.applied_at,
                            application_type: a.application_type || "individual",
                            team_name: a.team_name || null
                        };
                        if (a.status === "pending") grouped.applied.push(entry);
                        else if (a.status === "accepted") grouped.accepted.push(entry);
                        else if (a.status === "rejected") grouped.rejected.push(entry);
                    });
                }

                setPosts({
                    home: Object.values(postMap),
                    applied: grouped.applied,
                    accepted: grouped.accepted,
                    rejected: grouped.rejected,
                    myIdeas: myIdeasParsed,
                });
            } catch (e) {
                console.error(e);
            }
        };
        fetchAll();
    }, [location.pathname]);

    const getPageTitle = () => {
        switch (location.pathname) {
            case "/applied-projects":
                return "Applied Projects";
            case "/accepted-projects":
                return "Accepted Projects";
            case "/rejected-projects":
                return "Rejected Projects";
            case "/new-projects":
                return "Pending Projects";
            case "/my-ideas":
                return "My Ideas";
            case "/profile":
                return "My Profile";
            case "/team":
                return "Team";
            default:
                return "Home";
        }
    };

    const filterPosts = (list) =>
        !searchTerm
            ? list
            : list.filter(
                (p) =>
                    p.title.toLowerCase().includes(searchTerm) ||
                    p.domain.toLowerCase().includes(searchTerm)
            );

    const getPostsToShow = () => {
        let list;
        if (location.pathname === "/applied-projects") list = [...posts.applied, ...posts.accepted, ...posts.rejected].sort((a, b) => a.id - b.id);
        else if (location.pathname === "/accepted-projects") list = posts.accepted;
        else if (location.pathname === "/rejected-projects") list = posts.rejected;
        else if (location.pathname === "/my-ideas") list = posts.myIdeas;
        else list = posts.home;
        return filterPosts(list);
    };

    const getFilteredPosts = () => {
        let list = getPostsToShow();

        if (location.pathname === "/my-ideas" && statusFilter !== "all") {
            list = list.filter(p => {
                switch (statusFilter) {
                    case "accepted":
                        return p.enable_disable && !p.isPending;
                    case "pending":
                        return !p.enable_disable && p.isPending;
                    case "rejected":
                        return !p.enable_disable && !p.isPending;
                    default:
                        return true;
                }
            });
        }
        return list;
    };

    return (
        <AppTheme {...props} themeComponents={xThemeComponents}>
            <CssBaseline enableColorScheme />
            <Box sx={{ display: "flex" }}>
                {isMobile ? (
                    <SideMenuMobile
                        open={mobileDrawerOpen}
                        toggleDrawer={toggleMobileDrawer}
                    />
                ) : (
                    <SideMenu />
                )}

                <AppNavbar />
                <Box
                    component="main"
                    sx={(theme) => ({
                        flexGrow: 1,
                        backgroundColor: theme.vars
                            ? `rgba(${theme.vars.palette.background.defaultChannel} / 1)`
                            : alpha(theme.palette.background.default, 1),
                        overflow: "auto",
                    })}
                >
                    <Stack
                        spacing={2}
                        sx={{
                            alignItems: "center",
                            mx: 3,
                            pb: 5,
                            mt: {
                                xs: location.pathname === "/my-ideas" ? 20 : 8,
                                md: 0
                            }
                        }}
                    >
                        <Header title={getPageTitle()} />

                        <Box sx={{ width: "100%" }}>
                            {location.pathname === "/profile" ? (
                                <Box sx={{ ml: { xs: 0, md: 8 } }}>
                                    <MyProfile />
                                </Box>
                            ) : location.pathname === "/team" ? (
                                <TeamPage />
                            ) : location.pathname === "/team/create" ? (
                                <Box sx={{ px: 3, py: 2 }}>
                                    <CreateTeam />
                                </Box>
                            ) : location.pathname === "/team/join" ? (
                                <Box sx={{ px: 3, py: 2 }}>
                                    <JoinTeam />
                                </Box>
                            ) : location.pathname === "/team/about" ? (
                                <Box sx={{ px: 3, py: 2 }}>
                                    <TeamAbout />
                                </Box>
                            ) : (
                                <Box display="flex" flexWrap="wrap" gap={2} justifyContent="space-around">
                                    {getFilteredPosts().length === 0 ? (
                                        <Typography variant="h6" color="text.secondary">
                                            {searchTerm
                                                ? "No projects match your search."
                                                : "Nu există proiecte disponibile pentru această secțiune."}
                                        </Typography>
                                    ) : (
                                        getFilteredPosts().map((p) => {
                                            const isMyIdeas = location.pathname === "/my-ideas";
                                            const isAppliedSection = location.pathname === "/applied-projects" ||
                                                location.pathname === "/accepted-projects" ||
                                                location.pathname === "/rejected-projects";

                                            let statusBadge = null;
                                            if (isMyIdeas) {
                                                statusBadge = p.enable_disable && !p.isPending
                                                    ? "Published"
                                                    : !p.enable_disable && p.isPending
                                                        ? "Pending"
                                                        : "Rejected";
                                            } else if (isAppliedSection && p.application_type === "team") {
                                                statusBadge = `Team: ${p.team_name}`;
                                            }

                                            return (
                                                <PostPreviewCard
                                                    key={`${p.id}-${p.application_type || 'default'}`}
                                                    title={p.title}
                                                    description={p.description}
                                                    category={p.domain}
                                                    statusBadge={statusBadge}
                                                    onClick={() => {
                                                        if (location.pathname === "/new-projects") {
                                                            setAdminSelectedPost(p);
                                                        } else {
                                                            setSelectedPost(p);
                                                        }
                                                    }}
                                                />
                                            );
                                        })
                                    )}
                                </Box>
                            )}
                        </Box>
                    </Stack>
                </Box>
            </Box>

            {!isMobile && location.pathname !== "/profile" && (role === "admin" || role === "initiator") && (
                <Box sx={{ position: "fixed", bottom: 24, right: 24, zIndex: 1300 }}>
                    <Button
                        onClick={openDialog}
                        startIcon={<AddIcon />}
                        sx={{
                            px: 3,
                            py: 1.5,
                            borderRadius: 999,
                            background: 'linear-gradient(135deg, #C7DA2C 0%, #33A749 50%, #1e4e27 100%)',
                            boxShadow: '0 8px 32px rgba(51, 167, 73, 0.4)',
                            fontWeight: 700,
                            textTransform: "none",
                            color: 'white',
                            '&:hover': {
                                background: 'linear-gradient(135deg, #d4e534 0%, #3cb854 50%, #256331 100%)',
                                boxShadow: '0 12px 40px rgba(51, 167, 73, 0.5)',
                            },
                        }}
                    >
                        Add project
                    </Button>
                </Box>
            )}

            {createMode && (
                <PostCardMUI
                    key={`create-dialog-${createKey}`}
                    mode="create"
                    post={{}}
                    open={createMode}
                    onClose={closeDialog}
                    onSubmit={closeDialog}
                />
            )}

            {selectedPost && selectedPost.id && (
                <Dialog
                    open
                    onClose={() => setSelectedPost(null)}
                    maxWidth="md"
                    fullWidth
                    PaperProps={{
                        sx: {
                            background: 'linear-gradient(135deg, rgba(10, 15, 30, 1) 0%, rgba(15, 23, 42, 1) 100%)',
                            borderRadius: 3,
                            height: { xs: "90vh", sm: "600px" },
                            maxWidth: { xs: "95vw", sm: "900px" },
                        }
                    }}
                    BackdropProps={{
                        sx: {
                            backgroundColor: 'rgba(0, 0, 0, 0.7)',
                            backdropFilter: 'blur(4px)',
                        }
                    }}
                >
                    <DialogContent
                        sx={{
                            p: 0,
                            height: "100%",
                            width: "100%",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            position: "relative",
                            textAlign: "center",
                            overflowX: "hidden",
                            background: 'transparent',
                        }}
                    >
                        <TopBarButtons
                            activeTab={activeTab}
                            setActiveTab={setActiveTab}
                            onClose={() => setSelectedPost(null)}
                            activeColor="primary"
                            isOwner={userData && selectedPost && userData.username === selectedPost.username}
                        />
                        <Box
                            sx={{
                                width: "100%",
                                height: "100%",
                                overflowY: "auto",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                p: { xs: 2, sm: 4 },
                                textAlign: "center",
                            }}
                        >
                            <Postari posts={[selectedPost]} activeTab={activeTab} colorButtons="primary" />
                        </Box>
                    </DialogContent>
                </Dialog>
            )}

            {/* Role Selection Dialog for Social Login Users */}
            <RoleSelectionDialog
                open={showRoleSelection}
                userData={userData}
                onRoleSelected={handleRoleSelected}
                onClose={() => {}} // Prevent closing
            />
        </AppTheme>
    );
}

export default function Dashboard(props) {
    return (
        <NotificationProvider>
            <SearchProvider>
                <CreateDialogProvider>
                    <DashboardContent {...props} />
                </CreateDialogProvider>
            </SearchProvider>
        </NotificationProvider>
    );
}