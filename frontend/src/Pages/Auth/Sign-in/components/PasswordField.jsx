import React, { useEffect, useState } from 'react';
import {
    FormControl,
    FormLabel,
    TextField,
    InputAdornment,
    IconButton,
    Typography
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

export default function PasswordField({
                                          password,
                                          onChange,
                                          showPassword,
                                          toggleShowPassword,
                                          error
                                      }) {
    const [isCapsLock, setIsCapsLock] = useState(false);
    const [touched, setTouched] = useState(false);
    const [focused, setFocused] = useState(false);

    useEffect(() => {
        const handleGlobalKeyDown = (e) => {
            setIsCapsLock(e.getModifierState('CapsLock'));
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, []);

    const handleFocus = () => {
        setTouched(true);
        setFocused(true);
    };

    const handleBlur = () => {
        setFocused(false);
    };

    const handleClipboardBlock = (e) => e.preventDefault();

    return (
        <FormControl error={touched && !!error} fullWidth>
            <FormLabel htmlFor="password">Password</FormLabel>
            <TextField
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={onChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onCopy={handleClipboardBlock}
                onCut={handleClipboardBlock}
                onPaste={handleClipboardBlock}
                required
                variant="outlined"
                autoComplete="off"
                inputProps={{
                    maxLength: 128,
                    autoComplete: 'current-password',
                    onCopy: handleClipboardBlock,
                    onCut: handleClipboardBlock,
                    onPaste: handleClipboardBlock,
                }}
                helperText={
                    touched && focused && isCapsLock ? (
                        <Typography variant="caption" color="warning.main">
                            Warning: Caps Lock is on
                        </Typography>
                    ) : touched && error ? error : ''
                }
                InputProps={{
                    endAdornment: (
                        <InputAdornment position="end">
                            <IconButton 
                                onClick={toggleShowPassword} 
                                edge="end"
                                tabIndex={-1}
                            >
                                {showPassword ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                        </InputAdornment>
                    ),
                }}
            />
        </FormControl>
    );
}
