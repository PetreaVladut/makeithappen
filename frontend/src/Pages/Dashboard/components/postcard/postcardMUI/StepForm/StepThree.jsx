import React, { useEffect } from "react";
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

const StepThree = ({ data = {}, setData, errors = {}, onPreview }) => {
    const theme = useTheme();
    const isDark = theme.palette.mode === "dark";

    useEffect(() => {
        if (!Number.isInteger(data.teamSize)) {
            setData(prev => ({ ...prev, teamSize: 1 }));
        }
    }, [data.teamSize, setData]);


    return (
        <Box sx={{ width: "100%", maxWidth: 500, mx: "auto", px: 2, mt: 15 }}>
            <Typography
                variant="h5"
                textAlign="center"
                mb={3}
                fontWeight={600}
                color="#fff"
            >
                <GpsFixed sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 20, color: '#9c27b0' }} />
                Final Step: Define Your Team
            </Typography>

            <NumberInput
                aria-label="Team Members Needed"
                min={1}
                max={99}
                value={Number.isInteger(data.teamSize) ? data.teamSize : 1}
                onChange={(_, val) => {
                    const safeValue = typeof val === "number" && !isNaN(val) ? val : 1;
                    setData({ ...data, teamSize: safeValue });
                }}

            />

            {errors.teamSize && (
                <Typography variant="caption" color="error" mt={1} display="block" textAlign="center">
                    {errors.teamSize}
                </Typography>
            )}

            <Stack direction="row" justifyContent="center" mt={4}>
                <Button
                    variant="contained"
                    color="success"
                    size="large"
                    onClick={onPreview}
                    sx={{ px: 4, py: 1.5, fontWeight: 600 }}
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

const blue = {
    100: '#daecff',
    200: '#b6daff',
    300: '#66b2ff',
    400: '#3399ff',
    500: '#007fff',
    600: '#0072e5',
    700: '#0059B2',
    800: '#004c99',
};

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
  color: ${theme.palette.mode === 'dark' ? grey[300] : grey[900]};
  background: ${theme.palette.mode === 'dark' ? grey[900] : '#fff'};
  border: 1px solid ${theme.palette.mode === 'dark' ? grey[700] : grey[200]};
  box-shadow: 0 2px 4px ${theme.palette.mode === 'dark' ? 'rgba(0,0,0, 0.5)' : 'rgba(0,0,0, 0.05)'};
  border-radius: 8px;
  margin: 0 8px;
  padding: 10px 12px;
  outline: 0;
  min-width: 0;
  width: 4rem;
  text-align: center;

  &:hover {
    border-color: ${blue[400]};
  }

  &:focus {
    border-color: ${blue[400]};
    box-shadow: 0 0 0 3px ${theme.palette.mode === 'dark' ? blue[700] : blue[200]};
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
  border-color: ${theme.palette.mode === 'dark' ? grey[800] : grey[200]};
  background: ${theme.palette.mode === 'dark' ? grey[900] : grey[50]};
  color: ${theme.palette.mode === 'dark' ? grey[200] : grey[900]};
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
    background: ${theme.palette.mode === 'dark' ? blue[700] : blue[500]};
    border-color: ${theme.palette.mode === 'dark' ? blue[500] : blue[400]};
    color: ${grey[50]};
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
