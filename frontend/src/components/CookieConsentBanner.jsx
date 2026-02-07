import React from 'react';
import CookieConsent from 'react-cookie-consent';

const COOKIES_POLICY_URL = 'https://www.uvt.ro/politica-cookies/';

/**
 * Cookie consent popup compliant with EU/GDPR legislation.
 * Blocks the site with an overlay until the user accepts or declines; preference is stored in a cookie.
 */
export default function CookieConsentBanner() {
    return (
        <CookieConsent
            location="bottom"
            overlay
            cookieName="cookie-consent"
            cookieValue="accepted"
            declineCookieValue="declined"
            setDeclineCookie={true}
            enableDeclineButton
            expires={365}
            sameSite="lax"
            overlayStyle={{
                background: 'rgba(0, 0, 0, 0.6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 99999,
            }}
            style={{
                position: 'relative',
                bottom: 'auto',
                left: 'auto',
                width: 'auto',
                background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px 28px',
                flexWrap: 'wrap',
                gap: '16px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.35)',
                borderRadius: '12px',
                maxWidth: '520px',
                margin: '0 16px',
            }}
            buttonWrapperClasses="cookie-consent-buttons"
            contentStyle={{ flex: 'none', margin: 0, width: '100%', textAlign: 'center' }}
            buttonStyle={{
                background: '#4caf50',
                color: '#fff',
                fontWeight: 600,
                padding: '10px 24px',
                borderRadius: '8px',
                border: 'none',
            }}
            declineButtonStyle={{
                background: 'transparent',
                color: 'rgba(255,255,255,0.9)',
                fontWeight: 500,
                padding: '10px 20px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.6)',
            }}
            buttonText="Accept"
            declineButtonText="Decline"
            ariaAcceptLabel="Accept cookies"
            ariaDeclineLabel="Decline cookies"
        >
            We use cookies to improve your experience, analyse traffic and in accordance with European legislation
            (GDPR). By continuing, you agree to our use of cookies.{' '}
            <a
                href={COOKIES_POLICY_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#90caf9', textDecoration: 'underline', marginLeft: '4px' }}
            >
                Cookies Policy
            </a>
        </CookieConsent>
    );
}
