import * as React from 'react';
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import MuiChip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { styled, useTheme } from '@mui/material/styles';

import LightbulbRoundedIcon from '@mui/icons-material/LightbulbRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import VolunteerActivismRoundedIcon from '@mui/icons-material/VolunteerActivismRounded';

import ciImage from '../../../Assets/LandingPage/lp_community_ideas.png';
import image1 from '../../../Assets/LandingPage/lp_student_collaboration.png';
import image2 from '../../../Assets/LandingPage/lp_project_support.png';

const items = [
    {
        icon: <LightbulbRoundedIcon />,
        title: 'Community Ideas',
        description:
            'Local entrepreneurs, organizations, and citizens can post their innovative ideas and challenges for students to explore.',
        image: ciImage,
        position: 'center',
        backgroundSize: '70%', // or '60%', '100%' etc.
    },
    {
        icon: <GroupsRoundedIcon />,
        title: 'Student Collaboration',
        description:
            'Students discover inspiring ideas and join interdisciplinary teams to contribute with their skills and creativity.',
        image: image1,
        position: 'center top 30%',
        backgroundSize: '70%', // or '60%', '100%' etc.

    },
    {
        icon: <VolunteerActivismRoundedIcon />,
        title: 'Project Support',
        description:
            'Teams receive access to mentors, events, and learning resources to help bring ideas to life and solve real-world problems.',
        image: image2,
        position: 'center top 20%',
    },
];

const Chip = styled(MuiChip)(({ theme }) => ({
    '&.MuiChip-filled': {
        background: 'linear-gradient(to bottom right, hsl(210, 98%, 48%), hsl(210, 98%, 35%))',
        color: '#fff',
        '& .MuiChip-label': {
            color: '#fff',
        },
    },
}));

function MobileLayout({ selectedItemIndex, handleItemClick, selectedFeature }) {
    const theme = useTheme();
    const current = items[selectedItemIndex];

    return (
        <Box sx={{ display: { xs: 'flex', sm: 'none' }, flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', gap: 2, overflow: 'auto' }}>
                {items.map(({ title }, index) => (
                    <Chip
                        size="medium"
                        key={index}
                        label={title}
                        onClick={() => handleItemClick(index)}
                        className={selectedItemIndex === index ? 'MuiChip-filled' : ''}
                    />
                ))}
            </Box>
            <Card variant="outlined">
                <Box
                    sx={(theme) => ({
                        mb: 2,
                        backgroundSize: 'cover',
                        backgroundPosition: current.position,
                        minHeight: 280,
                        backgroundImage: `url(${current.image})`,
                    })}
                />
                <Box sx={{ px: 2, pb: 2 }}>
                    <Typography gutterBottom sx={{ color: 'text.primary', fontWeight: 'medium' }}>
                        {selectedFeature.title}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
                        {selectedFeature.description}
                    </Typography>
                </Box>
            </Card>
        </Box>
    );
}

MobileLayout.propTypes = {
    handleItemClick: PropTypes.func.isRequired,
    selectedFeature: PropTypes.object.isRequired,
    selectedItemIndex: PropTypes.number.isRequired,
};

export { MobileLayout };

export default function Features() {
    const [selectedItemIndex, setSelectedItemIndex] = React.useState(0);
    const selectedFeature = items[selectedItemIndex];

    return (
        <Container id="features" sx={{ py: { xs: 8, sm: 16 } }}>
            <Box sx={{ width: { sm: '100%', md: '60%' } }}>
                <Typography component="h2" variant="h4" gutterBottom sx={{ color: 'text.primary' }}>
                    How the platform works
                </Typography>
                <Typography variant="body1" sx={{ color: 'text.secondary', mb: { xs: 2, sm: 4 } }}>
                    Discover how students and the local community collaborate to solve real-world challenges through innovation.
                </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row-reverse' }, gap: 2 }}>
                <div>
                    <Box
                        sx={{ display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', gap: 2, height: '100%' }}
                    >
                        {items.map(({ icon, title, description }, index) => (
                            <Box
                                key={index}
                                component={Button}
                                onClick={() => setSelectedItemIndex(index)}
                                sx={[
                                    (theme) => ({
                                        p: 2,
                                        height: '100%',
                                        width: '100%',
                                        '&:hover': {
                                            backgroundColor: (theme.vars || theme).palette.action.hover,
                                        },
                                    }),
                                    selectedItemIndex === index && {
                                        backgroundColor: 'action.selected',
                                    },
                                ]}
                            >
                                <Box
                                    sx={{
                                        width: '100%',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'left',
                                        gap: 1,
                                        textAlign: 'left',
                                        textTransform: 'none',
                                        color: selectedItemIndex === index ? 'text.primary' : 'text.secondary',
                                    }}
                                >
                                    {icon}
                                    <Typography variant="h6">{title}</Typography>
                                    <Typography variant="body2">{description}</Typography>
                                </Box>
                            </Box>
                        ))}
                    </Box>
                    <MobileLayout
                        selectedItemIndex={selectedItemIndex}
                        handleItemClick={setSelectedItemIndex}
                        selectedFeature={selectedFeature}
                    />
                </div>

                <Box
                    sx={{
                        display: { xs: 'none', sm: 'flex' },
                        width: { xs: '100%', md: '70%' },
                        height: 'var(--items-image-height)',
                    }}
                >
                    <Card
                        variant="outlined"
                        sx={{ height: '100%', width: '100%', display: { xs: 'none', sm: 'flex' }, pointerEvents: 'none' }}
                    >
                        <Box
                            sx={(theme) => ({
                                width: '100%',
                                height: '100%',
                                backgroundSize: 'cover',
                                backgroundPosition: items[selectedItemIndex].position,
                                backgroundRepeat: 'no-repeat',
                                backgroundImage: `url(${items[selectedItemIndex].image})`,
                            })}
                        />
                    </Card>
                </Box>
            </Box>
        </Container>
    );
}