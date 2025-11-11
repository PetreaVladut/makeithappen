import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';

const NotFound = () => {
    const navigate = useNavigate();

    useEffect(() => {
        // Check if user is authenticated
        const token = localStorage.getItem('accessToken');
        
        // Redirect after a brief moment
        const timer = setTimeout(() => {
            if (token) {
                // If authenticated, go to dashboard
                navigate('/dashboard', { replace: true });
            } else {
                // If not authenticated, go to home/landing page
                navigate('/', { replace: true });
            }
        }, 1000);

        return () => clearTimeout(timer);
    }, [navigate]);

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                gap: 3,
                px: 2,
            }}
        >
            <Typography variant="h1" sx={{ fontSize: { xs: '4rem', md: '6rem' }, fontWeight: 'bold', color: 'primary.main' }}>
                404
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 500, textAlign: 'center' }}>
                Page Not Found
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', maxWidth: '500px' }}>
                The page you're looking for doesn't exist. Redirecting you...
            </Typography>
            <CircularProgress size={40} thickness={4} />
        </Box>
    );
};

export default NotFound;

