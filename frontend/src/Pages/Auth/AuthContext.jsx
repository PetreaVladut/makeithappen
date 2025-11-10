import { createContext, useState, useEffect } from 'react';
import {API_BASE} from "./Utilities/contants.js";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('access') || null);

    useEffect(() => {
        if (token) {
            fetchUserProfile();
        }
    }, [token]);

    const setAuthFromSocial = ({ access, refresh, user }) => {
        setToken(access);
        setUser(user);
        localStorage.setItem('access', access);
        if (refresh) localStorage.setItem('refresh', refresh); // optional
    };


    const fetchUserProfile = async () => {
        try {
            const response = await fetch(API_BASE + '/auth/me/', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setUser(data);
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
        }
    };

    const login = async (credentials) => {
        const response = await fetch(API_BASE + '/auth/login/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials)
        });
        const data = await response.json();
        if (response.ok) {
            setToken(data.access);
            localStorage.setItem('access', data.access);
            setUser(data.user);
        }
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('access');
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, setAuthFromSocial }}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;