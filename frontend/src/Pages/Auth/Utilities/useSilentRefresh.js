import { useEffect } from 'react';
import { API_BASE } from './contants.js';

const REFRESH_INTERVAL = 12 * 60 * 1000; // 12 minutes in milliseconds

export function useSilentRefresh() {
    useEffect(() => {
        const interval = setInterval(async () => {
            const refreshToken = localStorage.getItem('refreshToken') || localStorage.getItem('refreshToken');
            const usingLocalStorage = localStorage.getItem('refreshToken') !== null;

            if (!refreshToken) return;

            try {
                const res = await fetch(`${API_BASE}/auth/refresh/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ refresh: refreshToken }),
                });

                if (res.ok) {
                    const data = await res.json();
                    const accessToken = data.access;
                    const newRefreshToken = data.refresh || refreshToken;

                    if (usingLocalStorage) {
                        localStorage.setItem('accessToken', accessToken);
                        localStorage.setItem('refreshToken', newRefreshToken);
                    } else {
                        localStorage.setItem('accessToken', accessToken);
                        localStorage.setItem('refreshToken', newRefreshToken);
                    }
                } else {
                    console.warn("Failed silent refresh", await res.json());
                }
            } catch (error) {
                console.error("Silent refresh error:", error);
            }
        }, REFRESH_INTERVAL);

        return () => clearInterval(interval); // cleanup on unmount
    }, []);
}
