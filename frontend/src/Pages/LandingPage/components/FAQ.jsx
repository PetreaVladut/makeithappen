import * as React from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Container,
  Typography
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { styled } from '@mui/material/styles';

const StyledAccordion = styled(Accordion)(({ theme }) => ({
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  marginBottom: theme.spacing(1),
  transition: 'all 0.3s ease',
  '&.Mui-expanded': {
    backgroundColor: theme.palette.action.hover,
    boxShadow: theme.shadows[1],
  },
  '&:hover': {
    borderColor: 'hsla(210, 100%, 75%, 0.4)',
    boxShadow: '0 0 0 2px hsla(210, 100%, 75%, 0.4), 0 4px 20px rgba(0,0,0,0.08)',
  },
}));

const StyledExpandMoreIcon = styled(ExpandMoreIcon)(({ theme, expanded }) => ({
  transition: 'transform 0.3s ease',
  transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
}));

export default function FAQ() {
  const [expanded, setExpanded] = React.useState(null);

  const handleChange = (panel) => (event, isExpanded) => {
    setExpanded(isExpanded ? panel : null);
  };

  const questions = [
    {
      id: 'panel1',
      question: 'How can I post an idea on the platform?',
      answer:
          'Create an account as an organization or individual, go to the “Submit an Idea” section, and fill out the form with relevant details. Once approved, your idea will be visible to students.',
    },
    {
      id: 'panel2',
      question: 'Do students need to have prior experience?',
      answer:
          'Not at all. The platform welcomes both beginners and advanced students. Each idea specifies the preferred level of experience and relevant skills.',
    },
    {
      id: 'panel3',
      question: 'What support is available during project implementation?',
      answer:
          'Teams benefit from mentorship sessions, educational resources, and access to community events to help them develop and implement their solutions effectively.',
    },
    {
      id: 'panel4',
      question: 'Is the platform free to use?',
      answer:
          'Yes. All core features—posting ideas, applying to projects, and using community support—are completely free for both students and idea contributors.',
    },
  ];

  return (
      <Container
          id="faq"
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
        <Typography
            component="h2"
            variant="h4"
            sx={{
              color: 'text.primary',
              width: { sm: '100%', md: '60%' },
              textAlign: { sm: 'left', md: 'center' },
            }}
        >
          Frequently Asked Questions
        </Typography>

        <Box sx={{ width: '100%' }}>
          {questions.map(({ id, question, answer }) => (
              <StyledAccordion
                  key={id}
                  expanded={expanded === id}
                  onChange={handleChange(id)}
              >
                <AccordionSummary
                    expandIcon={
                      <StyledExpandMoreIcon expanded={expanded === id ? 1 : 0} />
                    }
                    id={`${id}-header`}
                >
                  <Typography component="span" variant="subtitle2">
                    {question}
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography
                      variant="body2"
                      sx={{ maxWidth: { sm: '100%', md: '70%' } }}
                  >
                    {answer}
                  </Typography>
                </AccordionDetails>
              </StyledAccordion>
          ))}
        </Box>
      </Container>
  );
}
