import React from 'react';
import { Container, Typography, Link } from '@mui/material';

const Accessibility = () => {
    return (
        <Container maxWidth="md" sx={{ py: 6 }}>
            <Typography variant="h4" component="h1" gutterBottom>
                Accessibility Statement
            </Typography>

            <Typography paragraph>
                We are committed to ensuring digital accessibility for all users, including people with disabilities. We are continually improving the user experience for everyone and applying relevant accessibility standards, including the Web Content Accessibility Guidelines (WCAG) 2.1.
            </Typography>

            <Typography variant="h6" component="h2" sx={{ mt: 4 }}>
                Our Commitments
            </Typography>
            <Typography paragraph>
                Our goal is to make our platform as accessible and inclusive as possible. This includes:
            </Typography>
            <ul>
                <li><Typography>Providing text alternatives for non-text content</Typography></li>
                <li><Typography>Ensuring sufficient color contrast</Typography></li>
                <li><Typography>Supporting keyboard navigation</Typography></li>
                <li><Typography>Designing with screen readers in mind</Typography></li>
            </ul>

            <Typography variant="h6" component="h2" sx={{ mt: 4 }}>
                Feedback
            </Typography>
            <Typography paragraph>
                If you encounter any accessibility barriers while using our site or have suggestions on how we can improve accessibility, please contact us at:
            </Typography>
            <Typography>
                <Link href="mailto:support@example.com">inovare@e-uvt.ro</Link>
            </Typography>

            <Typography variant="caption" display="block" sx={{ mt: 4 }}>
                This accessibility statement was last updated on May 25, 2025.
            </Typography>
        </Container>
    );
};

export default Accessibility;
