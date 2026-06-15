// src/api/posts.js
import axios from "axios";
import { API_BASE } from "../../../../../Auth/Utilities/contants.js";

// Fetch industry options
export const fetchIndustries = async () => {
    const res = await fetch(`${API_BASE}/posts/industries/`);
    if (!res.ok) {
        throw new Error("Failed to fetch industries");
    }
    return await res.json();
};

// Get current user info
export const fetchUserInfo = async () => {
    const token = localStorage.getItem("accessToken");
    const res = await axios.get(`${API_BASE}/auth/me/`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return res.data;
};

// Create a new post
export const createPost = async (payload) => {
    const token = localStorage.getItem("accessToken");

    const isFormData = payload instanceof FormData;

    const res = await axios.post(`${API_BASE}/posts/create/`, payload, {
        headers: {
            Authorization: `Bearer ${token}`,
            ...(isFormData
                ? { headers: { "Content-Type": "multipart/form-data" } }
                : { headers: { "Content-Type": "application/json" } }),
        },
    });

    return res.data;
};

// Update an existing post
// options.skipNotifications: if true, backend will not notify owner or participants (admin silent edit)
export const updatePost = async (postId, payload, options = {}) => {
    const token = localStorage.getItem("accessToken");

    const isFormData = payload instanceof FormData;
    const query = options.skipNotifications ? "?skip_notifications=true" : "";
    const url = `${API_BASE}/posts/update/${postId}/${query}`;

    const res = await axios.put(url, payload, {
        headers: {
            Authorization: `Bearer ${token}`,
            ...(isFormData ? {} : { "Content-Type": "application/json" }), // Let axios handle FormData content-type (boundary)
        },
    });

    return res.data;
};

// Call owner (or admin) edits a submitted challenge and sends it back to the challenger for revision.
export const requestPostRevision = async (postId, payload) => {
    const token = localStorage.getItem("accessToken");
    const isFormData = payload instanceof FormData;
    const url = `${API_BASE}/posts/${postId}/request-revision/`;

    const res = await axios.put(url, payload, {
        headers: {
            Authorization: `Bearer ${token}`,
            ...(isFormData ? {} : { "Content-Type": "application/json" }),
        },
    });

    return res.data;
};

// Fetch list of initiators (for delegate role to post on behalf of)
export const fetchInitiators = async () => {
    const token = localStorage.getItem("accessToken");
    const res = await axios.get(`${API_BASE}/auth/initiators/`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return res.data;
};

// Fetch UVT project categories (for UVT collective project form)
export const fetchUvtCategories = async () => {
    const token = localStorage.getItem("accessToken");
    const res = await fetch(`${API_BASE}/posts/uvt-categories/`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Failed to fetch UVT categories");
    return await res.json();
};