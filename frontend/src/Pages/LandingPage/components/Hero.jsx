import * as React from 'react';
import {
    Box,
    Button,
    Container,
    Stack,
    Typography,
} from '@mui/material';
import { alpha, styled, useTheme } from '@mui/material/styles';
import Divider from '@mui/material/Divider';
import AgricultureIcon from '@mui/icons-material/Agriculture';
import ApartmentIcon from '@mui/icons-material/Apartment';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import DirectionsCarFilledIcon from '@mui/icons-material/DirectionsCarFilled';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import PaletteIcon from '@mui/icons-material/Palette';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import BoltIcon from '@mui/icons-material/Bolt';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import uvtImage from '../../../Assets/uvt-sus.webp';
import LogoCollection from './LogoCollection.jsx';
import Features from './Features.jsx';
import Testimonials from './Testimonials.jsx';
import FAQ from './FAQ.jsx';
import Footer from './Footer.jsx';

const challengeDomains = [
    {
        title: 'Agriculture and Food Industry',
        description: 'Precision agriculture, resilient supply chains, and circular bioeconomy solutions.',
        color: '#3f9b59',
        icon: AgricultureIcon,
    },
    {
        title: 'Energy Efficiency and Sustainable Construction',
        description: 'Low-carbon buildings, energy performance, and sustainable materials for the built environment.',
        color: '#f28c28',
        icon: BoltIcon,
    },
    {
        title: 'Cultural and Creative Industries',
        description: 'Design, media, heritage activation, and digital experiences with local relevance.',
        color: '#8e44ad',
        icon: PaletteIcon,
    },
    {
        title: 'Manufacturing and Processing Industry',
        description: 'Automation, process optimization, and industrial innovation for regional competitiveness.',
        color: '#1f78ff',
        icon: PrecisionManufacturingIcon,
    },
    {
        title: 'IT&C and Automotive',
        description: 'Software, mobility, embedded systems, and digitally enabled services with market traction.',
        color: '#d94c3d',
        icon: DirectionsCarFilledIcon,
    },
    {
        title: 'Tourism',
        description: 'Destination services, cultural routes, and visitor-focused digital products.',
        color: '#00a7c4',
        icon: TravelExploreIcon,
    },
    {
        title: 'Health and Quality of Life',
        description: 'Wellbeing, prevention, and inclusive services that improve everyday life in the region.',
        color: '#e55b8d',
        icon: FavoriteBorderIcon,
    },
];

const impactMetrics = [
    {
        value: '1,250+',
        label: 'platform users',
        detail: 'Students, initiators, and collaborators active across the ecosystem.',
        icon: GroupsOutlinedIcon,
    },
    {
        value: '180+',
        label: 'innovative projects',
        detail: 'Challenge ideas and applied collaborations launched through the platform.',
        icon: RocketLaunchIcon,
    },
    {
        value: '14',
        label: 'registered institutions',
        detail: 'Universities, companies, NGOs, and public partners represented on the platform.',
        icon: ApartmentIcon,
    },
    {
        value: '7',
        label: 'strategy-aligned domains',
        detail: 'Priority challenge categories reflecting the West Region smart specialization focus.',
        icon: AutoAwesomeIcon,
    },
];

const HeroBackground = styled(Box)(({ theme }) => ({
    position: 'relative',
    overflow: 'hidden',
    background: theme.palette.mode === 'dark'
        ? `linear-gradient(180deg, ${alpha('#07101c', 0.98)} 0%, ${alpha('#0d2239', 0.95)} 52%, ${alpha(theme.palette.background.default, 0.98)} 100%)`
        : `linear-gradient(180deg, ${alpha('#f5fbff', 0.96)} 0%, ${alpha('#eef6ff', 0.94)} 48%, ${alpha('#ffffff', 0.98)} 100%)`,
    '&::before': {
        content: '""',
        position: 'absolute',
        inset: '2rem auto auto -8rem',
        width: '22rem',
        height: '22rem',
        borderRadius: '50%',
        background: `radial-gradient(circle, ${alpha(theme.palette.primary.main, 0.18)} 0%, transparent 72%)`,
        pointerEvents: 'none',
    },
    '&::after': {
        content: '""',
        position: 'absolute',
        inset: '18rem -7rem auto auto',
        width: '18rem',
        height: '18rem',
        borderRadius: '50%',
        background: `radial-gradient(circle, ${alpha(theme.palette.secondary?.main || theme.palette.primary.light, 0.16)} 0%, transparent 74%)`,
        pointerEvents: 'none',
    },
}));

const fadeInUp = {
    hidden: { opacity: 0, y: 24 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.55, ease: 'easeOut' },
    },
};

const radialDomains = challengeDomains.map((domain, index) => {
    const angle = -90 + (360 / challengeDomains.length) * index;
    const radians = (angle * Math.PI) / 180;

    return {
        ...domain,
        top: `${50 + 36 * Math.sin(radians)}%`,
        left: `${50 + 36 * Math.cos(radians)}%`,
    };
});

export default function Hero() {
    const navigate = useNavigate();
    const theme = useTheme();

    return (
        <motion.div
            id="hero"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            style={{ width: '100%', position: 'relative', overflow: 'hidden' }}
        >
            <HeroBackground>
                <Container
                    sx={{
                        position: 'relative',
                        zIndex: 1,
                        pt: { xs: 14, sm: 18 },
                        pb: { xs: 8, sm: 10 },
                    }}
                >
                    <Stack spacing={4} sx={{ alignItems: 'center', textAlign: 'center' }}>
                        <Box
                            component={motion.div}
                            variants={fadeInUp}
                            initial="hidden"
                            animate="visible"
                            sx={{
                                width: '100%',
                                maxWidth: 1080,
                                position: 'relative',
                                borderRadius: 6,
                                overflow: 'hidden',
                                border: `1px solid ${alpha(theme.palette.primary.main, 0.18)}`,
                                boxShadow: theme.palette.mode === 'dark'
                                    ? `0 28px 72px ${alpha('#000000', 0.42)}`
                                    : `0 28px 72px ${alpha('#2d5b88', 0.16)}`,
                            }}
                        >
                            <Box
                                component="img"
                                src={uvtImage}
                                alt="Students and partners collaborating through UVT sustainability initiatives"
                                fetchPriority="high"
                                sx={{
                                    display: 'block',
                                    width: '100%',
                                    height: { xs: 300, sm: 420, md: 540 },
                                    objectFit: 'cover',
                                    objectPosition: 'center',
                                }}
                            />
                            <Box
                                sx={{
                                    position: 'absolute',
                                    inset: 0,
                                    zIndex: 1,
                                    background: theme.palette.mode === 'dark'
                                        ? 'linear-gradient(180deg, rgba(4, 12, 22, 0.18) 0%, rgba(4, 12, 22, 0.52) 55%, rgba(4, 12, 22, 0.68) 100%)'
                                        : 'linear-gradient(180deg, rgba(7, 36, 64, 0.14) 0%, rgba(7, 36, 64, 0.34) 55%, rgba(7, 36, 64, 0.54) 100%)',
                                }}
                            />
                            <Stack
                                spacing={1.5}
                                sx={{
                                    position: 'absolute',
                                    inset: 0,
                                    zIndex: 3,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    px: { xs: 3, sm: 6, md: 8 },
                                    textAlign: 'center',
                                }}
                            >

                                <Typography
                                    variant="h1"
                                    sx={{
                                        maxWidth: '11ch',
                                        color: '#ffffff',
                                        fontWeight: 800,
                                        lineHeight: 1,
                                        fontSize: { xs: 'clamp(2.8rem, 12vw, 3.7rem)', md: 'clamp(4rem, 6vw, 5.4rem)' },
                                        textWrap: 'balance',
                                        textShadow: '0 10px 30px rgba(0, 0, 0, 0.28)',
                                    }}
                                >
                                    Empowering{' '}
                                    <Box
                                        component="span"
                                        sx={{
                                            color: theme.palette.mode === 'dark'
                                                ? '#9fd2ff'
                                                : '#d7ebff',
                                        }}
                                    >
                                        Innovation
                                    </Box>
                                </Typography>
                            </Stack>
                        </Box>

                        <Typography
                            variant="h6"
                            sx={{
                                maxWidth: 860,
                                color: 'text.secondary',
                                fontWeight: 400,
                                lineHeight: 1.6,
                            }}
                        >
                            Connecting local challenges, student talent, and institutional partners to turn strategic regional priorities into applied projects with measurable impact.
                        </Typography>

                        <Button
                            variant="contained"
                            size="large"
                            onClick={() => navigate('/signin')}
                            sx={{
                                px: 4,
                                py: 1.4,
                                borderRadius: 999,
                                textTransform: 'none',
                                fontWeight: 700,
                                boxShadow: `0 16px 36px ${alpha(theme.palette.primary.main, 0.28)}`,
                            }}
                        >
                            Explore Projects
                        </Button>
                    </Stack>
                </Container>
            </HeroBackground>

            <LogoCollection />
            <Features />
            <Divider />

            <Container
                component="section"
                id="impact"
                sx={{ py: { xs: 7, sm: 9 } }}
            >
                <Box
                    component={motion.div}
                    variants={fadeInUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.25 }}
                    sx={{ textAlign: 'center', mb: 5 }}
                >
                    <Typography variant="overline" sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}>
                        Platform Momentum
                    </Typography>
                    <Typography
                        component="h2"
                        variant="h2"
                        sx={{ mt: 1, mb: 1.5, fontWeight: 800, fontSize: { xs: '2rem', sm: '2.8rem' } }}
                    >
                        A snapshot of the ecosystem
                    </Typography>
                    <Typography sx={{ maxWidth: 760, mx: 'auto', color: 'text.secondary', lineHeight: 1.7 }}>
                        These headline figures are intentionally hardcoded for the landing page, giving visitors a clear sense of the platform scale without depending on live database reads.
                    </Typography>
                </Box>

                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
                        gap: 3,
                    }}
                >
                    {impactMetrics.map((metric, index) => {
                        const Icon = metric.icon;

                        return (
                            <Box
                                key={metric.label}
                                component={motion.div}
                                variants={fadeInUp}
                                initial="hidden"
                                whileInView="visible"
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{ delay: index * 0.08 }}
                                sx={{
                                    p: 3.2,
                                    borderRadius: 5,
                                    border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                                    background: theme.palette.mode === 'dark'
                                        ? `linear-gradient(180deg, ${alpha(theme.palette.background.paper, 0.9)} 0%, ${alpha('#08111d', 0.92)} 100%)`
                                        : `linear-gradient(180deg, ${alpha('#ffffff', 0.98)} 0%, ${alpha('#f6faff', 0.96)} 100%)`,
                                    boxShadow: theme.palette.mode === 'dark'
                                        ? `0 20px 40px ${alpha('#000000', 0.22)}`
                                        : `0 20px 40px ${alpha('#8fb7df', 0.18)}`,
                                }}
                            >
                                <Box
                                    sx={{
                                        width: 52,
                                        height: 52,
                                        borderRadius: 3,
                                        display: 'grid',
                                        placeItems: 'center',
                                        mb: 2.5,
                                        backgroundColor: alpha(theme.palette.primary.main, 0.1),
                                        color: 'primary.main',
                                    }}
                                >
                                    <Icon sx={{ fontSize: 28 }} />
                                </Box>
                                <Typography sx={{ fontSize: '2.25rem', fontWeight: 800, lineHeight: 1 }}>
                                    {metric.value}
                                </Typography>
                                <Typography sx={{ mt: 1, fontWeight: 700, fontSize: '1.05rem' }}>
                                    {metric.label}
                                </Typography>
                                <Typography sx={{ mt: 1.25, color: 'text.secondary', lineHeight: 1.65 }}>
                                    {metric.detail}
                                </Typography>
                            </Box>
                        );
                    })}
                </Box>
            </Container>

            <Container
                component="section"
                id="strategy-domains"
                sx={{ pb: { xs: 8, sm: 10 } }}
            >
                <Box
                    component={motion.div}
                    variants={fadeInUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    sx={{ textAlign: 'center', mb: 5 }}
                >
                    <Typography variant="overline" sx={{ color: 'primary.main', fontWeight: 700, letterSpacing: 2 }}>
                        Strategic Challenge Diagram
                    </Typography>
                    <Typography
                        component="h2"
                        variant="h2"
                        sx={{ mt: 1, mb: 1.5, fontWeight: 800, fontSize: { xs: '2rem', sm: '2.8rem' } }}
                    >
                        Challenge domains mapped to regional priorities
                    </Typography>
                    <Typography sx={{ maxWidth: 880, mx: 'auto', color: 'text.secondary', lineHeight: 1.7 }}>
                        Choose from seven priority domains that shape how the platform frames challenges, partnerships, and applied innovation opportunities.
                    </Typography>
                </Box>

                <Box
                    sx={{
                        display: { xs: 'none', lg: 'block' },
                        position: 'relative',
                        width: 'min(100%, 820px)',
                        aspectRatio: '1 / 1',
                        mx: 'auto',
                    }}
                >
                    <Box
                        sx={{
                            position: 'relative',
                            width: '100%',
                            height: '100%',
                        }}
                    >
                        <Box
                            sx={{
                                position: 'absolute',
                                inset: '15%',
                                borderRadius: '50%',
                                border: `1px dashed ${alpha(theme.palette.primary.main, 0.22)}`,
                            }}
                        />
                        <Box
                            sx={{
                                position: 'absolute',
                                inset: '29%',
                                zIndex: 1,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                textAlign: 'center',
                                p: 4,
                                border: `1px solid ${alpha(theme.palette.primary.main, 0.18)}`,
                                background: theme.palette.mode === 'dark'
                                    ? `radial-gradient(circle, ${alpha('#10253b', 0.96)} 0%, ${alpha('#08111d', 0.98)} 100%)`
                                    : `radial-gradient(circle, ${alpha('#ffffff', 0.98)} 0%, ${alpha('#edf6ff', 0.96)} 100%)`,
                                boxShadow: theme.palette.mode === 'dark'
                                    ? `0 24px 50px ${alpha('#000000', 0.24)}`
                                    : `0 24px 50px ${alpha('#96bfeb', 0.2)}`,
                            }}
                        >
                            <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
                                <Box
                                    sx={{
                                        width: 72,
                                        height: 72,
                                        borderRadius: '50%',
                                        display: 'grid',
                                        placeItems: 'center',
                                        backgroundColor: alpha(theme.palette.primary.main, 0.12),
                                        color: 'primary.main',
                                    }}
                                >
                                    <HubOutlinedIcon sx={{ fontSize: 36 }} />
                                </Box>
                                <Typography sx={{ fontWeight: 800, fontSize: '1.2rem', maxWidth: '11ch' }}>
                                    Strategic challenge domains
                                </Typography>
                            </Stack>
                        </Box>

                        {radialDomains.map((domain, index) => {
  const Icon = domain.icon;

  return (
    <Box
      key={domain.title}
      sx={{
        position: 'absolute',
        top: domain.top,
        left: domain.left,
        transform: 'translate(-50%, -50%)',
        width: { lg: 148, xl: 162 },
        zIndex: 3,
      }}
    >
      <Box
        component={motion.div}
        variants={fadeInUp}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        transition={{ delay: index * 0.08 }}
        sx={{
          px: 1.75,
          py: 1.9,
          borderRadius: 4,
          textAlign: 'center',
          border: `1px solid ${alpha(domain.color, 0.2)}`,
          backgroundColor:
            theme.palette.mode === 'dark'
              ? alpha('#0b1522', 0.94)
              : alpha('#ffffff', 0.97),
          boxShadow:
            theme.palette.mode === 'dark'
              ? `0 16px 32px ${alpha('#000000', 0.18)}`
              : `0 16px 32px ${alpha(domain.color, 0.12)}`,
        }}
      >
        <Stack spacing={1.1} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              backgroundColor: alpha(domain.color, 0.18),
              color: domain.color,
            }}
          >
            <Icon sx={{ fontSize: 22 }} />
          </Box>

          <Typography sx={{ fontWeight: 700, fontSize: '0.8rem', lineHeight: 1.35 }}>
            {domain.title}
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
})}
                    </Box>
                </Box>

                <Box
                    sx={{
                        display: { xs: 'grid', lg: 'none' },
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                        gap: 2,
                    }}
                >
                    {challengeDomains.map((domain, index) => {
                        const Icon = domain.icon;

                        return (
                            <Box
                                key={domain.title}
                                component={motion.div}
                                variants={fadeInUp}
                                initial="hidden"
                                whileInView="visible"
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{ delay: index * 0.06 }}
                                sx={{
                                    p: 2.25,
                                    borderRadius: 4,
                                    textAlign: 'center',
                                    border: `1px solid ${alpha(domain.color, 0.18)}`,
                                    backgroundColor: theme.palette.mode === 'dark'
                                        ? alpha('#0b1522', 0.92)
                                        : alpha('#ffffff', 0.96),
                                }}
                            >
                                <Box
                                    sx={{
                                        width: 44,
                                        height: 44,
                                        borderRadius: '50%',
                                        display: 'grid',
                                        placeItems: 'center',
                                        mx: 'auto',
                                        mb: 1,
                                        backgroundColor: alpha(domain.color, 0.16),
                                        color: domain.color,
                                    }}
                                >
                                    <Icon sx={{ fontSize: 22 }} />
                                </Box>
                                <Typography sx={{ fontWeight: 700, fontSize: '0.88rem', lineHeight: 1.4 }}>
                                    {domain.title}
                                </Typography>
                            </Box>
                        );
                    })}
                </Box>

                <Box sx={{ mt: 4, maxWidth: 860, mx: 'auto', textAlign: 'center' }}>
                    <Typography sx={{ fontWeight: 700, fontSize: { xs: '1rem', sm: '1.12rem' } }}>
                        Aligned with the Smart Specialization Strategy for the West Region of Romania
                    </Typography>
                    <Typography sx={{ mt: 1.25, color: 'text.secondary', lineHeight: 1.7 }}>
                        These seven categories connect challenge calls to the regional priorities where research, entrepreneurship, public innovation, and quality-of-life investment are expected to generate the strongest long-term value.
                    </Typography>
                </Box>
            </Container>

            <Divider />
            <Testimonials />
            <Divider />
            <FAQ />
            <Divider />
            <Footer />
        </motion.div>
    );
}
