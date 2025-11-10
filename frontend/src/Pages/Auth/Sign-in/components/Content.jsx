import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AutoFixHighRoundedIcon from '@mui/icons-material/AutoFixHighRounded';
import ConstructionRoundedIcon from '@mui/icons-material/ConstructionRounded';
import SettingsSuggestRoundedIcon from '@mui/icons-material/SettingsSuggestRounded';
import ThumbUpAltRoundedIcon from '@mui/icons-material/ThumbUpAltRounded';

const items = [
  {
    icon: <SettingsSuggestRoundedIcon color="primary" />,
    title: 'Community-powered innovation',
    description: 'Share your ideas and turn them into reality with the support of local innovators and community members.',
  },
  {
    icon: <ConstructionRoundedIcon color="primary" />,
    title: 'Build together',
    description: 'Collaborate on projects that matter — from concept to implementation — with passionate individuals from Timișoara.',
  },
  {
    icon: <ThumbUpAltRoundedIcon color="primary" />,
    title: 'Real impact',
    description: 'Join forces with others and contribute to meaningful initiatives that shape the future of your city.',
  },
  {
    icon: <AutoFixHighRoundedIcon color="primary" />,
    title: 'Innovators welcome',
    description: 'Whether you have a vision or want to be part of one, our platform is built to support bold ideas and collaboration.',
  },
];

export default function Content() {
  return (
      <Stack sx={{ gap: 4, maxWidth: 600, width: '100%' }}>
        {items.map((item, i) => (
            <Stack key={i} direction="row" spacing={2}>
              {item.icon}
              <Box>
                <Typography fontWeight="bold" variant="h6">
                  {item.title}
                </Typography>
                <Typography color="text.secondary">{item.description}</Typography>
              </Box>
            </Stack>
        ))}
      </Stack>
  );
}
