import * as React from 'react';
import { Box } from '@mui/material';
import LogoCollection2 from './LogoCollection'; // your current Pricing component
import LogoCollection1 from './LogoCollection1.jsx'; // the logos section

export default function LandingSection() {
    return (
        <Box>
            <LogoCollection2 />
        </Box>
    );
}
