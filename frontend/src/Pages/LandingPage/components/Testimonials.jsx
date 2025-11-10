import EmojiObjectsIcon from '@mui/icons-material/EmojiObjects';
import GroupWorkIcon from '@mui/icons-material/GroupWork';
import StarOutlineIcon from '@mui/icons-material/StarOutline';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import DevicesOtherIcon from '@mui/icons-material/DevicesOther';
import {Avatar, Card, CardContent, CardHeader, Typography, Container, Box} from "@mui/material";
import {useTheme} from "@mui/system";
import Grid from "@mui/material/Grid";

const userTestimonials = [
  {
    avatar: (
        <Avatar sx={{ bgcolor: 'primary.light', width: 48, height: 48 }}>
          <EmojiObjectsIcon />
        </Avatar>
    ),
    name: 'Empowering Innovation',
    occupation: 'Idea to Impact',
    testimonial:
        'The platform supports the transformation of local ideas into actionable, innovative solutions by connecting them with student creativity.',
  },
  {
    avatar: (
        <Avatar sx={{ bgcolor: 'success.light', width: 48, height: 48 }}>
          <GroupWorkIcon />
        </Avatar>
    ),
    name: 'How the Platform Works',
    occupation: 'Collaboration Flow',
    testimonial:
        'Community members propose real challenges. Students explore them, apply, and co-develop responses in interdisciplinary teams.',
  },
  {
    avatar: (
        <Avatar sx={{ bgcolor: 'warning.light', width: 48, height: 48 }}>
          <StarOutlineIcon />
        </Avatar>
    ),
    name: 'Project Highlights',
    occupation: 'Real Case Examples',
    testimonial:
        'Explore inspiring initiatives launched through the platform—from sustainability campaigns to social inclusion projects.',
  },
  {
    avatar: (
        <Avatar sx={{ bgcolor: 'info.light', width: 48, height: 48 }}>
          <HowToRegIcon />
        </Avatar>
    ),
    name: 'Get Involved',
    occupation: 'Join the Movement',
    testimonial:
        'Whether you are a student, a professional, or part of an organization, this is your space to connect and create value.',
  },
  {
    avatar: (
        <Avatar sx={{ bgcolor: 'secondary.light', width: 48, height: 48 }}>
          <HelpOutlineIcon />
        </Avatar>
    ),
    name: 'FAQs',
    occupation: 'Quick Answers',
    testimonial:
        'Learn how to post an idea, how student applications work, and what support is provided throughout your journey.',
  },
  {
    avatar: (
        <Avatar sx={{ bgcolor: 'error.light', width: 48, height: 48 }}>
          <DevicesOtherIcon />
        </Avatar>
    ),
    name: 'Technology for Good',
    occupation: 'Digital Tools',
    testimonial:
        'Discover how students use digital skills and emerging technologies to develop community-driven and scalable solutions.',
  },
];

const logoStyle = {
  width: '64px',
  opacity: 0.3,
};

export default function Testimonials() {
  const theme = useTheme();

  return (
      <Container
          id="testimonials"
          sx={{
            pt: { xs: 4, sm: 12 },
            pb: { xs: 8, sm: 16 },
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
          <Typography
              component="h2"
              variant="h4"
              gutterBottom
              sx={{ color: 'text.primary' }}
          >
            Innovation in action
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary' }}>
            Every idea starts with a spark. Here’s how local changemakers, students, and partners are transforming
            inspiration into real-world innovation. From tech for good to community-led projects, discover the stories
            behind our movement and the people driving it forward.
          </Typography>
        </Box>
        <Grid container spacing={2}>
          {userTestimonials.map((testimonial, index) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index} sx={{ display: 'flex' }}>
                <Card
                    variant="outlined"
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      flexGrow: 1,
                      transition: 'transform 0.3s, box-shadow 0.3s',
                      '&:hover': {
                        transform: 'translateY(-5px)',
                        boxShadow: '0 0 0 2px hsla(210, 100%, 70%, 0.4), 0 8px 20px rgba(0,0,0,0.15)',
                        borderColor: 'hsla(210, 100%, 70%, 0.4)',
                        cursor: 'pointer',
                      },
                    }}
                >

                  <CardContent>
                    <Typography
                        variant="body1"
                        gutterBottom
                        sx={{ color: 'text.secondary' }}
                    >
                      {testimonial.testimonial}
                    </Typography>
                  </CardContent>
                  <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                      }}
                  >
                    <CardHeader
                        avatar={testimonial.avatar}
                        title={testimonial.name}
                        subheader={testimonial.occupation}
                    />

                  </Box>
                </Card>
              </Grid>
          ))}
        </Grid>
      </Container>
  );
}
