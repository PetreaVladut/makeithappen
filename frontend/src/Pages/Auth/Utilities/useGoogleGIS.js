import { useEffect } from 'react';

export default function useGoogleGIS({ clientId, onSuccess, onError, buttonId = "google-signin-btn" }) {
    useEffect(() => {
        const interval = setInterval(() => {
            if (window.google?.accounts?.id) {
                window.google.accounts.id.initialize({
                    client_id: clientId,
                    callback: (response) => {
                        if (response.credential) {
                            onSuccess(response.credential); // ID token
                        } else {
                            onError("No credential received.");
                        }
                    },
                    ux_mode: "popup",
                });

                window.google.accounts.id.renderButton(
                    document.getElementById(buttonId),
                    {
                        theme: "outline",     // or "filled_blue", "filled_black"
                        size: "large",        // "small" | "medium" | "large"
                        shape: "pill",        // "rectangular" | "pill" | "circle" | "square"
                        text: "signin_with",  // or "continue_with", "signup_with"
                        logo_alignment: "left"
                    }
                );

                clearInterval(interval);
            }
        }, 200);

        return () => clearInterval(interval);
    }, [clientId, onSuccess, onError, buttonId]);
}
