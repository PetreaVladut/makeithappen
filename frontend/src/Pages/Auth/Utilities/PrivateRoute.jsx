import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { authFetch } from './authFetch.jsx';

export default function PrivateRoute({ children }) {
    const [isValid, setIsValid] = useState(null);

    useEffect(() => {
        const accessToken = localStorage.getItem('accessToken');
        const refreshToken = localStorage.getItem('refreshToken');

        if (!accessToken || !refreshToken) {
            localStorage.clear();
            localStorage.clear();
            setIsValid(false);
            return;
        }

        const verify = async () => {
            try {
                const res = await authFetch('/auth/me/', { method: 'GET' });
                setIsValid(res.ok);
            } catch {
                setIsValid(false);
            }
        };

        verify();
    }, []);

    // if (isValid === null) return null; // or return a loader
    if (isValid === false) return <Navigate to="/login" replace />;
    return children;
}
