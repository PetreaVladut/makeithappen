import * as React from 'react';
import PropTypes from 'prop-types';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import CalendarTodayRoundedIcon from '@mui/icons-material/CalendarTodayRounded';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { StaticDatePicker } from '@mui/x-date-pickers/StaticDatePicker';
import { PickersDay } from '@mui/x-date-pickers/PickersDay';
import { createTheme, ThemeProvider } from '@mui/material/styles';

// Blue color used in notifications
const accentBlue = '#2196f3';
const accentBlueHover = '#1976d2';
const acceptedGreen = '#4caf50';

const formatMilestoneDateKey = (value) => {
  if (!value) return '';
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format('YYYY-MM-DD') : '';
};

const getStatusLabel = (status) => {
  switch ((status || '').toLowerCase()) {
    case 'confirmed':
      return 'Confirmed';
    case 'accepted':
      return 'Accepted';
    case 'pending':
      return 'Applied';
    default:
      return 'Tracked';
  }
};

// Custom theme for DatePicker
const calendarTheme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: '#1e2a3a',
      paper: '#1e2a3a',
    },
    text: {
      primary: '#fff',
      secondary: 'rgba(255,255,255,0.7)',
    },
  },
  components: {
    MuiPickersLayout: {
      styleOverrides: {
        root: {
          backgroundColor: '#1e2a3a',
          color: '#fff',
        },
        contentWrapper: {
          backgroundColor: '#1e2a3a',
        },
      },
    },
    MuiDateCalendar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1e2a3a',
        },
      },
    },
    MuiPickersToolbar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1e2a3a',
          color: '#fff',
        },
      },
    },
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

function MilestoneDay(props) {
  const { day, outsideCurrentMonth, milestonesByDate, ...other } = props;
  const dateKey = day.format('YYYY-MM-DD');
  const dayMilestones = outsideCurrentMonth ? [] : (milestonesByDate.get(dateKey) || []);

  const dayButton = (
    <Badge
      overlap="circular"
      max={9}
      invisible={!dayMilestones.length}
      variant={dayMilestones.length > 1 ? 'standard' : 'dot'}
      badgeContent={dayMilestones.length > 1 ? dayMilestones.length : undefined}
      sx={{
        '& .MuiBadge-badge': {
          bgcolor: dayMilestones.some((milestone) => ['accepted', 'confirmed'].includes((milestone.status || '').toLowerCase()))
            ? acceptedGreen
            : accentBlue,
          color: '#fff',
          minWidth: dayMilestones.length > 1 ? 16 : 8,
          height: dayMilestones.length > 1 ? 16 : 8,
          fontSize: '0.6rem',
          fontWeight: 700,
          border: '1px solid rgba(255,255,255,0.28)',
          boxShadow: '0 0 0 1px rgba(0,0,0,0.28)',
        },
      }}
    >
      <PickersDay
        {...other}
        day={day}
        outsideCurrentMonth={outsideCurrentMonth}
        sx={dayMilestones.length > 0 ? {
          boxShadow: `inset 0 0 0 1px ${dayMilestones.some((milestone) => ['accepted', 'confirmed'].includes((milestone.status || '').toLowerCase())) ? acceptedGreen : accentBlue}`,
        } : undefined}
      />
    </Badge>
  );

  if (!dayMilestones.length) {
    return dayButton;
  }

  return (
    <Tooltip
      arrow
      placement="top"
      slotProps={{
        tooltip: {
          sx: {
            maxWidth: 280,
            bgcolor: '#132031',
            border: '1px solid rgba(255,255,255,0.12)',
            boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
          },
        },
        arrow: {
          sx: { color: '#132031' },
        },
      }}
      title={(
        <Stack spacing={0.85} sx={{ py: 0.35 }}>
          {dayMilestones.map((milestone) => (
            <Box key={milestone.id}>
              <Typography variant="caption" sx={{ display: 'block', color: '#fff', fontWeight: 700 }}>
                {milestone.challengeTitle}
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', color: 'rgba(255,255,255,0.88)' }}>
                {milestone.title}{milestone.isDeadline ? ' • Deadline' : ''}
              </Typography>
              <Typography variant="caption" sx={{ color: (milestone.status === 'accepted' || milestone.status === 'confirmed') ? '#81c784' : '#90caf9' }}>
                {getStatusLabel(milestone.status)}
              </Typography>
            </Box>
          ))}
        </Stack>
      )}
    >
      {dayButton}
    </Tooltip>
  );
}

MilestoneDay.propTypes = {
  day: PropTypes.object.isRequired,
  milestonesByDate: PropTypes.object.isRequired,
  outsideCurrentMonth: PropTypes.bool,
};

export default function CustomDatePicker({ milestones = [], inline = false }) {
  const [value, setValue] = React.useState(dayjs());
  const [open, setOpen] = React.useState(false);
  const milestonesByDate = React.useMemo(() => {
    const grouped = new Map();

    milestones.forEach((milestone) => {
      const dateKey = formatMilestoneDateKey(milestone?.date);
      if (!dateKey) return;

      if (!grouped.has(dateKey)) {
        grouped.set(dateKey, []);
      }

      grouped.get(dateKey).push(milestone);
    });

    return grouped;
  }, [milestones]);

  return (
    <ThemeProvider theme={calendarTheme}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        {inline ? (
          <StaticDatePicker
            displayStaticWrapperAs="desktop"
            value={value}
            onChange={(newValue) => setValue(newValue)}
            slots={{ day: MilestoneDay }}
            slotProps={{
              day: { milestonesByDate },
              nextIconButton: { size: 'small' },
              previousIconButton: { size: 'small' },
              actionBar: { actions: [] },
            }}
            views={['day', 'month', 'year']}
            sx={{
              width: '100%',
              '& .MuiPickersLayout-root': {
                backgroundColor: '#1e2a3a',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '12px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                minWidth: 0,
              },
              '& .MuiPickersLayout-contentWrapper': {
                backgroundColor: '#1e2a3a',
              },
              '& .MuiDateCalendar-root': {
                width: '100%',
                maxWidth: '100%',
                backgroundColor: '#1e2a3a',
              },
              '& .MuiPickersToolbar-root': {
                backgroundColor: '#1e2a3a',
                color: '#fff',
              },
              '& .MuiDayCalendar-weekDayLabel': {
                color: 'rgba(255,255,255,0.6)',
              },
              '& .MuiPickersCalendarHeader-label': {
                color: '#fff',
                fontWeight: 600,
              },
              '& .MuiPickersArrowSwitcher-button': {
                color: '#fff',
                backgroundColor: '#3a5a8a',
                borderRadius: '8px',
                '&:hover': {
                  backgroundColor: '#4a6a9a',
                },
              },
              '& .MuiPickersCalendarHeader-switchViewButton': {
                color: '#fff',
                backgroundColor: '#3a5a8a',
                borderRadius: '8px',
                '&:hover': {
                  backgroundColor: '#4a6a9a',
                },
              },
            }}
          />
        ) : (
          <DatePicker
            value={value}
            label={value ? value.format('MMM DD, YYYY') : ''}
            onChange={(newValue) => setValue(newValue)}
            slots={{ field: ButtonField, day: MilestoneDay }}
            slotProps={{
              field: { setOpen },
              day: { milestonesByDate },
              nextIconButton: { size: 'small' },
              previousIconButton: { size: 'small' },
            }}
            open={open}
            onClose={() => setOpen(false)}
            onOpen={() => setOpen(true)}
            views={['day', 'month', 'year']}
          />
        )}
      </LocalizationProvider>
    </ThemeProvider>
  );
}

CustomDatePicker.propTypes = {
  inline: PropTypes.bool,
  milestones: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string,
    date: PropTypes.string,
    title: PropTypes.string,
    challengeTitle: PropTypes.string,
    status: PropTypes.string,
    isDeadline: PropTypes.bool,
  })),
};
