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