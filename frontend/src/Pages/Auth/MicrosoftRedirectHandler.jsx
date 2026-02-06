// src/context/MicrosoftRedirectHandler.jsx

import { useEffect, useContext } from 'react';
import { useMsal } from '@azure/msal-react';
import { useNavigate } from 'react-router-dom';
import { loginRequest } from './authConfig.js';
import AuthContext from './AuthContext.jsx';
import { API_BASE } from './Utilities/contants.js';

const MicrosoftRedirectHandler = () => {
    const { instance } = useMsal();
    const navigate = useNavigate();
    const { setAuthFromSocial } = useContext(AuthContext);

    useEffect(() => {
        instance.handleRedirectPromise()
            .then(async (response) => {
                const account = response?.account || instance.getAllAccounts()[0];
                if (!account) return;

                instance.setActiveAccount(account);

                const tokenResponse = await instance.acquireTokenSilent({
                    ...loginRequest,
                    account,
                });

                const idToken = tokenResponse.idToken;

                const backendResponse = await fetch(`${API_BASE}/auth/microsoft-login/`, {

                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ token: idToken }),
                });

                const data = await backendResponse.json();

                if (backendResponse.ok) {
                    // Store tokens in localStorage or localStorage
                    localStorage.setItem('accessToken', data.access);
                    localStorage.setItem('refreshToken', data.refresh);

                    setAuthFromSocial(data);
                    navigate('/dashboard');
                }
                else {
                    console.error('Microsoft login failed:', data);
                }
            })
            .catch((err) => {
                console.error('MSAL redirect error:', err);
            });
    }, [instance, navigate, setAuthFromSocial]);

    return <div>Redirecting...</div>;
};

export default MicrosoftRedirectHandler;
