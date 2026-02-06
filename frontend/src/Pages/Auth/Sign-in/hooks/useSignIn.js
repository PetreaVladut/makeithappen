// 📁 src/auth/Sign-in/hooks/useSignIn.js
import { useState, useEffect } from 'react';
import { useMsal } from '@azure/msal-react';
import keycloak from '../../Utilities/keycloak.js';
import { loginRequest } from '../../authConfig.js';
import { API_BASE } from '../../Utilities/contants.js';

export default function useSignIn(navigate) {
    const [username, setUsername] = useState(() => localStorage.getItem('rememberedUsername') || '');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(() => localStorage.getItem('rememberedUsername') !== null);
    const [fieldErrors, setFieldErrors] = useState({ username: '', password: '' });
    const [alert, setAlert] = useState(null);
    const [loading, setLoading] = useState(false);
    const [loadingUVT, setLoadingUVT] = useState(false);
    const [loadingGoogle, setLoadingGoogle] = useState(false);
    const [loadingMicrosoft, setLoadingMicrosoft] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showForgot, setShowForgot] = useState(false);
    const [showCaptcha, setShowCaptcha] = useState(false);
    const [recaptchaValue, setRecaptchaValue] = useState(null);
    const { instance, accounts } = useMsal();

    useEffect(() => {
        const activeAccount = instance.getActiveAccount();
        if (activeAccount || accounts.length > 0) {
            navigate('/dashboard');
        }
    }, [accounts, instance, navigate]);

    useEffect(() => {
        setFieldErrors({
            username: username && username.length < 3 ? 'Username must be at least 3 characters.' : '',
            password: password && password.length < 6 ? 'Password must be at least 6 characters.' : ''
        });
    }, [username, password]);

    useEffect(() => {
        const token = localStorage.getItem('accessToken');
        const refreshToken = localStorage.getItem('refreshToken');
        if (token && refreshToken) {
            navigate('/dashboard');
        }
    }, [navigate]);

    const validateInputs = () => username && password && !fieldErrors.username && !fieldErrors.password;

    const clearRememberedLogin = () => {
        localStorage.removeItem('rememberedUsername');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        setRememberMe(false);
        setUsername('');
    };

    const handleSubmit = async e => {
        e.preventDefault();
        setAlert(null);
        if (!validateInputs()) return;
        if (showCaptcha && !recaptchaValue) {
            setAlert({ message: 'Please complete reCAPTCHA.', severity: 'warning' });
            return;
        }
        await triggerLogin();
    };

    const triggerLogin = async () => {
        setLoading(true);
        try {
            const payload = { username, password };
            if (showCaptcha && recaptchaValue) payload.recaptcha = recaptchaValue;
            const response = await fetch(`${API_BASE}/auth/login/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();
            if (data.captcha_required) {
                setShowCaptcha(true);
                setAlert({ message: data.error || 'Too many attempts. Complete CAPTCHA.', severity: 'warning' });
                return;
            }
            if (response.status === 401) {
                setAlert({ message: data.detail || 'Invalid username or password.', severity: 'error' });
                return;
            }
            if (!response.ok) {
                setAlert({ message: data.non_field_errors?.[0] || 'Login failed.', severity: 'error' });
                return;
            }
            const storage = rememberMe ? localStorage : localStorage;
            storage.setItem('accessToken', data.access);
            storage.setItem('refreshToken', data.refresh);
            if (rememberMe) localStorage.setItem('rememberedUsername', username);
            navigate('/dashboard');
        } catch {
            setAlert({ message: 'Unexpected error. Try again.', severity: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const loginWithUVT = () => {
        navigate('/redirect-uvt');
    };

    const handleMicrosoftLogin = async () => {
        setLoadingMicrosoft(true);
        try {
            await instance.loginRedirect({ ...loginRequest, prompt: 'select_account' });
        } catch (error) {
            setAlert({ message: 'Microsoft login failed.', severity: 'error' });
        } finally {
            setLoadingMicrosoft(false);
        }
    };

    return {
        username, setUsername,
        password, setPassword,
        rememberMe, setRememberMe,
        fieldErrors,
        alert, setAlert,
        loading, loadingUVT, loadingGoogle, loadingMicrosoft,
        showPassword, setShowPassword,
        showForgot, setShowForgot,
        showCaptcha, recaptchaValue, setRecaptchaValue,
        clearRememberedLogin,
        handleSubmit,
        loginWithUVT,
        handleMicrosoftLogin
    };
}
