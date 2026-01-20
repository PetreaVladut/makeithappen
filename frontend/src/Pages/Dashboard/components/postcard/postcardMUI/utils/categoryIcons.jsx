import React from 'react';
import LocalFloristIcon from '@mui/icons-material/LocalFlorist';
import ConstructionIcon from '@mui/icons-material/Construction';
import PaletteIcon from '@mui/icons-material/Palette';
import FactoryIcon from '@mui/icons-material/Factory';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import PublicIcon from '@mui/icons-material/Public';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';

export const getCategoryIcon = code => {
    const icons = {
        aia: <LocalFloristIcon sx={{ fontSize: 24, color: '#4caf50' }} />,
        eecs: <ConstructionIcon sx={{ fontSize: 24, color: '#ff9800' }} />,
        icc: <PaletteIcon sx={{ fontSize: 24, color: '#9c27b0' }} />,
        imp: <FactoryIcon sx={{ fontSize: 24, color: '#2196f3' }} />,
        ta: <DirectionsCarIcon sx={{ fontSize: 24, color: '#f44336' }} />,
        tsc: <PublicIcon sx={{ fontSize: 24, color: '#00bcd4' }} />,
    };
    return icons[code] || <HelpOutlineIcon sx={{ fontSize: 24, color: '#757575' }} />;
};
