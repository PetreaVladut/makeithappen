import {API_BASE} from "./contants.js";

export async function authFetch(endpoint, options = {}) {
    let accessToken = localStorage.getItem('accessToken') || localStorage.getItem('accessToken');
    let refreshToken = localStorage.getItem('refreshToken') || localStorage.getItem('refreshToken');
    const usingLocalStorage = localStorage.getItem('accessToken') !== null;

    if (!accessToken || !refreshToken) {
        localStorage.clear();
        localStorage.clear();
        window.location.href = '/login';
        throw new Error('Missing token');
    }

    options.headers = {
        ...options.headers,
        Authorization: `Bearer ${accessToken}`,
    };
    if (!(options.body instanceof FormData)) {
        options.headers['Content-Type'] = 'application/json';
    }

    let response = await fetch(`${API_BASE}${endpoint}`, options);

    if (response.status === 401) {
        const refreshRes = await fetch(`${API_BASE}/auth/refresh/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh: refreshToken }),
        });

        if (refreshRes.ok) {
            const data = await refreshRes.json();
            accessToken = data.access;
            refreshToken = data.refresh || refreshToken; // ✅ ROTATED token

            if (usingLocalStorage) {
                localStorage.setItem('accessToken', accessToken);
                localStorage.setItem('refreshToken', refreshToken);
            } else {
                localStorage.setItem('accessToken', accessToken);
                localStorage.setItem('refreshToken', refreshToken);
            }

            options.headers.Authorization = `Bearer ${accessToken}`;
            response = await fetch(`${API_BASE}${endpoint}`, options);
        } else {
            localStorage.clear();
            localStorage.clear();
            window.location.href = '/login';
            throw new Error('Session expired');
        }
    }

    return response;
}
