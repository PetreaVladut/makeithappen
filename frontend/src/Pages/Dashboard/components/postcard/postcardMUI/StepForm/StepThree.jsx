import React, { useEffect, useState } from "react";
import {
    Typography,
    Box,
    Button,
    Stack,
    useTheme,
} from "@mui/material";
import {
    Unstable_NumberInput as BaseNumberInput,
} from '@mui/base/Unstable_NumberInput';
import { styled } from '@mui/system';
import RemoveIcon from '@mui/icons-material/Remove';
import AddIcon from '@mui/icons-material/Add';
import GpsFixed from '@mui/icons-material/GpsFixed';

const StepThree = ({ data = {}, setData, errors = {}, onPreview, categorySettings }) => {
    const theme = useTheme();
    const applicationMode = categorySettings?.application_mode || 'both';
    const individualOnly = applicationMode === 'individual_only';
    const teamOnly = applicationMode === 'team_only';
    const isInitiator = data?.userRole === 'initiator';
    const categoryMinTeamSize = Number(categorySettings?.min_team_size);
    const hasCategoryMinTeamSize = Boolean(
        categorySettings?.team_size_restrictions
        && Number.isInteger(categoryMinTeamSize)
        && categoryMinTeamSize > 0
    );
    const minimumParticipants = (isInitiator && hasCategoryMinTeamSize)
        ? categoryMinTeamSize
        : (teamOnly ? 2 : 1);

    useEffect(() => {
        const currentTeamSize = Number.isInteger(data.teamSize) ? data.teamSize : minimumParticipants;
        if (!Number.isInteger(data.teamSize) || currentTeamSize < minimumParticipants) {
            setData(prev => ({ ...prev, teamSize: minimumParticipants }));
        }
    }, [data.teamSize, setData, minimumParticipants]);

    return (
        <Box sx={{ width: "100%", maxWidth: 550, mx: "auto", px: 2, mt: 15 }}>
            <Typography
                variant="h5"
                textAlign="center"
                mb={2}
                fontWeight={600}
                color="#fff"
            >
                <GpsFixed sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 20, color: '#9c27b0' }} />
                Final Step: Define Your Team
            </Typography>

            {individualOnly && (
                <Typography variant="body2" color="rgba(255,255,255,0.8)" textAlign="center" mb={2}>
                    This category allows only individual applications. Set how many participants you need (each will be one individual).
                </Typography>
            )}
            {teamOnly && (
                <Typography variant="body2" color="rgba(255,255,255,0.8)" textAlign="center" mb={2}>
                    This category allows only team applications. Minimum team size is {minimumParticipants}.
                </Typography>
            )}

            <Typography variant="subtitle1" color="rgba(255,255,255,0.95)" textAlign="center" mb={1.5} fontWeight={500}>
                How many members do you need for your project?
            </Typography>

            <NumberInput
                aria-label="Participants needed"
                min={minimumParticipants}
                max={99}
                value={Number.isInteger(data.teamSize) ? data.teamSize : minimumParticipants}
                onChange={(_, val) => {
                    const safeValue = typeof val === "number" && !isNaN(val) ? val : minimumParticipants;
                    const clamped = Math.max(minimumParticipants, safeValue);
                    setData({ ...data, teamSize: clamped });
                }}
            />

            {!individualOnly && !teamOnly && (
                <Typography variant="body2" color="rgba(255,255,255,0.75)" textAlign="center" mt={2} sx={{ maxWidth: 420, mx: 'auto' }}>
                    How it works: this is the total number of participants you need. It can be filled by any combination of individual applications and teams. For example, if you set 10 members, you could accept 6 individual applicants and 1 team of 4 people.
                </Typography>
            )}
            {individualOnly && (
                <Typography variant="body2" color="rgba(255,255,255,0.75)" textAlign="center" mt={2} sx={{ maxWidth: 420, mx: 'auto' }}>
                    This is the total number of participants you need. It will be filled by individual applicants (e.g. 5 participants = 5 individual applicants).
                </Typography>
            )}
            {teamOnly && (
                <Typography variant="body2" color="rgba(255,255,255,0.75)" textAlign="center" mt={2} sx={{ maxWidth: 420, mx: 'auto' }}>
                    This is the total number of participants you need. It will be filled by one or more accepted teams (e.g. 2 teams of 5 = 10 members).
                </Typography>
            )}

            {errors.teamSize && (
                <Typography variant="caption" color="error" mt={1} display="block" textAlign="center">
                    {errors.teamSize}
                </Typography>
            )}

            <Stack direction="row" justifyContent="center" mt={3}>
                <Button
                    variant="contained"
                    size="large"
                    onClick={onPreview}
                    sx={{
                        px: 4,
                        py: 1.5,
                        fontWeight: 600,
                        color: "white !important",
                        border: "none !important",
                        borderBottom: "none !important",
                        outline: "none !important",
                        backgroundImage: "linear-gradient(90deg, #064b76 0%, #3daa4a 50%, #064b76 100%) !important",
                        backgroundSize: "200% auto !important",
                        boxShadow: "0 4px 12px rgba(6, 75, 118, 0.4) !important",
                        transition: "background-position 0.5s ease, box-shadow 0.3s ease",
                        "&:hover": {
                            backgroundPosition: "right center !important",
                            boxShadow: "0 6px 16px rgba(61, 170, 74, 0.4) !important",
                        }
                    }}
                >
                    Preview Project
                </Button>
            </Stack>
        </Box>
    );
};

const NumberInput = React.forwardRef(function CustomNumberInput(props, ref) {
    return (
        <BaseNumberInput
            slots={{
                root: StyledInputRoot,
                input: StyledInput,
                incrementButton: StyledButton,
                decrementButton: StyledButton,
            }}
            slotProps={{
                incrementButton: {
                    children: <AddIcon fontSize="small" />,
                    className: 'increment',
                },
                decrementButton: {
                    children: <RemoveIcon fontSize="small" />,
                },
            }}
            {...props}
            ref={ref}
        />
    );
});

const grey = {
    50: '#F3F6F9',
    100: '#E5EAF2',
    200: '#DAE2ED',
    300: '#C7D0DD',
    400: '#B0B8C4',
    500: '#9DA8B7',
    600: '#6B7A90',
    700: '#434D5B',
    800: '#303740',
    900: '#1C2025',
};

const StyledInputRoot = styled('div')(
    ({ theme }) => `
  font-family: 'IBM Plex Sans', sans-serif;
  font-weight: 400;
  color: ${theme.palette.mode === 'dark' ? grey[300] : grey[500]};
  display: flex;
  flex-flow: row nowrap;
  justify-content: center;
  align-items: center;
`
);

const StyledInput = styled('input')(
    ({ theme }) => `
  font-size: 0.875rem;
  font-family: inherit;
  font-weight: 400;
  line-height: 1.375;
  color: white;
  background: #1e2a3a;
  border: 1px solid rgba(255,255,255,0.2);
  box-shadow: 0 2px 4px rgba(0,0,0, 0.5);
  border-radius: 8px;
  margin: 0 8px;
  padding: 10px 12px;
  outline: 0;
  min-width: 0;
  width: 4rem;
  text-align: center;

  &:hover {
    border-color: rgba(255,255,255,0.4);
  }

  &:focus {
    border-color: #3daa4a;
  }

  &:focus-visible {
    outline: 0;
  }
`
);

const StyledButton = styled('button')(
    ({ theme }) => `
  font-family: 'IBM Plex Sans', sans-serif;
  font-size: 0.875rem;
  box-sizing: border-box;
  line-height: 1.5;
  border: 1px solid;
  border-radius: 999px;
  border-color: rgba(255,255,255,0.2);
  background: #1e2a3a;
  color: white;
  width: 32px;
  height: 32px;
  display: flex;
  flex-flow: row nowrap;
  justify-content: center;
  align-items: center;
  transition-property: all;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 120ms;

  &:hover {
    cursor: pointer;
    background: #064b76;
    border-color: #3daa4a;
    color: #fff;
  }

  &:focus-visible {
    outline: 0;
  }

  &.increment {
    order: 1;
  }
`
);

export default StepThree;
