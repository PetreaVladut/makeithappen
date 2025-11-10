// 📁 src/auth/Sign-in/Utilities/useGooglePopup.js
import { useEffect, useRef } from 'react';

export default function useGooglePopup({ clientId, onSuccess, onError }) {
    const tokenClientRef = useRef(null);

    useEffect(() => {
        if (!window.google) return;

        tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: 'openid email profile',
            callback: async (response) => {
                if (response.error) {
                    onError?.(response);
                } else {
                    onSuccess?.(response.access_token);
                }
            },
        });
    }, [clientId]);

    const signIn = () => {
        if (tokenClientRef.current) {
            tokenClientRef.current.requestAccessToken();
        }
    };

    return signIn;
}
