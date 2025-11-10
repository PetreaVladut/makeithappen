import React from 'react';
import {
    Container,
    Typography,
    Box,
    Link,
    List,
    ListItem,
    ListItemText,
} from '@mui/material';

const sectionStyle = { mt: 4 };

export default function PrivacyPolicy() {
    return (
        <Container sx={{ py: 6 }}>
            <Typography variant="h4" gutterBottom>
                Privacy Policy
            </Typography>
            <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 2 }}>
                Last updated May 22, 2025
            </Typography>

            <Typography variant="body1" paragraph>
                This Privacy Notice for Make it happen ("we," "us," or "our") describes how and why we might access,
                collect, store, use, and/or share ("process") your personal information when you use our services,
                including when you:
            </Typography>
            <List dense>
                <ListItem>
                    <ListItemText primary="Visit our website at https://makeithappen-e-uvt.ro" />
                </ListItem>
                <ListItem>
                    <ListItemText primary="Use the Community Ideas Platform for collaboration and innovation." />
                </ListItem>
                <ListItem>
                    <ListItemText primary="Engage with us in related ways including events, marketing, or communication." />
                </ListItem>
            </List>

            <Typography variant="body2" paragraph>
                Questions or concerns? Please read this Privacy Notice carefully. If you do not agree with our policies and
                practices, do not use our Services.
            </Typography>

            {/* Summary of Key Points */}
            <Box sx={sectionStyle}>
                <Typography variant="h5">Summary of Key Points</Typography>
                <Typography variant="body1" paragraph>
                    This summary provides key points from our Privacy Notice, but you can find more details below.
                </Typography>
                <List dense>
                    <ListItem>
                        <ListItemText primary="We collect personal information that you provide (e.g., name, email, password, city, etc.)." />
                    </ListItem>
                    <ListItem>
                        <ListItemText primary="We do not collect data from third parties." />
                    </ListItem>
                    <ListItem>
                        <ListItemText primary="We may share information with service providers and in case of legal obligation or merger." />
                    </ListItem>
                    <ListItem>
                        <ListItemText primary="We use cookies and similar tracking technologies." />
                    </ListItem>
                    <ListItem>
                        <ListItemText primary="You have rights depending on your region (e.g., access, correction, deletion)." />
                    </ListItem>
                </List>
            </Box>

            {/* Table of Contents */}
            <Box sx={sectionStyle}>
                <Typography variant="h5">Table of Contents</Typography>
                <List dense>
                    {[
                        '1. What Information Do We Collect?',
                        '2. How Do We Process Your Information?',
                        '3. What Legal Bases Do We Rely On?',
                        '4. When and With Whom Do We Share?',
                        '5. Do We Use Cookies?',
                        '6. Social Logins',
                        '7. Retention Periods',
                        '8. Security Measures',
                        '9. Your Privacy Rights',
                        '10. Do-Not-Track Features',
                        '11. Updates to This Notice',
                        '12. Contact Information',
                        '13. Data Review & Deletion',
                    ].map((item, i) => (
                        <ListItem key={i}>
                            <Link href={`#section-${i + 1}`} variant="body2" underline="hover">
                                {item}
                            </Link>
                        </ListItem>
                    ))}
                </List>
            </Box>

            {/* Sections */}
            <Box sx={sectionStyle} id="section-1">
                <Typography variant="h6">1. What Information Do We Collect?</Typography>
                <Typography variant="body1" paragraph>
                    We collect names, email addresses, usernames, passwords, job titles, faculty, and city. We may also collect student data and social login data.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-2">
                <Typography variant="h6">2. How Do We Process Your Information?</Typography>
                <Typography variant="body1" paragraph>
                    To create and authenticate accounts, communicate with users, enhance services, and protect against fraud.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-3">
                <Typography variant="h6">3. What Legal Bases Do We Rely On?</Typography>
                <Typography variant="body1" paragraph>
                    Consent, Legal Obligations, and Vital Interests as required by GDPR and related regulations.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-4">
                <Typography variant="h6">4. When and With Whom Do We Share?</Typography>
                <Typography variant="body1" paragraph>
                    We may share data with third-party providers and in business transfers or legal cases.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-5">
                <Typography variant="h6">5. Do We Use Cookies?</Typography>
                <Typography variant="body1" paragraph>
                    Yes, to collect and store usage information and enhance functionality.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-6">
                <Typography variant="h6">6. How Do We Handle Social Logins?</Typography>
                <Typography variant="body1" paragraph>
                    If you use Facebook, Google, or X (Twitter) logins, we access profile info allowed by those platforms.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-7">
                <Typography variant="h6">7. How Long Do We Keep Your Information?</Typography>
                <Typography variant="body1" paragraph>
                    We retain data only as long as needed for service provision or legal obligations.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-8">
                <Typography variant="h6">8. How Do We Keep Your Information Safe?</Typography>
                <Typography variant="body1" paragraph>
                    We use organizational and technical security measures, but no system can be 100% secure.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-9">
                <Typography variant="h6">9. What Are Your Privacy Rights?</Typography>
                <Typography variant="body1" paragraph>
                    Depending on your location, you may access, correct, delete, or object to processing of your data.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-10">
                <Typography variant="h6">10. Controls for Do-Not-Track Features</Typography>
                <Typography variant="body1" paragraph>
                    We do not respond to browser-based DNT signals due to lack of a universal standard.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-11">
                <Typography variant="h6">11. Do We Make Updates to This Notice?</Typography>
                <Typography variant="body1" paragraph>
                    Yes. We will notify users of material updates and show the latest revision date.
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-12">
                <Typography variant="h6">12. How Can You Contact Us About This Notice?</Typography>
                <Typography variant="body1" paragraph>
                    Make it happen <br />
                    [Insert Address]
                </Typography>
            </Box>

            <Box sx={sectionStyle} id="section-13">
                <Typography variant="h6">13. How Can You Review, Update, or Delete Your Data?</Typography>
                <Typography variant="body1" paragraph>
                    You can contact us directly at inovare@e-uvt.ro.
                </Typography>
            </Box>
        </Container>
    );
}
