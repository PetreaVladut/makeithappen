import * as React from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  CardContent,
  Container,
  Divider,
  Grid,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';

import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';


const tiers = [
  {
    title: 'For Students',
    description: [
      'Discover community ideas',
      'Collaborate with peers',
      'Build real-world projects',
      'Grow your portfolio',
    ],
    buttonText: 'Explore Opportunities',
    buttonVariant: 'outlined',
    buttonColor: 'primary',
    intro: 'Gain hands-on experience by joining real interdisciplinary teams working on local challenges.',
    modalContent: 'As a student, you’ll join projects, collaborate with peers, and develop a strong portfolio while making a difference.',
  },
  {
    title: 'For Contributors',
    description: [
      'Post challenges',
      'Mentor student teams',
      'Share expertise',
      'Support local innovation',
    ],
    buttonText: 'Post an Idea',
    buttonVariant: 'contained',
    buttonColor: 'secondary',
    intro: 'Share your ideas, connect with students, and guide innovation in Timișoara.',
    modalContent: 'As a contributor, you can inspire change by posting challenges and guiding interdisciplinary student teams.',
  },
  {
    title: 'For Partners',
    description: [
      'Strategic collaboration',
      'Promote regional solutions',
      'Engage with students',
      'Showcase impact',
    ],
    buttonText: 'Become a Partner',
    buttonVariant: 'outlined',
    buttonColor: 'primary',
    intro: 'Collaborate on long-term initiatives and amplify regional impact through innovation.',
    modalContent: 'Partner with us to drive long-term community impact, connect with youth talent, and promote innovation.',
  },
];

export default function Pricing() {
  const navigate = useNavigate();

  const [openIndex, setOpenIndex] = React.useState(null);

  const handleOpen = (index) => setOpenIndex(index);
  const handleClose = () => setOpenIndex(null);

  return (
      <Container
          id="pricing"
          sx={{
            pt: { xs: 4, sm: 12 },
            pb: { xs: 8, sm: 16 },
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: { xs: 3, sm: 6 },
          }}
      >
        <Box sx={{ width: { sm: '100%', md: '60%' }, textAlign: { sm: 'left', md: 'center' } }}>
          <Typography component="h2" variant="h4" gutterBottom sx={{ color: 'text.primary' }}>
            Get Involved
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary' }}>
            This platform connects students, local changemakers, and organizations to turn ideas
            into impactful projects. Choose the role that fits your contribution and get involved.
          </Typography>
        </Box>

        <Grid container spacing={3} sx={{ justifyContent: 'center', width: '100%' }}>
          {tiers.map((tier, index) => (
              <Grid key={tier.title} size={{ xs: 12, sm: 6, md: 4 }}>
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.15 }}
                    viewport={{ once: true }}
                    style={{ height: '100%' }}
                >
                  <Card
                      sx={{
                        p: 2,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                        transition: 'transform 0.3s, box-shadow 0.3s, border 0.3s',
                        borderRadius: 4,
                        border: '1px solid transparent',
                        backgroundClip: 'padding-box',
                        '&:hover': {
                          transform: 'translateY(-6px) scale(1.02)',
                          boxShadow:
                              '0 0 0 2px hsla(210, 100%, 75%, 0.4), 0 10px 30px rgba(0,0,0,0.08)',
                          borderColor: 'hsla(210, 100%, 75%, 0.4)',
                        },
                      }}
                  >

                    <CardContent>
                      <Box
                          sx={{
                            mb: 1,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 2,
                          }}
                      >
                        <Typography component="h3" variant="h6">
                          {tier.title}
                        </Typography>
                        {tier.subheader && (
                            <Chip icon={<AutoAwesomeIcon />} label={tier.subheader} />
                        )}
                      </Box>
                      <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 500, mb: 1, color: 'text.secondary' }}>
                        {tier.intro}
                      </Typography>
                      <Divider sx={{ my: 2, opacity: 0.8 }} />
                      {tier.description.map((line) => (
                          <Box key={line} sx={{ py: 1, display: 'flex', gap: 1.5, alignItems: 'center' }}>
                            <CheckCircleRoundedIcon sx={{ width: 20, color: 'primary.main' }} />
                            <Typography variant="subtitle2" component="span">
                              {line}
                            </Typography>
                          </Box>
                      ))}
                    </CardContent>

                    <motion.div
                        whileHover={{ scale: 1.05 }}
                        transition={{ type: 'spring', stiffness: 300 }}
                    >
                      <Button
                          fullWidth
                          variant={tier.buttonVariant}
                          color={tier.buttonColor}
                          onClick={() => handleOpen(index)}
                      >
                        {tier.buttonText}
                      </Button>
                    </motion.div>
                  </Card>

                  {/* Modal */}
                  <Dialog open={openIndex === index} onClose={handleClose}>
                    <DialogTitle>{tier.title}</DialogTitle>
                    <DialogContent>
                      <Typography variant="body1" sx={{ mt: 1 }}>
                        {tier.modalContent}
                      </Typography>
                    </DialogContent>
                    <DialogActions>
                      <Button onClick={handleClose}>Close</Button>
                      <Button
                          variant="contained"
                          color="primary"
                          onClick={() => {
                            handleClose(); // close the modal
                            navigate('/signup'); // redirect
                          }}
                      >
                        Proceed
                      </Button>

                    </DialogActions>
                  </Dialog>
                </motion.div>
              </Grid>
          ))}
        </Grid>
      </Container>
  );
}
