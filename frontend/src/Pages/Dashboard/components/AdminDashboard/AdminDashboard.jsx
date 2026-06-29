import React, { useEffect, useState } from 'react';
import {
    Box, Typography, CircularProgress, Snackbar, Alert,
    DialogTitle, DialogActions, DialogContent, Button, Dialog,
    AppBar, Toolbar, IconButton, Tabs, Tab,
    List, ListItem, ListItemText, TextField,
    Switch,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import HomeIcon from '@mui/icons-material/Home';
import FolderIcon from '@mui/icons-material/Folder';
import PeopleIcon from '@mui/icons-material/People';
import BarChart from '@mui/icons-material/BarChart';
import CategoryIcon from '@mui/icons-material/Category';
import AddIcon from '@mui/icons-material/Add';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CloseIcon from '@mui/icons-material/Close';
import SettingsIcon from '@mui/icons-material/Settings';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import { useNavigate, useLocation } from 'react-router-dom';
import { UVT_FACULTY_STUDY_YEARS, getFacultyLabel, getSpecsForFacultyAndStudyType, getYearsForFacultyAndStudyType } from '../postcard/postcardMUI/utils/uvtFacultiesData';
import {
    ChartSection, FilterBar, ProjectGrid, ProjectDetailsDialog
} from '.';
import EditProjectWizard from '../postcard/postcardMUI/StepForm/EditProjectWizard';
import useProjectStats from './useProjectStats';
import { authFetch } from '../../../Auth/Utilities/authFetch';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import UsersManagement from './UsersManagement';
import TeamsStatsView from './TeamsStatsView';
import LogsView from './LogsView';
import InstitutionsManagement from './InstitutionsManagement';
import ReportsManagement from './ReportsManagement';
import BusinessIcon from '@mui/icons-material/Business';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import FormTemplatesManagement from './FormTemplatesManagement';

export default function AdminDashboard() {
    const navigate = useNavigate();
    const location = useLocation();
    const [activeTab, setActiveTab] = useState(() => {
        const fromState = location.state?.activeTab;
        return typeof fromState === 'number' ? fromState : 0;
    });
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
    const [projectToEdit, setProjectToEdit] = useState(null);
    const [deleteCodeSent, setDeleteCodeSent] = useState(false);
    const [deleteCode, setDeleteCode] = useState('');
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [industryMap, setIndustryMap] = useState({});
    const [industryFilter, setIndustryFilter] = useState(null);
    const [dateRange, setDateRange] = useState([null, null]);
    const [teamSizeRange, setTeamSizeRange] = useState([0, 10]);
    const [sortOption, setSortOption] = useState("recent");
    const [uvtCategories, setUvtCategories] = useState([]);
    const [uvtCategoriesLoading, setUvtCategoriesLoading] = useState(false);
    const [uvtCategoryDialog, setUvtCategoryDialog] = useState({ open: false, name: '', slug: '' });
    const [uvtCategoryEditDialog, setUvtCategoryEditDialog] = useState({ open: false, category: null });
    const [uvtCategorySaving, setUvtCategorySaving] = useState(false);
    const [categoryProjectsDialog, setCategoryProjectsDialog] = useState({ open: false, category: null });
    const [manageSettingsDialog, setManageSettingsDialog] = useState({ open: false, category: null });
    const [manageSettingsSaving, setManageSettingsSaving] = useState(false);
    const [usersSubTab, setUsersSubTab] = useState(0); // 0 = All users, 1 = Team statistics
    const [projectsExportLoading, setProjectsExportLoading] = useState(false);
    const [callsExportLoading, setCallsExportLoading] = useState(false);

    const FACULTY_KEYS = Object.keys(UVT_FACULTY_STUDY_YEARS || {});
    const ALL_UVT_VALUE = 'ALL_UVT'; // Category restriction "ALL UVT" = project visible to all UVT students
        const hasParentCall = React.useCallback((project) => {
            if (!project) return false;
            if (project.uvt_category_details && typeof project.uvt_category_details === 'object') return true;
            if (project.uvt_category && typeof project.uvt_category === 'object') return true;
            return typeof project.uvt_category === 'number' && project.uvt_category > 0;
        }, []);

    // Projects tab includes both classic and call-linked challenges. Memoize to avoid new refs every render.
    const projectsList = React.useMemo(() => (Array.isArray(projects) ? projects : []), [projects]);

    // Call useProjectStats hook BEFORE conditional returns (stats for all projects: classic + UVT collective)
    const { pieData, industryChartData, lineChartData } = useProjectStats(projectsList, industryMap);

    // Check if user is admin or sub-admin (read-only admin)
    const [userRole, setUserRole] = useState(null);
    const [userPermissions, setUserPermissions] = useState([]);
    const isReadOnlyAdmin = userPermissions.includes('access_admin_panel') && !userPermissions.includes('moderate_posts') && !userPermissions.includes('manage_calls') && !userPermissions.includes('manage_users');

    useEffect(() => {
        const checkAdmin = async () => {
            try {
                const res = await authFetch('/auth/me/', { method: 'GET' });
                if (res.ok) {
                    const userData = await res.json();
                    const permissions = userData.permissions || [];
                    const canOpenAdminDashboard = permissions.includes('access_admin_panel') || permissions.includes('view_admin_calls') || permissions.includes('create_calls');
                    if (!canOpenAdminDashboard) {
                        navigate('/dashboard');
                    } else {
                        setIsAdmin(true);
                        setUserRole(userData.role);
                        setUserPermissions(permissions);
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

    // Fetch projects and calls on mount (only if admin)
    useEffect(() => {
        if (isAdmin === true) {
            fetchProjects();
            fetchUvtCategories();
        }
    }, [isAdmin]);

    // Filter projects for the Projects tab.
    useEffect(() => {
        if (isAdmin !== true) return;

        let result = [...projectsList];

        if (filter === "accepted") {
            result = result.filter((p) => p.enable_disable === true && p.isPending === false);
        } else if (filter === "rejected") {
            result = result.filter((p) => p.enable_disable === false && p.isPending === false);
        } else if (filter === "pending") {
            result = result.filter((p) => p.enable_disable === false && p.isPending === true);
        }

        if (industryFilter) {
            result = result.filter((p) => p.industrie === industryFilter.id);
        }

        if (dateRange[0] && dateRange[1]) {
            const [start, end] = dateRange;
            result = result.filter((p) => {
                const dStart = new Date(p.data_inceput);
                const dEnd = new Date(p.data_final);
                return dStart >= start && dEnd <= end;
            });
        }

        if (teamSizeRange) {
            result = result.filter((p) =>
                p.nr_de_utilizatori >= teamSizeRange[0] &&
                p.nr_de_utilizatori <= teamSizeRange[1]
            );
        }

        result = result.filter((p) =>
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
    }, [projectsList, filter, searchQuery, industryFilter, dateRange, teamSizeRange, sortOption, isAdmin]);

    const callProjects = React.useMemo(
        () => (isAdmin === true ? projectsList.filter((p) => hasParentCall(p)) : []),
        [projectsList, hasParentCall, isAdmin]
    );

    const callProjectsStats = React.useMemo(() => ({
        total: callProjects.length,
        pending: callProjects.filter((project) => project.isPending === true).length,
        published: callProjects.filter((project) => project.enable_disable === true && project.isPending === false).length,
        rejected: callProjects.filter((project) => project.enable_disable === false && project.isPending === false).length,
    }), [callProjects]);

    const categoryProjectStats = React.useMemo(() => {
        const stats = {};
        callProjects.forEach((project) => {
            const id = project.uvt_category ?? project.uvt_category_details?.id ?? 'uncategorized';
            if (!stats[id]) {
                stats[id] = { total: 0, published: 0, pending: 0, rejected: 0 };
            }
            stats[id].total += 1;
            if (project.isPending === true) stats[id].pending += 1;
            else if (project.enable_disable === true) stats[id].published += 1;
            else stats[id].rejected += 1;
        });
        return stats;
    }, [callProjects]);

    const getProjectsForCategory = (cat) => {
        if (!cat) return [];
        if (cat.slug === 'uncategorized') {
            return callProjects.filter(
                (p) => p.uvt_category == null && (p.uvt_category_details == null || p.uvt_category_details.id == null)
            );
        }
        return callProjects.filter(
            (p) => p.uvt_category === cat.id || p.uvt_category_details?.id === cat.id
        );
    };

    const fetchUvtCategories = async () => {
        setUvtCategoriesLoading(true);
        try {
            const res = await authFetch('/posts/uvt-categories/admin/', { method: 'GET' });
            const data = await res.json().catch(() => ([]));
            if (res.ok && Array.isArray(data)) {
                setUvtCategories(data);
            } else {
                setUvtCategories([]);
                if (!res.ok) {
                    setSnackbar({ open: true, message: data?.error || 'Failed to load calls.', severity: 'error' });
                }
            }
        } catch (e) {
            console.error('Calls fetch error:', e);
            setUvtCategories([]);
            setSnackbar({ open: true, message: 'Failed to load calls.', severity: 'error' });
        } finally {
            setUvtCategoriesLoading(false);
        }
    };

    const handleCreateUvtCategory = async () => {
        const name = (uvtCategoryDialog.name || '').trim();
        const slug = ((uvtCategoryDialog.slug || '').trim() || name.toLowerCase().replace(/\s+/g, '-'))
            .replace(/[^a-z0-9-]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');

        if (!name || !slug) {
            setSnackbar({ open: true, message: 'Name and slug are required.', severity: 'warning' });
            return;
        }

        setUvtCategorySaving(true);
        try {
            const res = await authFetch('/posts/uvt-categories/admin/', {
                method: 'POST',
                body: (() => {
                    const formData = new FormData();
                    formData.append('name', name);
                    formData.append('slug', slug.toLowerCase());
                    return formData;
                })(),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                setSnackbar({ open: true, message: 'Call created.', severity: 'success' });
                setUvtCategoryDialog({ open: false, name: '', slug: '' });
                await fetchUvtCategories();
            } else {
                setSnackbar({ open: true, message: data.error || 'Failed to create call.', severity: 'error' });
            }
        } catch (e) {
            setSnackbar({ open: true, message: 'Failed to create call.', severity: 'error' });
        } finally {
            setUvtCategorySaving(false);
        }
    };

    const handleReorderUvtCategory = async (index, direction) => {
        const list = [...uvtCategories].sort((a, b) => a.order - b.order);
        const swap = direction === 'up' ? index - 1 : index + 1;
        if (swap < 0 || swap >= list.length) return;
        [list[index].order, list[swap].order] = [list[swap].order, list[index].order];
        const orderIds = list.map(c => c.id);
        [orderIds[index], orderIds[swap]] = [orderIds[swap], orderIds[index]];
        try {
            const res = await authFetch('/posts/uvt-categories/admin/reorder/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ order: orderIds }),
            });
            if (res.ok) {
                const data = await res.json();
                setUvtCategories(Array.isArray(data) ? data : []);
                setSnackbar({ open: true, message: 'Order updated.', severity: 'success' });
            }
        } catch (e) {
            setSnackbar({ open: true, message: 'Failed to reorder.', severity: 'error' });
        }
    };

    const handleDeleteUvtCategory = async (cat) => {
        if (cat.slug === 'uncategorized') return;
        if (!window.confirm(`Delete call "${cat.name}"? Challenges in this call will move to Uncategorized.`)) return;
        try {
            const res = await authFetch(`/posts/uvt-categories/admin/${cat.id}/`, { method: 'DELETE' });
            if (res.ok) {
                setUvtCategories(prev => prev.filter(c => c.id !== cat.id));
                setSnackbar({ open: true, message: 'Call deleted.', severity: 'success' });
            } else {
                const err = await res.json().catch(() => ({}));
                setSnackbar({ open: true, message: err.error || 'Failed to delete.', severity: 'error' });
            }
        } catch (e) {
            setSnackbar({ open: true, message: 'Failed to delete.', severity: 'error' });
        }
    };

    const handleUpdateUvtCategory = async () => {
        const cat = uvtCategoryEditDialog.category;
        if (!cat || !cat.id) return;
        const name = (cat.name || '').trim();
        const slug = (cat.slug || '').trim();
        if (!name || !slug) {
            setSnackbar({ open: true, message: 'Name and slug are required.', severity: 'warning' });
            return;
        }
        setUvtCategorySaving(true);
        try {
            const res = await authFetch(`/posts/uvt-categories/admin/${cat.id}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, slug: slug.toLowerCase() }),
            });
            if (res.ok) {
                const updated = await res.json();
                setUvtCategories(prev => prev.map(c => c.id === updated.id ? updated : c).sort((a, b) => a.order - b.order));
                setUvtCategoryEditDialog({ open: false, category: null });
                setSnackbar({ open: true, message: 'Call updated.', severity: 'success' });
            } else {
                const err = await res.json().catch(() => ({}));
                setSnackbar({ open: true, message: err.error || 'Failed to update call.', severity: 'error' });
            }
        } catch (e) {
            setSnackbar({ open: true, message: 'Failed to update call.', severity: 'error' });
        } finally {
            setUvtCategorySaving(false);
        }
    };

    const handleOpenManageSettings = (cat) => {
        setManageSettingsDialog({
            open: true,
            category: cat ? {
                id: cat.id,
                name: cat.name,
                slug: cat.slug,
                restrict_end_date: !!cat.restrict_end_date,
                fixed_end_date: cat.fixed_end_date || null,
                restriction_faculty: cat.restriction_faculty || '',
                restriction_study_type: cat.restriction_study_type || '',
                restriction_specializations: Array.isArray(cat.restriction_specializations) ? [...cat.restriction_specializations] : [],
                restriction_study_years: Array.isArray(cat.restriction_study_years) ? [...cat.restriction_study_years] : [],
                application_mode: cat.application_mode || 'both',
                submission_policy: cat.submission_policy || 'multiple_single_acceptance',
                allow_initiator_modify_restrictions: cat.allow_initiator_modify_restrictions !== false,
                allowed_apply_emails_text: Array.isArray(cat.allowed_apply_emails) ? cat.allowed_apply_emails.join('\n') : '',
                enable_acceptance_deadline: cat.acceptance_deadline_hours != null && cat.acceptance_deadline_hours !== '',
                acceptance_deadline_hours: cat.acceptance_deadline_hours ?? 48,
                enable_max_confirm_projects: cat.max_confirm_acceptance_projects != null && cat.max_confirm_acceptance_projects !== '',
                max_confirm_acceptance_projects: cat.max_confirm_acceptance_projects ?? 1,
                enable_max_applications_per_applicant: cat.max_applications_per_applicant != null && cat.max_applications_per_applicant !== '',
                max_applications_per_applicant: cat.max_applications_per_applicant ?? '',
                enable_team_size_restrictions: !!cat.team_size_restrictions,
                min_team_size: cat.min_team_size ?? '',
                max_team_size: cat.max_team_size ?? '',
            } : null,
        });
    };

    const handleManageSettingsChange = (field, value) => {
        setManageSettingsDialog(prev => ({
            ...prev,
            category: prev.category ? { ...prev.category, [field]: value } : null,
        }));
    };

    const handleSaveManageSettings = async () => {
        const cat = manageSettingsDialog.category;
        if (!cat || !cat.id) return;
        // Validate team size restrictions: min < max, both required when enabled
        if (cat.application_mode === 'team_only' && cat.enable_team_size_restrictions) {
            const minVal = cat.min_team_size !== '' && cat.min_team_size != null ? Number(cat.min_team_size) : null;
            const maxVal = cat.max_team_size !== '' && cat.max_team_size != null ? Number(cat.max_team_size) : null;
            if (minVal == null || maxVal == null) {
                setSnackbar({ open: true, message: 'When team size restrictions are enabled, both minimum and maximum team size are required.', severity: 'error' });
                return;
            }
            if (minVal >= maxVal) {
                setSnackbar({ open: true, message: 'Minimum team size must be strictly less than maximum team size.', severity: 'error' });
                return;
            }
        }
        setManageSettingsSaving(true);
        try {
            const payload = {
                name: cat.name,
                slug: cat.slug,
                restrict_end_date: cat.restrict_end_date,
                fixed_end_date: cat.restrict_end_date && cat.fixed_end_date ? (typeof cat.fixed_end_date === 'string' ? cat.fixed_end_date : dayjs(cat.fixed_end_date).format('YYYY-MM-DD')) : null,
                restriction_faculty: cat.restriction_faculty || null,
                restriction_study_type: cat.restriction_study_type || null,
                restriction_specializations: cat.restriction_specializations || [],
                restriction_study_years: cat.restriction_study_years || [],
                application_mode: cat.application_mode || 'both',
                submission_policy: cat.submission_policy || 'multiple_single_acceptance',
                allow_initiator_modify_restrictions: cat.allow_initiator_modify_restrictions !== false,
                allowed_apply_emails: (cat.allowed_apply_emails_text ?? '')
                    .split(/\r?\n/)
                    .map((e) => String(e).trim())
                    .filter(Boolean),
                acceptance_deadline_hours: cat.enable_acceptance_deadline && (cat.acceptance_deadline_hours != null && cat.acceptance_deadline_hours !== '') ? Number(cat.acceptance_deadline_hours) : null,
                max_confirm_acceptance_projects: cat.enable_max_confirm_projects && (cat.max_confirm_acceptance_projects != null && cat.max_confirm_acceptance_projects !== '') ? Number(cat.max_confirm_acceptance_projects) : null,
                max_applications_per_applicant: cat.enable_max_applications_per_applicant && (cat.max_applications_per_applicant != null && cat.max_applications_per_applicant !== '') ? Number(cat.max_applications_per_applicant) : null,
                team_size_restrictions: cat.application_mode === 'team_only' && !!cat.enable_team_size_restrictions,
                min_team_size: cat.application_mode === 'team_only' && cat.enable_team_size_restrictions && (cat.min_team_size !== '' && cat.min_team_size != null) ? Number(cat.min_team_size) : null,
                max_team_size: cat.application_mode === 'team_only' && cat.enable_team_size_restrictions && (cat.max_team_size !== '' && cat.max_team_size != null) ? Number(cat.max_team_size) : null,
            };
            const res = await authFetch(`/posts/uvt-categories/admin/${cat.id}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (res.ok) {
                const updated = await res.json();
                setUvtCategories(prev => prev.map(c => c.id === updated.id ? updated : c).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
                setManageSettingsDialog({ open: false, category: null });
                setSnackbar({ open: true, message: 'Call settings saved.', severity: 'success' });
            } else {
                const err = await res.json().catch(() => ({}));
                setSnackbar({ open: true, message: err.error || 'Failed to save settings.', severity: 'error' });
            }
        } catch (e) {
            setSnackbar({ open: true, message: 'Failed to save settings.', severity: 'error' });
        } finally {
            setManageSettingsSaving(false);
        }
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
            if (Array.isArray(industryData)) {
                industryData.forEach((ind) => {
                    indsDict[ind.id] = ind.label;
                });
            }
            setIndustryMap(indsDict);

            // Only set projects when response is OK and data is an array (admin and sub_admin both get full list)
            if (resPosts.ok && Array.isArray(data)) {
                setProjects(data);
                setFilteredProjects(data);
            } else {
                setProjects([]);
                setFilteredProjects([]);
                if (!resPosts.ok && data?.error) {
                    setSnackbar({ open: true, message: data.error || 'Failed to load projects.', severity: 'error' });
                }
            }
        } catch (error) {
            console.error("Error fetching projects:", error);
            setProjects([]);
            setFilteredProjects([]);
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
        setDeleteCodeSent(false);
        setDeleteCode('');
    };

    const handleSendDeleteCode = async () => {
        if (!deleteDialog.projectId) return;
        setDeleteLoading(true);
        try {
            const res = await authFetch(`/posts/${deleteDialog.projectId}/send-delete-code/`, { method: 'POST' });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                setDeleteCodeSent(true);
                setSnackbar({ open: true, message: data.detail || 'Code sent to your email.', severity: 'success' });
            } else {
                setSnackbar({ open: true, message: data.error || 'Failed to send code.', severity: 'error' });
            }
        } catch (e) {
            setSnackbar({ open: true, message: 'Failed to send code.', severity: 'error' });
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteDialog.projectId || !deleteCode.trim()) return;
        setDeleteLoading(true);
        try {
            const res = await authFetch(`/posts/${deleteDialog.projectId}/confirm-delete/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: deleteCode.trim() }),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                setSnackbar({ open: true, message: data.message || 'Post deleted.', severity: 'success' });
                setDeleteDialog({ open: false, projectId: null });
                setDeleteCodeSent(false);
                setDeleteCode('');
                fetchProjects();
            } else {
                setSnackbar({ open: true, message: data.error || 'Invalid code or delete failed.', severity: 'error' });
            }
        } catch (e) {
            setSnackbar({ open: true, message: 'Delete failed.', severity: 'error' });
        } finally {
            setDeleteLoading(false);
        }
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

    const downloadCsvFromEndpoint = async (endpoint, fallbackName, setLoadingState) => {
        setLoadingState(true);
        try {
            const res = await authFetch(endpoint, { method: 'GET' });
            if (!res.ok) {
                throw new Error('CSV export failed');
            }
            const blob = await res.blob();
            const contentDisposition = res.headers.get('content-disposition') || '';
            const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
            const filename = filenameMatch?.[1] || fallbackName;
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            setSnackbar({ open: true, message: `Downloaded ${filename}`, severity: 'success' });
        } catch (error) {
            console.error(error);
            setSnackbar({ open: true, message: 'CSV export failed.', severity: 'error' });
        } finally {
            setLoadingState(false);
        }
    };

    const handleChartFilter = (industryName) => {
        const matchingEntry = Object.entries(industryMap).find(([_, label]) => label === industryName);
        if (matchingEntry) {
            setIndustryFilter({ id: parseInt(matchingEntry[0]), label: matchingEntry[1] });
        }
    };

    const handleTabChange = (_, newValue) => {
        setActiveTab(newValue);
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
                        {isReadOnlyAdmin && (
                            <Typography component="span" variant="caption" sx={{ ml: 1, opacity: 0.9 }}>
                                (Read-only)
                            </Typography>
                        )}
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
                    <Tab icon={<CategoryIcon />} iconPosition="start" label="Calls" />
                    <Tab icon={<PeopleIcon />} iconPosition="start" label="Users" />
                    <Tab icon={<BusinessIcon />} iconPosition="start" label="Institutions" />
                    <Tab icon={<BarChart />} iconPosition="start" label="Logs" />
                    <Tab icon={<BugReportOutlinedIcon />} iconPosition="start" label="Reports" />
                    <Tab icon={<DescriptionOutlinedIcon />} iconPosition="start" label="Forms" />
                </Tabs>
            </AppBar>

            <Box p={4} pt={2}>
                {activeTab === 1 ? (
                    <Box>
                        <Typography variant="h5" fontWeight={600} sx={{ mb: 1.5 }}>Calls</Typography>
                        <Typography color="text.secondary" sx={{ mb: 3 }}>Manage the calls shown on the Calls page and monitor how many linked challenges are pending, published, or rejected under each one.</Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(4, minmax(0, 1fr))' }, gap: 2, mb: 3, maxWidth: 960 }}>
                            {[
                                { label: 'Calls', value: uvtCategories.length, tone: '#1976d2', bg: 'rgba(25,118,210,0.08)' },
                                { label: 'Linked challenges', value: callProjectsStats.total, tone: '#6a1b9a', bg: 'rgba(106,27,154,0.08)' },
                                { label: 'Pending challenges', value: callProjectsStats.pending, tone: '#ed6c02', bg: 'rgba(237,108,2,0.08)' },
                                { label: 'Published challenges', value: callProjectsStats.published, tone: '#2e7d32', bg: 'rgba(46,125,50,0.08)' },
                            ].map((item) => (
                                <Box key={item.label} sx={{ p: 2, borderRadius: 2, border: '1px solid rgba(0,0,0,0.08)', bgcolor: item.bg }}>
                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>{item.label}</Typography>
                                    <Typography variant="h5" fontWeight={700} sx={{ color: item.tone }}>{item.value}</Typography>
                                </Box>
                            ))}
                        </Box>
                        {!isReadOnlyAdmin && (
                            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                                <Button variant="contained" startIcon={<AddIcon />} onClick={() => setUvtCategoryDialog({ open: true, name: '', slug: '' })}>
                                    Add call
                                </Button>
                                <Button
                                    variant="outlined"
                                    onClick={() => downloadCsvFromEndpoint('/auth/exports/calls.csv', `calls_${Date.now()}.csv`, setCallsExportLoading)}
                                    disabled={callsExportLoading}
                                >
                                    {callsExportLoading ? 'Exporting...' : 'Export Calls CSV'}
                                </Button>
                            </Box>
                        )}
                        {isReadOnlyAdmin && (
                            <Box sx={{ mb: 2 }}>
                                <Button
                                    variant="outlined"
                                    onClick={() => downloadCsvFromEndpoint('/auth/exports/calls.csv', `calls_${Date.now()}.csv`, setCallsExportLoading)}
                                    disabled={callsExportLoading}
                                >
                                    {callsExportLoading ? 'Exporting...' : 'Export Calls CSV'}
                                </Button>
                            </Box>
                        )}
                        {uvtCategoriesLoading ? (
                            <CircularProgress />
                        ) : (
                            <List sx={{ bgcolor: 'background.paper', borderRadius: 2, maxWidth: 560 }}>
                                {[...uvtCategories].sort((a, b) => a.order - b.order).map((cat, index) => (
                                    <ListItem
                                        key={cat.id}
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            flexWrap: 'nowrap',
                                            gap: 2,
                                            py: 1.5,
                                        }}
                                    >
                                        <Box sx={{ minWidth: 0, flex: '1 1 auto' }}>
                                            {(() => {
                                                const stats = cat.slug === 'uncategorized'
                                                    ? (categoryProjectStats.uncategorized || { total: 0, published: 0, pending: 0, rejected: 0 })
                                                    : (categoryProjectStats[cat.id] || { total: 0, published: 0, pending: 0, rejected: 0 });
                                                return (
                                            <ListItemText
                                                primary={cat.name}
                                                secondary={`${cat.slug} • ${stats.total} challenge(s) • ${stats.published} published • ${stats.pending} pending • ${stats.rejected} rejected`}
                                            />
                                                );
                                            })()}
                                        </Box>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                onClick={() => setCategoryProjectsDialog({ open: true, category: cat })}
                                                sx={{ textTransform: 'none', flexShrink: 0 }}
                                            >
                                                View projects
                                            </Button>
                                            {!isReadOnlyAdmin && cat.slug !== 'uncategorized' && (
                                                <Button
                                                    size="small"
                                                    variant="outlined"
                                                    startIcon={<SettingsIcon fontSize="small" />}
                                                    onClick={() => handleOpenManageSettings(cat)}
                                                    sx={{ textTransform: 'none', flexShrink: 0 }}
                                                >
                                                    Manage
                                                </Button>
                                            )}
                                            {!isReadOnlyAdmin && (
                                                <>
                                                    {cat.slug !== 'uncategorized' && (
                                                        <IconButton size="small" onClick={() => setUvtCategoryEditDialog({ open: true, category: { id: cat.id, name: cat.name, slug: cat.slug } })} aria-label="Edit">
                                                            <EditOutlinedIcon fontSize="small" />
                                                        </IconButton>
                                                    )}
                                                    <IconButton size="small" onClick={() => handleReorderUvtCategory(index, 'up')} disabled={index === 0} aria-label="Move up">
                                                        <ArrowUpwardIcon fontSize="small" />
                                                    </IconButton>
                                                    <IconButton size="small" onClick={() => handleReorderUvtCategory(index, 'down')} disabled={index === uvtCategories.length - 1} aria-label="Move down">
                                                        <ArrowDownwardIcon fontSize="small" />
                                                    </IconButton>
                                                    {cat.slug !== 'uncategorized' && (
                                                        <IconButton size="small" color="error" onClick={() => handleDeleteUvtCategory(cat)} aria-label="Delete">
                                                            <DeleteOutlineIcon fontSize="small" />
                                                        </IconButton>
                                                    )}
                                                </>
                                            )}
                                        </Box>
                                    </ListItem>
                                ))}
                            </List>
                        )}
                        <Dialog open={uvtCategoryDialog.open} onClose={() => setUvtCategoryDialog({ ...uvtCategoryDialog, open: false })} maxWidth="xs" fullWidth>
                            <DialogTitle>New Call</DialogTitle>
                            <DialogContent>
                                <TextField fullWidth label="Name" value={uvtCategoryDialog.name} onChange={(e) => setUvtCategoryDialog({ ...uvtCategoryDialog, name: e.target.value })} sx={{ mt: 1 }} />
                                <TextField fullWidth label="Slug (optional)" value={uvtCategoryDialog.slug} onChange={(e) => setUvtCategoryDialog({ ...uvtCategoryDialog, slug: e.target.value })} placeholder="auto from name" sx={{ mt: 2 }} />
                            </DialogContent>
                            <DialogActions>
                                <Button onClick={() => setUvtCategoryDialog({ ...uvtCategoryDialog, open: false })}>Cancel</Button>
                                <Button variant="contained" onClick={handleCreateUvtCategory} disabled={uvtCategorySaving}>{uvtCategorySaving ? 'Creating...' : 'Create'}</Button>
                            </DialogActions>
                        </Dialog>

                        <Dialog open={uvtCategoryEditDialog.open} onClose={() => setUvtCategoryEditDialog({ open: false, category: null })} maxWidth="xs" fullWidth>
                            <DialogTitle>Edit Call</DialogTitle>
                            <DialogContent>
                                {uvtCategoryEditDialog.category && (
                                    <>
                                        <TextField
                                            fullWidth
                                            label="Name"
                                            value={uvtCategoryEditDialog.category.name}
                                            onChange={(e) => setUvtCategoryEditDialog({
                                                ...uvtCategoryEditDialog,
                                                category: { ...uvtCategoryEditDialog.category, name: e.target.value },
                                            })}
                                            sx={{ mt: 1 }}
                                        />
                                        <TextField
                                            fullWidth
                                            label="Slug"
                                            value={uvtCategoryEditDialog.category.slug}
                                            onChange={(e) => setUvtCategoryEditDialog({
                                                ...uvtCategoryEditDialog,
                                                category: { ...uvtCategoryEditDialog.category, slug: e.target.value },
                                            })}
                                            placeholder="e.g. my-category"
                                            sx={{ mt: 2 }}
                                        />
                                    </>
                                )}
                            </DialogContent>
                            <DialogActions>
                                <Button onClick={() => setUvtCategoryEditDialog({ open: false, category: null })}>Cancel</Button>
                                <Button variant="contained" onClick={handleUpdateUvtCategory} disabled={uvtCategorySaving || !uvtCategoryEditDialog.category?.name?.trim() || !uvtCategoryEditDialog.category?.slug?.trim()}>
                                    {uvtCategorySaving ? 'Saving...' : 'Save'}
                                </Button>
                            </DialogActions>
                        </Dialog>

                        {/* Manage Category Settings */}
                        <Dialog
                            open={manageSettingsDialog.open}
                            onClose={() => setManageSettingsDialog({ open: false, category: null })}
                            maxWidth="md"
                            fullWidth
                            PaperProps={{ sx: { minHeight: '70vh', maxHeight: '90vh' } }}
                        >
                            <DialogTitle>Manage Category Settings for {manageSettingsDialog.category?.name ?? '…'}</DialogTitle>
                            <DialogContent dividers sx={{ overflow: 'auto' }}>
                                {manageSettingsDialog.category && (
                                    <LocalizationProvider dateAdapter={AdapterDayjs}>
                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 0.5, minWidth: 0, maxWidth: '100%' }}>
                                            <Typography variant="subtitle2" color="primary">End date when adding post</Typography>
                                            <FormControlLabel
                                                control={
                                                    <Checkbox
                                                        checked={!!manageSettingsDialog.category.restrict_end_date}
                                                        onChange={(e) => handleManageSettingsChange('restrict_end_date', e.target.checked)}
                                                    />
                                                }
                                                label="Restrict end date (fixed, cannot be changed by user)"
                                            />
                                            {manageSettingsDialog.category.restrict_end_date && (
                                                <DatePicker
                                                    label="Fixed end date"
                                                    value={manageSettingsDialog.category.fixed_end_date ? dayjs(manageSettingsDialog.category.fixed_end_date) : null}
                                                    onChange={(d) => handleManageSettingsChange('fixed_end_date', d ? d.format('YYYY-MM-DD') : null)}
                                                    slotProps={{ textField: { fullWidth: true, size: 'small' } }}
                                                />
                                            )}

                                            <Typography variant="subtitle2" color="primary" sx={{ mt: 1 }}>Restrictions (read-only in Add project)</Typography>
                                            <FormControl fullWidth size="small">
                                                <InputLabel>Faculty (optional)</InputLabel>
                                                <Select
                                                    label="Faculty (optional)"
                                                    value={manageSettingsDialog.category.restriction_faculty || ''}
                                                    onChange={(e) => {
                                                        const val = e.target.value || '';
                                                        handleManageSettingsChange('restriction_faculty', val);
                                                        handleManageSettingsChange('restriction_study_type', '');
                                                        handleManageSettingsChange('restriction_specializations', []);
                                                        handleManageSettingsChange('restriction_study_years', []);
                                                    }}
                                                >
                                                    <MenuItem value="">— None —</MenuItem>
                                                    <MenuItem value={ALL_UVT_VALUE}>ALL UVT</MenuItem>
                                                    {FACULTY_KEYS.map((f) => (
                                                        <MenuItem key={f} value={f}>{getFacultyLabel(f) || f}</MenuItem>
                                                    ))}
                                                </Select>
                                            </FormControl>
                                            {manageSettingsDialog.category.restriction_faculty && manageSettingsDialog.category.restriction_faculty !== ALL_UVT_VALUE && (
                                                <>
                                                    <FormControl fullWidth size="small">
                                                        <InputLabel>Study type (optional)</InputLabel>
                                                        <Select
                                                            label="Study type (optional)"
                                                            value={manageSettingsDialog.category.restriction_study_type || ''}
                                                            onChange={(e) => {
                                                                handleManageSettingsChange('restriction_study_type', e.target.value || '');
                                                                handleManageSettingsChange('restriction_specializations', []);
                                                                handleManageSettingsChange('restriction_study_years', []);
                                                            }}
                                                        >
                                                            <MenuItem value="">— None —</MenuItem>
                                                            {Object.keys(UVT_FACULTY_STUDY_YEARS[manageSettingsDialog.category.restriction_faculty] || {}).map((st) => (
                                                                <MenuItem key={st} value={st}>{st}</MenuItem>
                                                            ))}
                                                        </Select>
                                                    </FormControl>
                                                    <FormControl fullWidth size="small">
                                                        <InputLabel>Specializations (optional)</InputLabel>
                                                        <Select
                                                            multiple
                                                            label="Specializations (optional)"
                                                            value={manageSettingsDialog.category.restriction_specializations || []}
                                                            onChange={(e) => handleManageSettingsChange('restriction_specializations', e.target.value)}
                                                            renderValue={(sel) => (sel || []).join(', ')}
                                                        >
                                                            {Object.keys(getSpecsForFacultyAndStudyType(manageSettingsDialog.category.restriction_faculty, manageSettingsDialog.category.restriction_study_type || null) || {}).map((spec) => (
                                                                <MenuItem key={spec} value={spec}>{spec}</MenuItem>
                                                            ))}
                                                        </Select>
                                                    </FormControl>
                                                    <FormControl fullWidth size="small">
                                                        <InputLabel>Study years (optional)</InputLabel>
                                                        <Select
                                                            multiple
                                                            label="Study years (optional)"
                                                            value={manageSettingsDialog.category.restriction_study_years || []}
                                                            onChange={(e) => handleManageSettingsChange('restriction_study_years', e.target.value)}
                                                            renderValue={(sel) => (sel || []).join(', ')}
                                                        >
                                                            {(getYearsForFacultyAndStudyType(manageSettingsDialog.category.restriction_faculty, manageSettingsDialog.category.restriction_study_type || null) || []).map((y) => (
                                                                <MenuItem key={y} value={y}>Year {y}</MenuItem>
                                                            ))}
                                                        </Select>
                                                    </FormControl>
                                                </>
                                            )}

                                            {manageSettingsDialog.category.restriction_faculty && manageSettingsDialog.category.restriction_faculty !== ALL_UVT_VALUE && (
                                                <FormControl component="fieldset" fullWidth sx={{ mt: 1 }}>
                                                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                                                        Do you want the rest of the restriction settings to be modifiable by the initiator?
                                                    </Typography>
                                                    <RadioGroup
                                                        row
                                                        value={manageSettingsDialog.category.allow_initiator_modify_restrictions !== false ? 'yes' : 'no'}
                                                        onChange={(e) => handleManageSettingsChange('allow_initiator_modify_restrictions', e.target.value === 'yes')}
                                                    >
                                                        <FormControlLabel value="yes" control={<Radio />} label="Yes" />
                                                        <FormControlLabel value="no" control={<Radio />} label="No" />
                                                    </RadioGroup>
                                                </FormControl>
                                            )}

                                            <Typography variant="subtitle2" color="primary" sx={{ mt: 1 }}>Application</Typography>
                                            <FormControl component="fieldset">
                                                <RadioGroup
                                                    row
                                                    value={manageSettingsDialog.category.application_mode || 'both'}
                                                    onChange={(e) => {
                                                        const nextMode = e.target.value;
                                                        handleManageSettingsChange('application_mode', nextMode);
                                                        if (nextMode !== 'team_only') {
                                                            handleManageSettingsChange('enable_team_size_restrictions', false);
                                                            handleManageSettingsChange('min_team_size', '');
                                                            handleManageSettingsChange('max_team_size', '');
                                                        }
                                                    }}
                                                >
                                                    <FormControlLabel value="both" control={<Radio />} label="Both (individual and team)" />
                                                    <FormControlLabel value="individual_only" control={<Radio />} label="Individual only" />
                                                    <FormControlLabel value="team_only" control={<Radio />} label="Team only" />
                                                </RadioGroup>
                                            </FormControl>

                                            <FormControl component="fieldset" sx={{ mt: 1 }}>
                                                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                                                    Submission policy inside this call
                                                </Typography>
                                                <RadioGroup
                                                    value={manageSettingsDialog.category.submission_policy || 'multiple_single_acceptance'}
                                                    onChange={(e) => handleManageSettingsChange('submission_policy', e.target.value)}
                                                >
                                                    <FormControlLabel value="unique_submissions" control={<Radio />} label="Unique submissions under the call" />
                                                    <FormControlLabel value="multiple_single_acceptance" control={<Radio />} label="Multiple submissions with single acceptance" />
                                                    <FormControlLabel value="multiple_multiple_acceptance" control={<Radio />} label="Multiple submissions with multiple acceptance" />
                                                </RadioGroup>
                                            </FormControl>

                                            {manageSettingsDialog.category.application_mode === 'team_only' && (
                                                <>
                                                    <Typography variant="subtitle2" color="primary" sx={{ mt: 2 }}>Team size for applications</Typography>
                                                    <FormControlLabel
                                                        control={
                                                            <Switch
                                                                checked={!!manageSettingsDialog.category.enable_team_size_restrictions}
                                                                onChange={(e) => handleManageSettingsChange('enable_team_size_restrictions', e.target.checked)}
                                                                color="primary"
                                                            />
                                                        }
                                                        label="Restrict team size (min/max members to apply as team)"
                                                        sx={{ display: 'block', mt: 0.5 }}
                                                    />
                                                </>
                                            )}
                                            {manageSettingsDialog.category.application_mode === 'team_only' && manageSettingsDialog.category.enable_team_size_restrictions && (
                                                <Box sx={{ pl: 4, mt: 0.5, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-start' }}>
                                                    <TextField
                                                        size="small"
                                                        type="number"
                                                        inputProps={{ min: 2, step: 1 }}
                                                        label="Min team size"
                                                        placeholder="e.g. 3"
                                                        value={manageSettingsDialog.category.min_team_size ?? ''}
                                                        onChange={(e) => handleManageSettingsChange('min_team_size', e.target.value === '' ? '' : e.target.value)}
                                                        sx={{ maxWidth: 140, '& .MuiInputBase-root': { fontSize: '0.875rem' } }}
                                                        helperText="Minimum members in a team to apply"
                                                    />
                                                    <TextField
                                                        size="small"
                                                        type="number"
                                                        inputProps={{ min: 2, step: 1 }}
                                                        label="Max team size"
                                                        placeholder="e.g. 6"
                                                        value={manageSettingsDialog.category.max_team_size ?? ''}
                                                        onChange={(e) => handleManageSettingsChange('max_team_size', e.target.value === '' ? '' : e.target.value)}
                                                        sx={{ maxWidth: 140, '& .MuiInputBase-root': { fontSize: '0.875rem' } }}
                                                        helperText="Maximum members in a team to apply (must be > min)"
                                                    />
                                                </Box>
                                            )}

                                            <Typography variant="subtitle2" color="primary" sx={{ mt: 2 }}>Allow apply by email (e.g. recontractare/restanta)</Typography>
                                            <TextField
                                                fullWidth
                                                size="small"
                                                multiline
                                                minRows={2}
                                                placeholder="One email per line. These users can apply regardless of faculty/specialization/year."
                                                value={manageSettingsDialog.category.allowed_apply_emails_text ?? ''}
                                                onChange={(e) => handleManageSettingsChange('allowed_apply_emails_text', e.target.value ?? '')}
                                                sx={{ mt: 0.5 }}
                                            />

                                            <Typography variant="subtitle2" color="primary" sx={{ mt: 2 }}>Acceptance flow (per category)</Typography>
                                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>Enable only for categories where you want these restrictions.</Typography>

                                            <FormControlLabel
                                                control={
                                                    <Switch
                                                        checked={!!manageSettingsDialog.category.enable_acceptance_deadline}
                                                        onChange={(e) => handleManageSettingsChange('enable_acceptance_deadline', e.target.checked)}
                                                        color="primary"
                                                    />
                                                }
                                                label="Limit time to confirm acceptance (hours)"
                                                sx={{ display: 'block', mt: 0.5 }}
                                            />
                                            {manageSettingsDialog.category.enable_acceptance_deadline && (
                                                <TextField
                                                    fullWidth
                                                    size="small"
                                                    type="number"
                                                    inputProps={{ min: 1, step: 1 }}
                                                    label="Hours to confirm (after being accepted)"
                                                    placeholder="e.g. 48"
                                                    value={manageSettingsDialog.category.acceptance_deadline_hours ?? ''}
                                                    onChange={(e) => handleManageSettingsChange('acceptance_deadline_hours', e.target.value === '' ? '' : e.target.value)}
                                                    sx={{ mt: 0.5, pl: 4, maxWidth: '88%', '& .MuiInputBase-root': { fontSize: '0.875rem' }, '& .MuiFormHelperText-root': { fontSize: '0.7rem' } }}
                                                    helperText="Applicant has this many hours to confirm or refuse the offer."
                                                />
                                            )}

                                            {manageSettingsDialog.category.submission_policy !== 'unique_submissions' && (
                                                <FormControlLabel
                                                    control={
                                                        <Switch
                                                            checked={!!manageSettingsDialog.category.enable_max_confirm_projects}
                                                            onChange={(e) => handleManageSettingsChange('enable_max_confirm_projects', e.target.checked)}
                                                            color="primary"
                                                        />
                                                    }
                                                    label="Limit how many projects can be confirmed"
                                                    sx={{ display: 'block', mt: 1.5 }}
                                                />
                                            )}
                                            {manageSettingsDialog.category.submission_policy !== 'unique_submissions' && manageSettingsDialog.category.enable_max_confirm_projects && (
                                                <TextField
                                                    fullWidth
                                                    size="small"
                                                    type="number"
                                                    inputProps={{ min: 1, step: 1 }}
                                                    label="Max projects to confirm (e.g. 2)"
                                                    placeholder="e.g. 2"
                                                    value={manageSettingsDialog.category.max_confirm_acceptance_projects ?? ''}
                                                    onChange={(e) => handleManageSettingsChange('max_confirm_acceptance_projects', e.target.value === '' ? '' : e.target.value)}
                                                    sx={{ mt: 0.5, pl: 4, maxWidth: '88%', '& .MuiInputBase-root': { fontSize: '0.875rem' }, '& .MuiFormHelperText-root': { fontSize: '0.7rem' } }}
                                                    helperText="Other accepted applications become withdrawn when limit is reached."
                                                />
                                            )}

                                            <FormControlLabel
                                                control={
                                                    <Switch
                                                        checked={!!manageSettingsDialog.category.enable_max_applications_per_applicant}
                                                        onChange={(e) => handleManageSettingsChange('enable_max_applications_per_applicant', e.target.checked)}
                                                        color="primary"
                                                    />
                                                }
                                                label="Limit max applications per applicant"
                                                sx={{ display: 'block', mt: 1.5 }}
                                            />
                                            {manageSettingsDialog.category.enable_max_applications_per_applicant && (
                                                <TextField
                                                    fullWidth
                                                    size="small"
                                                    type="number"
                                                    inputProps={{ min: 1, step: 1 }}
                                                    label="Max applications in this category"
                                                    placeholder="e.g. 5"
                                                    value={manageSettingsDialog.category.max_applications_per_applicant ?? ''}
                                                    onChange={(e) => handleManageSettingsChange('max_applications_per_applicant', e.target.value === '' ? '' : e.target.value)}
                                                    sx={{ mt: 0.5, pl: 4, maxWidth: '88%', '& .MuiInputBase-root': { fontSize: '0.875rem' }, '& .MuiFormHelperText-root': { fontSize: '0.7rem' } }}
                                                    helperText="Max number of projects an applicant/team can apply to in this category."
                                                />
                                            )}

                                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>
                                                Siglele pe /uvt-projects sunt alocate automat: fără restricție → uvt.png, restricție la o facultate → sigla acelei facultăți (din src/Assets/faculty-logos).
                                            </Typography>
                                        </Box>
                                    </LocalizationProvider>
                                )}
                            </DialogContent>
                            <DialogActions>
                                <Button onClick={() => setManageSettingsDialog({ open: false, category: null })}>Cancel</Button>
                                <Button variant="contained" onClick={handleSaveManageSettings} disabled={manageSettingsSaving}>
                                    {manageSettingsSaving ? 'Saving...' : 'Save'}
                                </Button>
                            </DialogActions>
                        </Dialog>

                        {/* Dialog: approved projects in selected category */}
                        <Dialog
                            open={categoryProjectsDialog.open}
                            onClose={() => setCategoryProjectsDialog({ open: false, category: null })}
                            maxWidth="sm"
                            fullWidth
                            PaperProps={{ sx: { borderRadius: 2 } }}
                        >
                            <DialogTitle>
                                Approved projects in {categoryProjectsDialog.category?.name ?? 'category'}
                            </DialogTitle>
                            <DialogContent dividers>
                                {(() => {
                                    const cat = categoryProjectsDialog.category;
                                    const list = cat ? getProjectsForCategory(cat) : [];
                                    if (list.length === 0) {
                                        return (
                                            <Typography color="text.secondary">No approved projects in this category.</Typography>
                                        );
                                    }
                                    return (
                                        <List disablePadding>
                                            {list.map((project) => (
                                                <ListItem
                                                    key={project.id}
                                                    alignItems="flex-start"
                                                    sx={{
                                                        border: '1px solid',
                                                        borderColor: 'divider',
                                                        borderRadius: 1,
                                                        mb: 1,
                                                        flexDirection: 'column',
                                                        alignItems: 'stretch',
                                                    }}
                                                >
                                                    <Typography variant="subtitle1" fontWeight={600}>
                                                        {project.nume}
                                                    </Typography>
                                                    <Typography variant="body2" color="text.secondary">
                                                        {getIndustryLabel(project.industrie)} • {project.data_inceput} – {project.data_final} • Team {project.nr_de_utilizatori}/{project.nr_max_de_utilizatori}
                                                    </Typography>
                                                    {project.numePrenume && (
                                                        <Typography variant="caption" color="text.secondary" display="block">
                                                            By {project.numePrenume}
                                                        </Typography>
                                                    )}
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        sx={{ mt: 1, alignSelf: 'flex-start', textTransform: 'none' }}
                                                        onClick={() => {
                                                            setCategoryProjectsDialog({ open: false, category: null });
                                                            setSelectedProject(project);
                                                        }}
                                                    >
                                                        View full details
                                                    </Button>
                                                </ListItem>
                                            ))}
                                        </List>
                                    );
                                })()}
                            </DialogContent>
                            <DialogActions>
                                <Button onClick={() => setCategoryProjectsDialog({ open: false, category: null })}>Close</Button>
                            </DialogActions>
                        </Dialog>

                        <ProjectDetailsDialog
                            selectedProject={selectedProject}
                            handleCloseDetails={() => setSelectedProject(null)}
                            handleOpenDetails={setSelectedProject}
                            isReadOnlyAdmin={isReadOnlyAdmin}
                        />
                    </Box>
                ) : activeTab === 2 ? (
                    <Box>
                        <Tabs
                            value={usersSubTab}
                            onChange={(e, v) => setUsersSubTab(v)}
                            sx={{ borderBottom: 1, borderColor: 'divider', mb: 2, minHeight: 40 }}
                        >
                            <Tab label="All users" id="users-tab-0" aria-controls="users-panel-0" />
                            <Tab label="Team statistics" id="users-tab-1" aria-controls="users-panel-1" />
                        </Tabs>
                        {usersSubTab === 0 && (
                            <UsersManagement isReadOnlyAdmin={isReadOnlyAdmin} highlightUserId={location.state?.highlightUserId} />
                        )}
                        {usersSubTab === 1 && <TeamsStatsView />}
                    </Box>
                ) : activeTab === 3 ? (
                    <InstitutionsManagement isReadOnlyAdmin={isReadOnlyAdmin} />
                ) : activeTab === 4 ? (
                    <LogsView />
                ) : activeTab === 5 ? (
                    <ReportsManagement isReadOnlyAdmin={isReadOnlyAdmin} />
                ) : activeTab === 6 ? (
                    <FormTemplatesManagement isReadOnlyAdmin={isReadOnlyAdmin} />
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
                            isReadOnlyAdmin={isReadOnlyAdmin}
                        />

                        <Box mb={2}>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                                <Button variant="outlined" onClick={exportToPDF}>Export as PDF</Button>
                                <Button
                                    variant="outlined"
                                    onClick={() => downloadCsvFromEndpoint('/auth/exports/projects.csv', `projects_${Date.now()}.csv`, setProjectsExportLoading)}
                                    disabled={projectsExportLoading}
                                >
                                    {projectsExportLoading ? 'Exporting...' : 'Export Projects CSV'}
                                </Button>
                            </Box>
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
                                    onEditProject={setProjectToEdit}
                                    getIndustryLabel={getIndustryLabel}
                                    pinnedProjects={pinnedProjects}
                                    togglePinProject={togglePinProject}
                                    isReadOnlyAdmin={isReadOnlyAdmin}
                                    canSelectProject={(project) => !hasParentCall(project)}
                                    canModerateProject={(project) => !hasParentCall(project)}
                                />

                            </Box>
                        )}

                        <ProjectDetailsDialog
                            selectedProject={selectedProject}
                            handleCloseDetails={() => setSelectedProject(null)}
                            handleOpenDetails={setSelectedProject}
                            isReadOnlyAdmin={isReadOnlyAdmin}
                        />
                    </>
                )}

                <Snackbar
                    open={snackbar.open}
                    autoHideDuration={4000}
                    onClose={() => setSnackbar({ ...snackbar, open: false })}
                >
                    <Alert severity={snackbar.severity}>{snackbar.message}</Alert>
                </Snackbar>

                {!isReadOnlyAdmin && activeTab === 0 && (
                    <Dialog open={deleteDialog.open} onClose={() => { setDeleteDialog({ open: false, projectId: null }); setDeleteCodeSent(false); setDeleteCode(''); }}>
                            <DialogTitle>Delete project</DialogTitle>
                            <DialogContent>
                                {!deleteCodeSent ? (
                                    <>
                                        <Typography sx={{ mb: 2 }}>A confirmation code will be sent to your email. Click the button below to receive it.</Typography>
                                        <Button variant="contained" onClick={handleSendDeleteCode} disabled={deleteLoading}>
                                            {deleteLoading ? 'Sending...' : 'Send code to my email'}
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Typography sx={{ mb: 2 }}>Enter the 6-digit code sent to your email:</Typography>
                                        <TextField
                                            fullWidth
                                            label="Confirmation code"
                                            value={deleteCode}
                                            onChange={(e) => setDeleteCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                            inputProps={{ maxLength: 6 }}
                                        />
                                    </>
                                )}
                            </DialogContent>
                            <DialogActions>
                                <Button onClick={() => { setDeleteDialog({ open: false, projectId: null }); setDeleteCodeSent(false); setDeleteCode(''); }}>Cancel</Button>
                                {deleteCodeSent && (
                                    <Button color="error" variant="contained" onClick={handleConfirmDelete} disabled={deleteLoading || deleteCode.length !== 6}>
                                        {deleteLoading ? 'Deleting...' : 'Confirm delete'}
                                    </Button>
                                )}
                            </DialogActions>
                        </Dialog>
                )}

                {/* Admin edit project (silent – no notifications) */}
                <Dialog
                    open={!!projectToEdit}
                    onClose={() => setProjectToEdit(null)}
                    fullWidth
                    maxWidth={false}
                    PaperProps={{
                        sx: {
                            width: { xs: '100vw', sm: '1000px' },
                            height: { xs: '100vh', sm: '650px' },
                            borderRadius: { xs: 0, sm: 3 },
                            background: 'linear-gradient(135deg, rgba(10, 15, 30, 0.97) 0%, rgba(15, 23, 42, 0.97) 100%)',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            boxShadow: '0 8px 32px 0 rgba(10, 15, 30, 0.37)',
                        },
                    }}
                >
                    {projectToEdit && (
                        <>
                            <IconButton
                                onClick={() => setProjectToEdit(null)}
                                sx={{
                                    position: 'absolute',
                                    top: { xs: 38, sm: 8 },
                                    right: 24,
                                    bgcolor: '#b91c1c',
                                    color: 'white',
                                    padding: '4px',
                                    minWidth: '28px',
                                    width: '32px',
                                    height: '32px',
                                    zIndex: 1000,
                                    '&:hover': { bgcolor: '#991b1b' },
                                }}
                            >
                                <CloseIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                            <Box
                                sx={{
                                    color: 'white',
                                    '& .MuiTypography-root': { color: 'white' },
                                    '& .MuiFormLabel-root': { color: 'rgba(255,255,255,0.9)' },
                                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.9)' },
                                    '& .MuiInputBase-input': { color: 'white' },
                                    '& .MuiInputBase-input::placeholder': { opacity: 0.6, color: 'white' },
                                    '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' },
                                    '& label': { color: 'rgba(255,255,255,0.9)' },
                                    '& label.Mui-focused': { color: 'rgba(255,255,255,0.9)' },
                                    '& .MuiChip-label': { color: 'white' },
                                    '& .MuiListItemText-primary': { color: 'white' },
                                    '& .MuiListItemText-secondary': { color: 'rgba(255,255,255,0.8)' },
                                    '& .MuiButton-root': { color: 'white' },
                                    '& .MuiButton-outlined': { borderColor: 'rgba(255,255,255,0.5)', color: 'white' },
                                }}
                            >
                                <EditProjectWizard
                                    project={projectToEdit}
                                    onClose={() => setProjectToEdit(null)}
                                    onUpdateSuccess={(updated) => {
                                        setProjectToEdit(null);
                                        fetchProjects();
                                        setSnackbar({ open: true, message: 'Project updated (no notifications sent).', severity: 'success' });
                                    }}
                                    silentEdit
                                />
                            </Box>
                        </>
                    )}
                </Dialog>
            </Box>
        </Box>
    );
}
