import * as React from 'react';
import PropTypes from 'prop-types';
import dayjs from 'dayjs';
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import CalendarTodayRoundedIcon from '@mui/icons-material/CalendarTodayRounded';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { createTheme, ThemeProvider } from '@mui/material/styles';

// Blue color used in notifications
const accentBlue = '#2196f3';
const accentBlueHover = '#1976d2';

// Custom theme for DatePicker
const calendarTheme = createTheme({
  components: {
    MuiPickersPopper: {
      styleOverrides: {
        paper: {
          backgroundColor: '#1e2a3a',
          border: '1px solid rgba(255,255,255,0.2)',
          borderRadius: '12px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        },
      },
    },
    MuiPickersDay: {
      styleOverrides: {
        root: {
          color: '#fff',
          '&:hover': {
            backgroundColor: 'rgba(33, 150, 243, 0.2)',
          },
          '&.Mui-selected': {
            backgroundColor: accentBlue,
            color: '#fff',
            '&:hover': {
              backgroundColor: accentBlueHover,
            },
            '&:focus': {
              backgroundColor: accentBlue,
            },
          },
          '&.MuiPickersDay-today': {
            border: `1px solid ${accentBlue}`,
            color: '#fff',
            '&:not(.Mui-selected)': {
              backgroundColor: 'transparent',
            },
            '&.Mui-selected': {
              backgroundColor: accentBlue,
              color: '#fff',
            },
          },
        },
      },
    },
    MuiDayCalendar: {
      styleOverrides: {
        weekDayLabel: {
          color: 'rgba(255,255,255,0.5)',
        },
      },
    },
    MuiPickersCalendarHeader: {
      styleOverrides: {
        label: {
          color: '#fff',
          fontWeight: 500,
        },
        switchViewButton: {
          color: '#fff',
          backgroundColor: '#3a5a8a',
          borderRadius: '8px',
          padding: '4px',
          '&:hover': {
            backgroundColor: '#4a6a9a',
          },
        },
      },
    },
    MuiPickersArrowSwitcher: {
      styleOverrides: {
        button: {
          color: '#fff',
          backgroundColor: '#3a5a8a',
          borderRadius: '8px',
          margin: '0 2px',
          '&:hover': {
            backgroundColor: '#4a6a9a',
          },
          '&.Mui-disabled': {
            color: 'rgba(255,255,255,0.3)',
            backgroundColor: '#2a3a4a',
          },
        },
      },
    },
    MuiYearCalendar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1e2a3a',
        },
      },
    },
    MuiPickersYear: {
      styleOverrides: {
        yearButton: {
          color: '#fff',
          '&:hover': {
            backgroundColor: 'rgba(33, 150, 243, 0.2)',
          },
          '&.Mui-selected': {
            backgroundColor: accentBlue,
            color: '#fff',
          },
        },
      },
    },
    MuiMonthCalendar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1e2a3a',
        },
      },
    },
    MuiPickersMonth: {
      styleOverrides: {
        monthButton: {
          color: '#fff',
          '&:hover': {
            backgroundColor: 'rgba(33, 150, 243, 0.2)',
          },
          '&.Mui-selected': {
            backgroundColor: accentBlue,
            color: '#fff',
          },
        },
      },
    },
  },
});

function ButtonField(props) {
  const {
    setOpen,
    label,
    id,
    disabled,
    InputProps: { ref } = {},
    inputProps: { 'aria-label': ariaLabel } = {},
  } = props;

  return (
    <Box
      component="button"
      id={id}
      disabled={disabled}
      ref={ref}
      aria-label={ariaLabel}
      onClick={() => setOpen?.((prev) => !prev)}
      style={{
        minWidth: 'fit-content',
        height: '42px',
        borderRadius: '50px',
        backgroundColor: '#1e2a3a',
        border: '1px solid rgba(255,255,255,0.2)',
        color: '#fff',
        paddingLeft: '20px',
        paddingRight: '20px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        cursor: 'pointer',
        fontSize: '0.8125rem',
        fontWeight: 500,
        fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
        textTransform: 'none',
        transition: 'all 0.3s ease',
      }}
      sx={{
        '&:hover': {
          backgroundColor: '#2a3a4a !important',
          borderColor: 'rgba(255,255,255,0.4)',
        },
      }}
    >
      <CalendarTodayRoundedIcon fontSize="small" sx={{ color: 'rgba(255,255,255,0.7)' }} />
      {label ? `${label}` : 'Pick a date'}
    </Box>
  );
}

ButtonField.propTypes = {
  disabled: PropTypes.bool,
  id: PropTypes.string,
  inputProps: PropTypes.shape({
    'aria-label': PropTypes.string,
  }),
  InputProps: PropTypes.shape({
    endAdornment: PropTypes.node,
    startAdornment: PropTypes.node,
  }),
  label: PropTypes.node,
  setOpen: PropTypes.func,
};

export default function CustomDatePicker() {
  const [value, setValue] = React.useState(dayjs());
  const [open, setOpen] = React.useState(false);

  return (
    <ThemeProvider theme={calendarTheme}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <DatePicker
          value={value}
          label={value ? value.format('MMM DD, YYYY') : ''}
          onChange={(newValue) => setValue(newValue)}
          slots={{ field: ButtonField }}
          slotProps={{
            field: { setOpen },
            nextIconButton: { size: 'small' },
            previousIconButton: { size: 'small' },
          }}
          open={open}
          onClose={() => setOpen(false)}
          onOpen={() => setOpen(true)}
          views={['day', 'month', 'year']}
        />
      </LocalizationProvider>
    </ThemeProvider>
  );
}
