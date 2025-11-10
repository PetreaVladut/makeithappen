import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import Diversity2RoundedIcon from '@mui/icons-material/Diversity2Rounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import EmojiObjectsRoundedIcon from '@mui/icons-material/EmojiObjectsRounded';
import VolunteerActivismRoundedIcon from '@mui/icons-material/VolunteerActivismRounded';
import WorkspacePremiumRoundedIcon from '@mui/icons-material/WorkspacePremiumRounded';

import { motion } from 'framer-motion';

const items = [
  {
    icon: <Diversity2RoundedIcon fontSize="large" />,
    title: 'Genuine collaboration',
    description: 'We connect students with local changemakers through real partnerships.',
  },
  {
    icon: <LightbulbOutlinedIcon fontSize="large" />,
    title: 'Real-world projects',
    description: 'Students work on actual community challenges, not classroom simulations.',
  },
  {
    icon: <SchoolRoundedIcon fontSize="large" />,
    title: 'Practical learning',
    description: 'Gain experience that complements your academic path with real skills.',
  },
  {
    icon: <EmojiObjectsRoundedIcon fontSize="large" />,
    title: 'Innovation with impact',
    description: 'Create meaningful solutions for your city — not just experiments.',
  },
  {
    icon: <VolunteerActivismRoundedIcon fontSize="large" />,
    title: 'Constant mentorship',
    description: 'Get guidance from mentors and access helpful resources along the way.',
  },
  {
    icon: <WorkspacePremiumRoundedIcon fontSize="large" />,
    title: 'Build your portfolio',
    description: 'Finished projects become Assets that make your resume stand out.',
  },
];

export default function Highlights() {
  return (
      <Box
          id="highlights"
          sx={{
            pt: { xs: 4, sm: 12 },
            pb: { xs: 8, sm: 16 },
            color: 'white',
            bgcolor: 'transaprent',
          }}
      >
        <Container
            sx={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: { xs: 3, sm: 6 },
            }}
        >
          <Box
              sx={{
                width: { sm: '100%', md: '60%' },
                textAlign: { sm: 'left', md: 'center' },
              }}
          >
            <Typography component="h2" variant="h4" gutterBottom>
              Highlights
            </Typography>
            <Typography variant="body1" sx={{ color: 'grey.400' }}>
              Discover what makes our platform unique: collaboration, real-world experience,
              innovation, mentorship, and long-term value for both students and the community.
            </Typography>
          </Box>

          <Grid container spacing={2}>
            {items.map((item, index) => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                  <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      viewport={{ once: true }}
                      style={{ height: '100%' }}
                  >
                    <Stack
                        direction="column"
                        component={Card}
                        spacing={1}
                        useFlexGap
                        sx={{
                          color: 'inherit',
                          p: 3,
                          height: '100%',
                          backgroundColor: 'grey.800',
                          border: '1px solid transparent',
                          borderRadius: 3,
                          transition: 'transform 0.3s, box-shadow 0.3s, border-color 0.3s, background-color 0.3s',
                          backgroundClip: 'padding-box',
                          '&:hover': {
                            transform: 'translateY(-5px) scale(1.02)',
                            boxShadow: '0 0 0 2px hsla(210, 100%, 70%, 0.4), 0 10px 25px rgba(0,0,0,0.2)',
                            borderColor: 'hsla(210, 100%, 70%, 0.4)',
                            backgroundColor: 'grey.700',
                            cursor: 'pointer',
                          },
                        }}

                    >
                      <Box
                          sx={{
                            opacity: 0.5,
                            transition: 'transform 0.3s ease',
                            '&:hover': {
                              transform: 'scale(1.2) rotate(5deg)',
                              opacity: 1,
                            },
                          }}
                      >
                        {item.icon}
                      </Box>
                      <div>
                        <Typography gutterBottom sx={{ fontWeight: 'medium' }}>
                          {item.title}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'grey.400' }}>
                          {item.description}
                        </Typography>
                      </div>
                    </Stack>
                  </motion.div>
                </Grid>
            ))}
          </Grid>
        </Container>
      </Box>
  );
}
