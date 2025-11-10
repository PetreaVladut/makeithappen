import React from 'react';
import { Box, Typography } from '@mui/material';

export default function DetailRow({ label, value }) {
    return (
        <Box display="flex" gap={1} mb={0.5}>
            <Typography variant="body2" fontWeight={500} color="text.secondary">
                {label}:
            </Typography>
            <Typography variant="body2" color="text.primary">
                {value}
            </Typography>
        </Box>
    );
}