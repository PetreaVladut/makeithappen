import React, { useEffect, useState } from 'react';
import {
    Box, Typography, CircularProgress, Snackbar, Alert,
    DialogTitle, DialogActions, DialogContent, Button, Dialog,
    AppBar, Toolbar, IconButton, Tabs, Tab
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import HomeIcon from '@mui/icons-material/Home';
import FolderIcon from '@mui/icons-material/Folder';
import PeopleIcon from '@mui/icons-material/People';
import BarChart from '@mui/icons-material/BarChart';
import { useNavigate } from 'react-router-dom';
import {
    ChartSection, FilterBar, ProjectGrid, ProjectDetailsDialog
} from '.';
import useProjectStats from './useProjectStats';
import { authFetch } from '../../../Auth/Utilities/authFetch';
import TextField from "@mui/material/TextField";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import UsersManagement from './UsersManagement';
import LogsView from './LogsView';
import InstitutionsManagement from './InstitutionsManagement';
import BusinessIcon from '@mui/icons-material/Business';

export default function AdminDashboard() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState(0);
    const [isAdmin, setIsAdmin] = useState(null);
    const [projects, setProjects] = useState([]);
    const [filteredProjects, setFilteredProjects] = useState([]);
    const [pinnedProjects, setPinnedProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedProject, setSelectedProject] = useState(null);
    const [selectedIds, setSelectedIds] = useState([]);
    const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "info" });
    const [deleteDialog, setDeleteDialog] = useState({ open: false, projectId: null });
    const [deletePassword, setDeletePassword] = useState('');
    const [industryMap, setIndustryMap] = useState({});
    const [industryFilter, setIndustryFilter] = useState(null);
    const [dateRange, setDateRange] = useState([null, null]);
    const [teamSizeRange, setTeamSizeRange] = useState([0, 10]);
    const [sortOption, setSortOption] = useState("recent");

    // Call useProjectStats hook BEFORE conditional returns
    const { pieData, industryChartData, lineChartData } = useProjectStats(projects, industryMap);

    // Check if user is admin
    useEffect(() => {
        const checkAdmin = async () => {
            try {
                const res = await authFetch('/auth/me/', { method: 'GET' });
                if (res.ok) {
                    const userData = await res.json();
                    if (userData.role !== 'admin') {
                        navigate('/dashboard');
                    } else {
                        setIsAdmin(true);
                    }
                } else {
                    navigate('/dashboard');
                }
            } catch (error) {
                console.error('Error checking admin status:', error);
                navigate('/dashboard');
            }
        };
        checkAdmin();
    }, [navigate]);

    // Load pinned projects from localStorage
    useEffect(() => {
        const stored = localStorage.getItem("pinnedProjects");
        if (stored) {
            try {
                setPinnedProjects(JSON.parse(stored));
            } catch (e) {
                console.error("Invalid pinnedProjects in storage");
            }
        }
    }, []);

    // Fetch projects on mount (only if admin)
    useEffect(() => {
        if (isAdmin === true) {
            fetchProjects();
        }
    }, [isAdmin]);

    // Filter projects based on filters
    useEffect(() => {
        if (isAdmin !== true) return; // Only run when admin is confirmed

        let result = [...projects];

        if (filter === "accepted") {
            result = result.filter(p => p.enable_disable === true && p.isPending === false);
        } else if (filter === "rejected") {
            result = result.filter(p => p.enable_disable === false && p.isPending === false);
        } else if (filter === "pending") {
            result = result.filter(p => p.enable_disable === false && p.isPending === true);
        }

        if (industryFilter) {
            result = result.filter(p => p.industrie === industryFilter.id);
        }

        if (dateRange[0] && dateRange[1]) {
            const [start, end] = dateRange;
            result = result.filter(p => {
                const dStart = new Date(p.data_inceput);
                const dEnd = new Date(p.data_final);
                return dStart >= start && dEnd <= end;
            });
        }

        if (teamSizeRange) {
            result = result.filter(p =>
                p.nr_de_utilizatori >= teamSizeRange[0] &&
                p.nr_de_utilizatori <= teamSizeRange[1]
            );
        }

        result = result.filter(p =>
            p.nume.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.descriere.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (p.username || "").toLowerCase().includes(searchQuery.toLowerCase())
        );

        if (sortOption === "recent") {
            result.sort((a, b) => new Date(b.data_inceput) - new Date(a.data_inceput));
        } else if (sortOption === "active") {
            result.sort((a, b) => (b.nr_de_utilizatori || 0) - (a.nr_de_utilizatori || 0));
        } else if (sortOption === "alpha") {
            result.sort((a, b) => a.nume.localeCompare(b.nume));
        }

        setFilteredProjects(result);
    }, [projects, filter, searchQuery, industryFilter, dateRange, teamSizeRange, sortOption, isAdmin]);

    const handleTabChange = (event, newValue) => {
        setActiveTab(newValue);
    };

    const fetchProjects = async () => {
        setLoading(true);
        try {
            const [resPosts, resIndustries] = await Promise.all([
                authFetch("/posts/all/", { method: "GET" }),
                authFetch("/posts/industries/", { method: "GET" }),
            ]);

            const [data, industryData] = await Promise.all([
                resPosts.json(),
                resIndustries.json(),
            ]);

            const indsDict = {};
            industryData.forEach((ind) => {
                indsDict[ind.id] = ind.label;
            });

            setIndustryMap(indsDict);
            setProjects(data);
            setFilteredProjects(data);
        } catch (error) {
            console.error("Error fetching projects:", error);
        } finally {
            setLoading(false);
        }
    };

    const getIndustryLabel = (id) => industryMap[id] || '—';

    const updateProjectStatus = async (id, action) => {
        try {
            const res = await authFetch(`/posts/${id}/${action}/`, { method: "POST" });
            if (res.ok) {
                setSnackbar({ open: true, message: `Project ${action}ed.`, severity: "success" });
                fetchProjects();
            }
        } catch (err) {
            console.error(`Failed to ${action} project`, err);
            setSnackbar({ open: true, message: `Failed to ${action} project.`, severity: "error" });
        }
    };

    const handleBulkAction = async (action) => {
        for (const id of selectedIds) {
            await updateProjectStatus(id, action);
        }
        setSelectedIds([]);
    };

    const toggleProjectSelection = (id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const togglePinProject = (id) => {
        setPinnedProjects((prev) => {
            const updated = prev.includes(id)
                ? prev.filter(pid => pid !== id)
                : [...prev, id];

            localStorage.setItem("pinnedProjects", JSON.stringify(updated));
            return updated;
        });
    };

    const onRequestDelete = (id) => {
        setDeleteDialog({ open: true, projectId: id });
        setDeletePassword('');
    };

    const handleDeleteConfirmed = async () => {
        const res = await authFetch(`/posts/delete/${deleteDialog.projectId}/`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: deletePassword }),
        });
        if (res.ok) {
            setSnackbar({ open: true, message: 'Post deleted.', severity: 'success' });
            fetchProjects();
        } else {
            setSnackbar({ open: true, message: 'Incorrect password.', severity: 'error' });
        }
        setDeleteDialog({ open: false, projectId: null });
    };

    const exportToPDF = async () => {
        const node = document.getElementById("project-list");
        if (!node) return;
        const canvas = await html2canvas(node);
        const imgData = canvas.toDataURL("image/png");
        const pdf = new jsPDF();
        pdf.addImage(imgData, 'PNG', 10, 10, 190, 0);
        pdf.save("filtered_projects.pdf");
    };

    const handleChartFilter = (industryName) => {
        const matchingEntry = Object.entries(industryMap).find(([_, label]) => label === industryName);
        if (matchingEntry) {
            setIndustryFilter({ id: parseInt(matchingEntry[0]), label: matchingEntry[1] });
        }
    };

    if (isAdmin === null) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!isAdmin) {
        return null; // Will redirect
    }

    return (
        <Box>
            {/* Navigation Bar */}
            <AppBar
                position="sticky"
                sx={{
                    mb: 3,
                    top: 0,
                    zIndex: 1100,
                    background: 'linear-gradient(135deg, #1a237e 0%, #0d47a1 100%)',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
                }}
            >
                <Toolbar>
                    <IconButton
                        edge="start"
                        color="inherit"
                        onClick={() => navigate('/dashboard')}
                        sx={{ mr: 2 }}
                    >
                        <ArrowBackIcon />
                    </IconButton>
                    <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>
                        <BarChart sx={{ mr: 1, color: '#2196f3' }} />
                        Admin Dashboard
                    </Typography>
                    <Button
                        color="inherit"
                        startIcon={<HomeIcon />}
                        onClick={() => navigate('/dashboard')}
                        sx={{
                            bgcolor: 'rgba(255,255,255,0.1)',
                            '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                        }}
                    >
                        Back to Site
                    </Button>
                </Toolbar>
                <Tabs
                    value={activeTab}
                    onChange={handleTabChange}
                    sx={{
                        bgcolor: 'rgba(0,0,0,0.2)',
                        '& .MuiTab-root': {
                            color: 'rgba(255,255,255,0.7)',
                            '&.Mui-selected': {
                                color: '#fff',
                            },
                        },
                        '& .MuiTabs-indicator': {
                            backgroundColor: '#fff',
                        },
                    }}
                >
                    <Tab icon={<FolderIcon />} iconPosition="start" label="Projects" />
                    <Tab icon={<PeopleIcon />} iconPosition="start" label="Users" />
                    <Tab icon={<BusinessIcon />} iconPosition="start" label="Institutions" />
                    <Tab icon={<BarChart />} iconPosition="start" label="Logs" />
                </Tabs>
            </AppBar>

            <Box p={4} pt={2}>
                {activeTab === 1 ? (
                    <UsersManagement />
                ) : activeTab === 2 ? (
                    <InstitutionsManagement />
                ) : activeTab === 3 ? (
                    <LogsView />
                ) : (
                    <>
                        <ChartSection
                            pieData={pieData}
                            industryChartData={industryChartData}
                            lineChartData={lineChartData}
                            onBarClick={handleChartFilter}
                        />

                        <FilterBar
                            filter={filter}
                            setFilter={setFilter}
                            searchQuery={searchQuery}
                            setSearchQuery={setSearchQuery}
                            selectedIds={selectedIds}
                            handleBulkAction={handleBulkAction}
                            industryFilter={industryFilter}
                            setIndustryFilter={setIndustryFilter}
                            dateRange={dateRange}
                            setDateRange={setDateRange}
                            teamSizeRange={teamSizeRange}
                            setTeamSizeRange={setTeamSizeRange}
                            industryMap={industryMap}
                            sortOption={sortOption}
                            setSortOption={setSortOption}
                        />

                        <Box mb={2}>
                            <Button variant="outlined" onClick={exportToPDF}>Export as PDF</Button>
                        </Box>

                        {loading ? (
                            <CircularProgress />
                        ) : (
                            <Box id="project-list">
                                <ProjectGrid
                                    projects={filteredProjects}
                                    updateProjectStatus={updateProjectStatus}
                                    toggleProjectSelection={toggleProjectSelection}
                                    selectedIds={selectedIds}
                                    handleOpenDetails={setSelectedProject}
                                    onRequestDelete={onRequestDelete}
                                    getIndustryLabel={getIndustryLabel}
                                    pinnedProjects={pinnedProjects}              // ✅ Add this
                                    togglePinProject={togglePinProject}          // ✅ Add this
                                />

                            </Box>
                        )}

                        <ProjectDetailsDialog
                            selectedProject={selectedProject}
                            handleCloseDetails={() => setSelectedProject(null)}
                            handleOpenDetails={setSelectedProject}
                        />

                        <Snackbar
                            open={snackbar.open}
                            autoHideDuration={4000}
                            onClose={() => setSnackbar({ ...snackbar, open: false })}
                        >
                            <Alert severity={snackbar.severity}>{snackbar.message}</Alert>
                        </Snackbar>

                        <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, projectId: null })}>
                            <DialogTitle>Confirm Deletion</DialogTitle>
                            <DialogContent>
                                <TextField
                                    label="Admin Password"
                                    type="password"
                                    fullWidth
                                    value={deletePassword}
                                    onChange={(e) => setDeletePassword(e.target.value)}
                                />
                            </DialogContent>
                            <DialogActions>
                                <Button onClick={() => setDeleteDialog({ open: false, projectId: null })}>Cancel</Button>
                                <Button color="error" onClick={handleDeleteConfirmed}>Delete</Button>
                            </DialogActions>
                        </Dialog>
                    </>
                )}
            </Box>
        </Box>
    );
}
