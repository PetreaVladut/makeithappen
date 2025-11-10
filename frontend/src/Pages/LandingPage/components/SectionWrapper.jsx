// components/SectionWrapper.jsx
import React from 'react';
import { Box } from '@mui/material';

export default function SectionWrapper({ children, defaultPos = { x: 50, y: 25 } }) {
    const [gradientPos, setGradientPos] = React.useState(defaultPos);

    const handleMouseMove = (e) => {
        const bounds = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - bounds.left) / bounds.width) * 100;
        const y = ((e.clientY - bounds.top) / bounds.height) * 100;
        setGradientPos({ x, y });
    };

    return (
        <Box
            onMouseMove={handleMouseMove}
            sx={{
                position: 'relative',
                py: { xs: 8, sm: 12 },
                px: 2,
                bgcolor: 'transparent',
                overflow: 'hidden',
                transition: 'background-position 0.3s ease',
                '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    backgroundImage: `radial-gradient(
            ellipse 80% 50% at ${gradientPos.x}% ${gradientPos.y}%,
            hsla(220, 100%, 85%, 0.06),
            transparent
          )`,
                    zIndex: 0,
                    pointerEvents: 'none',
                    transition: 'background-position 0.2s ease',
                },
            }}
        >
            <Box
                sx={{
                    position: 'absolute',
                    width: 200,
                    height: 200,
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(0,172,255,0.12) 0%, transparent 70%)',
                    pointerEvents: 'none',
                    mixBlendMode: 'screen',
                    transform: `translate(${gradientPos.x}%, ${gradientPos.y}%) translate(-50%, -50%)`,
                    transition: 'transform 0.05s ease-out',
                    zIndex: 0,
                }}
            />

            <Box sx={{ position: 'relative', zIndex: 1 }}>
                {children}
            </Box>
        </Box>
    );
}
