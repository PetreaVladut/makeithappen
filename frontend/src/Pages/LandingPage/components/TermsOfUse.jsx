import React from 'react';
import { Container, Typography, Box, Divider } from '@mui/material';

const sections = [
    {
        title: '1. Our Services',
        content: `The platform connects students with community-driven challenges and encourages interdisciplinary collaboration to solve them. Services may not be available in all regions. Users are responsible for complying with local laws.`
    },
    {
        title: '2. Intellectual Property Rights',
        content: `We own the intellectual property rights in our Services, including content, design, functionality, and trademarks. You may use our Services for personal, non-commercial purposes only. Unauthorized use is prohibited.`
    },
    {
        title: '3. User Representations',
        content: `You represent that you have the legal capacity to enter into these Legal Terms and will comply with them. You agree not to use the Services for any unlawful purpose.`
    },
    {
        title: '4. Prohibited Activities',
        content: `Users must not misuse the platform, attempt to disrupt services, infringe on IP rights, or engage in harmful or illegal activities. Violations may result in termination of access.`
    },
    {
        title: '5. User Generated Contributions',
        content: `You may submit content including ideas and project proposals. You agree that your submissions are original and you have the rights to share them.`
    },
    {
        title: '6. Contribution License',
        content: `You grant us a non-exclusive license to use, store, and display your contributions in connection with operating and promoting the platform.`
    },
    {
        title: '7. Services Management',
        content: `We reserve the right to monitor the Services, modify features, and remove content or users that violate these terms.`
    },
    {
        title: '8. Term and Termination',
        content: `We may suspend or terminate your use of the Services at any time without notice if you breach these Legal Terms.`
    },
    {
        title: '9. Modifications and Interruptions',
        content: `We may change or suspend the Services at any time. We are not liable for any loss due to interruptions or unavailability.`
    },
    {
        title: '10. Governing Law',
        content: `These Legal Terms are governed by the laws of Romania. Disputes shall be resolved in the courts of Romania.`
    },
    {
        title: '11. Dispute Resolution',
        content: `Informal negotiation and arbitration shall be used before any legal proceedings, where permitted by law.`
    },
    {
        title: '12. Corrections',
        content: `We may correct errors, inaccuracies, or omissions on the platform without prior notice.`
    },
    {
        title: '13. Disclaimer',
        content: `Services are provided "as is" and without warranties. We are not liable for loss or damages arising from your use of the Services.`
    },
    {
        title: '14. Limitations of Liability',
        content: `Our liability is limited to the maximum extent permitted by law. We are not liable for indirect, incidental, or consequential damages.`
    },
    {
        title: '15. Indemnification',
        content: `You agree to indemnify and hold us harmless from any losses, damages, or expenses resulting from your use of the Services or breach of these terms.`
    },
    {
        title: '16. User Data',
        content: `We maintain and protect the data you provide, but are not responsible for data loss beyond our control.`
    },
    {
        title: '17. Electronic Communications, Transactions, and Signatures',
        content: `You consent to receive communications electronically and agree that digital actions constitute your signature.`
    },
    {
        title: '18. Miscellaneous',
        content: `These Legal Terms constitute the full agreement. If any provision is deemed unlawful, the rest remain in effect.`
    },
    {
        title: '19. Contact Us',
        content: `For questions or complaints, contact us at: inovare@e-uvt.ro or via our platform contact page.`
    },
];

export default function TermsOfUse() {
    return (
        <Container maxWidth="md" sx={{ py: 6 }}>
            <Typography variant="h4" gutterBottom>
                Terms of Use
            </Typography>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Last updated: May 22, 2025
            </Typography>
            <Divider sx={{ mb: 4 }} />
            {sections.map((section, index) => (
                <Box key={index} sx={{ mb: 4 }}>
                    <Typography variant="h6" gutterBottom>{section.title}</Typography>
                    <Typography variant="body1" color="text.secondary">{section.content}</Typography>
                </Box>
            ))}
        </Container>
    );
}
