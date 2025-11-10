import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MsalProvider } from '@azure/msal-react';
import { PublicClientApplication, EventType } from '@azure/msal-browser';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { msalConfig } from './Pages/Auth/authConfig.js';
import App from './App';

import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import TokenManager from "./Pages/Auth/Utilities/TokenManager.jsx"; // ✅ correct path

const msalInstance = new PublicClientApplication(msalConfig);

async function main() {
    await msalInstance.initialize();

    const response = await msalInstance.handleRedirectPromise();

    if (response?.account) {
        msalInstance.setActiveAccount(response.account);
    } else {
        const accounts = msalInstance.getAllAccounts();
        if (accounts.length > 0) {
            msalInstance.setActiveAccount(accounts[0]);
        }
    }

    msalInstance.addEventCallback((event) => {
        if (event.eventType === EventType.LOGIN_SUCCESS && event.payload?.account) {
            msalInstance.setActiveAccount(event.payload.account);
        }
    });

    createRoot(document.getElementById('root')).render(
        <StrictMode>
            <LocalizationProvider dateAdapter={AdapterDateFns}>
                <MsalProvider instance={msalInstance}>
                    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
                        <TokenManager /> {/* ✅ this mounts the refresher */}
                        <App />
                    </GoogleOAuthProvider>
                </MsalProvider>
            </LocalizationProvider>
        </StrictMode>
    );
}

main().catch((error) => {
    console.error('MSAL initialization error:', error);
});
