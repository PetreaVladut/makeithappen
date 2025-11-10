// 📁 src/auth/Sign-in/components/CaptchaSection.jsx
import React from 'react';
import { Box } from '@mui/material';
import ReCAPTCHA from 'react-google-recaptcha';

export default function CaptchaSection({ showCaptcha, onChange }) {
    if (!showCaptcha) return null;

    return (
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <ReCAPTCHA
                sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                onChange={onChange}
            />
        </Box>
    );
}
