import React, { useEffect, useState } from 'react';
import Fab from '@mui/material/Fab';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import Tooltip from '@mui/material/Tooltip';
import { motion, AnimatePresence } from 'framer-motion';

export default function ScrollToTopButton() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const toggleVisibility = () => {
            setVisible(window.scrollY > 300);
        };

        window.addEventListener('scroll', toggleVisibility);
        return () => window.removeEventListener('scroll', toggleVisibility);
    }, []);

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <AnimatePresence>
            {visible && (
                <motion.div
                    key="scroll-top-btn"
                    initial={{ opacity: 0, scale: 0.5, y: 100 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.5, y: 100 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.9 }}
                    style={{
                        position: 'fixed',
                        bottom: 32,
                        right: 32,
                        zIndex: 1600,
                    }}
                >
                        <Fab
                            onClick={scrollToTop}
                            disableRipple
                            sx={{
                                width: 56,
                                height: 56,
                                borderRadius: '50%',
                                background: 'linear-gradient(135deg, #1e88e5, #64b5f6)',
                                color: '#fff',
                                position: 'relative',
                                overflow: 'visible',
                                '&::before': {
                                    content: '""',
                                    position: 'absolute',
                                    top: '50%',
                                    left: '50%',
                                    width: '100%',
                                    height: '100%',
                                    borderRadius: '50%',
                                    background: 'radial-gradient(circle, rgba(33,150,243,0.3) 0%, transparent 70%)',
                                    transform: 'translate(-50%, -50%) scale(1)',
                                    animation: 'glow 2.5s infinite',
                                    zIndex: -1,
                                },
                                '@keyframes glow': {
                                    '0%': { transform: 'translate(-50%, -50%) scale(1)' },
                                    '50%': { transform: 'translate(-50%, -50%) scale(1.5)', opacity: 0.5 },
                                    '100%': { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
                                },
                                '&:hover': {
                                    background: 'linear-gradient(135deg, #1565c0, #2196f3)',
                                },
                                '&:focus': {
                                    outline: 'none',
                                },
                                '&.Mui-focusVisible': {
                                    outline: 'none',
                                },
                            }}
                        >
                            <KeyboardArrowUpIcon />
                        </Fab>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
