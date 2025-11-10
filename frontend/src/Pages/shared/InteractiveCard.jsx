import { Card as MuiCard } from '@mui/material';
import { styled } from '@mui/material/styles';

const InteractiveCard = styled(MuiCard)(({ theme }) => ({
    display: 'flex',
    flexDirection: 'column',
    alignSelf: 'center',
    width: '100%',
    padding: theme.spacing(4),
    gap: theme.spacing(2),
    transition: 'box-shadow 0.3s ease',
    boxShadow:
        'hsla(220, 30%, 5%, 0.05) 0px 5px 15px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px',

    [theme.breakpoints.up('sm')]: { width: '450px' },

    '&:hover': {
        boxShadow:
            '0 0 0 2px hsla(210, 100%, 75%, 0.5), 0 10px 30px rgba(0,0,0,0.08)',
    },

    ...theme.applyStyles?.('dark', {
        boxShadow:
            'hsla(220, 30%, 5%, 0.5) 0px 5px 15px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px',
        '&:hover': {
            boxShadow:
                '0 0 0 2px hsla(210, 100%, 70%, 0.5), 0 10px 30px rgba(100,150,255,0.15)',
        },
    }),
}));

export default InteractiveCard;
