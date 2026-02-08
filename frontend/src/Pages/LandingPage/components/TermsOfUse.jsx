import React from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import {
  Box,
  Container,
  Typography,
  Divider,
  useTheme,
  alpha,
  Paper,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import AppTheme from '../../../Customization/shared-theme/AppTheme.jsx';
import AppAppBar from './AppAppBar.jsx';
import Footer from './Footer.jsx';
import SectionWrapper from './SectionWrapper.jsx';

const sections = [
  { title: '1. About the Platform', content: `The Make it happen platform is an online digital collaboration environment operated by the West University of Timișoara (Universitatea de Vest din Timișoara – UVT). The Platform facilitates idea submission, project collaboration, mentoring and community-driven initiatives involving students, researchers, organizations and members of the academic and civic community. By accessing the Platform, users acknowledge its educational, non-commercial and community-oriented purpose.` },
  { title: '2. Acceptance of Terms', content: `By accessing, registering on or using the Platform, you agree to be legally bound by these Terms of Use. If you do not agree with these Terms, you must not access or use the Platform. Continued use of the Platform constitutes acceptance of any updated version of these Terms.` },
  { title: '3. Account Creation and Single Sign-On (SSO)', content: `Users may create an account either through direct registration or by using Single Sign-On (SSO) authentication services provided by e-UVT, Microsoft or Google. By choosing to authenticate via SSO, you acknowledge and agree that certain personal data will be transmitted from the SSO provider to the Platform for the purpose of creating and managing your user account and granting access to the Platform. Such data may include your first and last name, email address, a unique user identifier and, in the case of authentication through e-UVT, your academic status and institutional affiliation. The Platform does not request or store your authentication credentials, as authentication is handled exclusively by the SSO provider.` },
  { title: '4. Privacy and Data Protection (GDPR)', content: `The Platform processes personal data in accordance with Regulation (EU) 2016/679 (GDPR), applicable Romanian data protection legislation and the internal policies of the West University of Timișoara. Personal data is processed solely for purposes related to authentication, account management, access control, platform security and the operation and improvement of services. Users have the right to access their personal data, request rectification of inaccurate data, request erasure (right to be forgotten) where legally applicable, restrict or object to processing and request data portability. Requests regarding the exercise of these rights, including erasure requests, may be submitted to inovare@e-uvt.ro and will be handled in accordance with applicable legal provisions.` },
  { title: '5. User Responsibilities and Conduct', content: `Users are responsible for all activities carried out through their accounts and for the accuracy of the information they provide. Users agree not to use the Platform for unlawful purposes and not to publish, transmit or make available any content that is illegal, defamatory, deceptive, discriminatory, hateful, abusive or obscene, that promotes violence, that infringes the rights of third parties or that contains malicious software or harmful code. Users also agree to comply with the Code of Ethics and Professional Deontology and the internal regulations of the West University of Timișoara.` },
  { title: '6. Intellectual Property Rights', content: `All content and materials available on the Platform, including but not limited to text, software, graphics, logos and interface design, are protected by intellectual property laws. Users may access and use the Platform for personal, educational and non-commercial purposes only. Unauthorized reproduction, distribution or exploitation of Platform content is prohibited without prior written consent from the rights holder.` },
  { title: '7. User-Generated Content', content: `Users may submit ideas, project proposals and other content to the Platform. By submitting content, users represent that they have the necessary rights to do so and that such content does not infringe the rights of any third party. Users retain ownership of their content, but grant the Platform a non-exclusive, royalty-free, worldwide license to use, store, display and distribute such content for the operation, promotion and development of the Platform.` },
  { title: '8. Platform Management and Availability', content: `The Platform reserves the right to monitor content and activity to ensure compliance with these Terms and applicable laws. The Platform may modify, suspend or discontinue certain features or services at any time. Temporary interruptions may occur due to maintenance, updates or technical issues.` },
  { title: '9. Termination of Access', content: `Users may stop using the Platform at any time. The Platform reserves the right to suspend or terminate user access in cases of violation of these Terms, applicable laws or institutional regulations, or in situations where continued access could harm the Platform or other users.` },
  { title: '10. Disclaimer and Limitation of Liability', content: `The Platform is provided on an "as is" and "as available" basis, without warranties of any kind. To the maximum extent permitted by law, the Platform and its operators shall not be liable for any direct or indirect damages resulting from the use of or inability to use the Platform, including loss of data, service interruptions or reliance on user-generated content.` },
  { title: '11. Governing Law and Jurisdiction', content: `These Terms of Use are governed by and construed in accordance with the laws of Romania and applicable European Union law. Any disputes arising out of or in connection with these Terms shall be subject to the exclusive jurisdiction of the competent courts of Romania.` },
  { title: '12. Modifications of the Terms', content: `The Platform reserves the right to modify these Terms of Use at any time. Changes will be communicated through the Platform or by other appropriate means. Continued use of the Platform after such changes have been published constitutes acceptance of the updated Terms.` },
  { title: '13. Contact', content: `For any questions, concerns or requests regarding these Terms of Use or the processing of personal data, you may contact the Platform administrators at inovare@e-uvt.ro.` },
];

const StyledSectionCard = styled(Paper)(({ theme }) => ({
  borderRadius: 16,
  border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}`,
  background: theme.palette.mode === 'dark'
    ? `linear-gradient(135deg, ${alpha(theme.palette.background.paper, 0.95)} 0%, ${alpha(theme.palette.background.default, 0.98)} 100%)`
    : `linear-gradient(135deg, ${alpha('#ffffff', 0.98)} 0%, ${alpha('#f8f9fa', 0.99)} 100%)`,
  backdropFilter: 'blur(20px)',
  boxShadow: `0 8px 32px ${alpha(theme.palette.primary.main, 0.08)}`,
  padding: theme.spacing(3),
  transition: 'all 0.3s ease',
  '&:hover': {
    borderColor: alpha(theme.palette.primary.main, 0.35),
    boxShadow: `0 12px 40px ${alpha(theme.palette.primary.main, 0.12)}`,
  },
}));

function TermsContent() {
  const theme = useTheme();

  return (
    <Box
      sx={{
        width: '100%',
        minHeight: '100vh',
        position: 'relative',
        backgroundImage: theme.palette.mode === 'dark'
          ? 'radial-gradient(ellipse 210% 75% at 50% 50%, hsla(210, 100%, 30%, 0.25), transparent)'
          : 'radial-gradient(ellipse 210% 75% at 50% 50%, hsla(210, 100%, 60%, 0.2), transparent)',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Hero-style header */}
      <Container
        sx={{
          pt: { xs: 14, sm: 18 },
          pb: { xs: 6, sm: 8 },
          textAlign: 'center',
        }}
      >
        <Typography
          component="h1"
          variant="h3"
          sx={{
            fontWeight: 700,
            color: 'text.primary',
            mb: 1,
            fontSize: { xs: '1.75rem', sm: '2.5rem' },
          }}
        >
          Terms of Use
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Last updated: February 8, 2026
        </Typography>
      </Container>

      <Divider sx={{ borderColor: alpha(theme.palette.divider, 0.2), mx: 2 }} />

      {/* Sections in SectionWrapper for gradient effect */}
      <SectionWrapper>
        <Container maxWidth="md" sx={{ py: { xs: 6, sm: 10 }, px: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {sections.map((section, index) => (
              <StyledSectionCard key={index} elevation={0}>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 600,
                    color: 'primary.main',
                    mb: 2,
                    fontSize: '1.1rem',
                  }}
                >
                  {section.title}
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                  {section.content}
                </Typography>
              </StyledSectionCard>
            ))}
          </Box>
        </Container>
      </SectionWrapper>

      <Divider sx={{ borderColor: alpha(theme.palette.divider, 0.2), mx: 2 }} />
      <Footer />
    </Box>
  );
}

export default function TermsOfUse(props) {
  return (
    <AppTheme {...props}>
      <CssBaseline enableColorScheme />
      <AppAppBar showNavItems={false} />
      <TermsContent />
    </AppTheme>
  );
}
