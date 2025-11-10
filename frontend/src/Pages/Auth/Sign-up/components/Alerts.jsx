// File: components/Alerts.jsx
import React from 'react';
import { Alert } from '@mui/material';
import ErrorIcon from '@mui/icons-material/ErrorOutline';

export default function Alerts({ alert }) {
    if (!alert) return null;
    return (
        <Alert severity={alert.severity} icon={<ErrorIcon fontSize="inherit" />}>
            {alert.message}
        </Alert>
    );
}
