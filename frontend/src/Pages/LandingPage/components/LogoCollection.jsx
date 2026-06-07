import * as React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import { useTheme } from '@mui/system';
import { motion } from 'framer-motion';

import cittLogo from '../../../Assets/citt-logo.png';
import dtdaLogo from '../../../Assets/dtda-logo.png';
import fmiLogo from '../../../Assets/fmi-logo.png';
import wutLogo from '../../../Assets/wut-logo.png';


const darkLogos = [
    {
        src: wutLogo,
        href: 'https://www.uvt.ro/en/',
    },
    {
        src: cittLogo,
        href: 'https://www.uvt.ro/en/cercetare/cercetare-si-inovare/inovare-si-transfer-tehnologic/',
    },
    {
        src: fmiLogo,
        href: 'https://info.uvt.ro/en/',
    },
    {
        src: dtdaLogo,
        href: 'https://digital.uvt.ro/en/',
    },
];


const fadeInUp = {
    hidden: { opacity: 0, y: 30 },
    visible: (i = 1) => ({
        opacity: 1,
        y: 0,
        transition: {
            delay: i * 0.1,
            duration: 0.5,
            ease: 'easeOut',
        },
    }),
};

export default function LogoCollection() {
    const theme = useTheme();

    return (
        <Box
            id="logoCollection"
            sx={{
                py: 10,
                px: 2,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                bgcolor: 'transparent',
            }}
        >
            <Typography
                variant="subtitle1"
                align="center"
                sx={{ color: 'text.secondary', mb: 6, fontSize: '1.25rem' }}
            >
                In collaboration with our academic and innovation partners
            </Typography>
            <Grid
                container
                spacing={6}
                justifyContent="center"
                alignItems="center"
                sx={{ maxWidth: 1400, margin: '0 auto' }}
            >
                {darkLogos.map((logo, index) => (
                    <Grid item key={index}>
                        <motion.div
                            variants={fadeInUp}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, amount: 0.4 }}
                            custom={index}
                            whileHover={{
                                scale: 1.1,
                                transition: { type: 'spring', stiffness: 300 },
                            }}
                            style={{
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                            }}
                        >
                            <Box
                                component="a"
                                href={logo.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                sx={{ display: 'inline-block' }}
                            >
                                <Box
                                    component="img"
                                    src={logo.src}
                                    alt={`Partner logo ${index + 1}`}
                                    loading="lazy"
                                    decoding="async"
                                    sx={{
                                        maxHeight: { xs: 150, sm: 200 },
                                        maxWidth: { xs: 240, sm: 300 },
                                        objectFit: 'contain',
                                        opacity: 1,
                                        filter: theme.palette.mode === 'dark' ? 'brightness(0) invert(1)' : 'none',
                                        transition: 'all 0.3s ease-in-out',
                                        '&:hover': {
                                            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)',
                                        },
                                    }}
                                />
                            </Box>

                        </motion.div>
                    </Grid>
                ))}
            </Grid>
        </Box>
    );
}
