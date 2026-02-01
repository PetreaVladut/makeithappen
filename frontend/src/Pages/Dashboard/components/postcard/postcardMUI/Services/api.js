// src/api/posts.js
import axios from "axios";

// Fetch industry options
export const fetchIndustries = async () => {
    const res = await fetch("/api/posts/industries/");
    if (!res.ok) {
        throw new Error("Failed to fetch industries");
    }
    return await res.json();
};

// Get current user info
export const fetchUserInfo = async () => {
    const token = localStorage.getItem("accessToken");
    const res = await axios.get("/api/auth/me/", {
        headers: { Authorization: `Bearer ${token}` }
    });
    return res.data;
};

// Create a new post
export const createPost = async (payload) => {
    const token = localStorage.getItem("accessToken");

    const isFormData = payload instanceof FormData;

    const res = await axios.post("/api/posts/create/", payload, {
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
export const updatePost = async (postId, payload) => {
    const token = localStorage.getItem("accessToken");

    const isFormData = payload instanceof FormData;

    // Use PUT request for updates
    // Note: If using FormData with PUT in Django/DRF, sometimes it's tricky. 
    // Usually standard multipart/form-data works fine with DRF if Parsers are set right.
    const res = await axios.put(`/api/posts/update/${postId}/`, payload, {
        headers: {
            Authorization: `Bearer ${token}`,
            ...(isFormData ? {} : { "Content-Type": "application/json" }), // Let axios handle FormData content-type (boundary)
        },
    });

    return res.data;
};

// Fetch list of initiators (for delegate role to post on behalf of)
export const fetchInitiators = async () => {
    const token = localStorage.getItem("accessToken");
    const res = await axios.get("/api/auth/initiators/", {
        headers: { Authorization: `Bearer ${token}` }
    });
    return res.data;
};

// Fetch UVT project categories (for UVT collective project form)
export const fetchUvtCategories = async () => {
    const token = localStorage.getItem("accessToken");
    const res = await fetch("/api/posts/uvt-categories/", {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Failed to fetch UVT categories");
    return await res.json();
};