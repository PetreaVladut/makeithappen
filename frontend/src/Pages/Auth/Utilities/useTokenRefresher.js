// utils/useTokenRefresher.js
import { useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import { API_BASE } from './contants.js';

export function useTokenRefresher() {
    useEffect(() => {
        console.log("[TokenRefresher] checking...");

        const interval = setInterval(() => {
            const accessToken = localStorage.getItem('accessToken');
            const refreshToken = localStorage.getItem('refreshToken');

            if (!accessToken || !refreshToken) return;

            try {
                const { exp } = jwtDecode(accessToken);
                const now = Math.floor(Date.now() / 1000);

                // If token expires in < 60 seconds
                if (exp - now < 60) {
                    fetch(`${API_BASE}/auth/refresh/`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ refresh: refreshToken }),
                    })
                        .then(res => res.ok ? res.json() : Promise.reject())
                        .then(data => {
                            localStorage.setItem('accessToken', data.access);
                            if (data.refresh) {
                                localStorage.setItem('refreshToken', data.refresh);
                            }
                        })
                        .catch(() => {
                            localStorage.clear();
                            window.location.href = '/login';
                        });
                }
            } catch {
                // Invalid token
                localStorage.clear();
                window.location.href = '/login';
            }
        }, 30 * 1000); // every 30 seconds

        return () => clearInterval(interval);
    }, []);
}
