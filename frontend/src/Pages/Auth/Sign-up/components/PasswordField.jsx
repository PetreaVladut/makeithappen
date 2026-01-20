// File: components/fields/PasswordField.jsx
import React, { useState, useRef } from 'react';
import {
    FormControl,
    FormLabel,
    OutlinedInput,
    InputAdornment,
    IconButton,
    Typography,
    Box,
    LinearProgress,
    Paper,
    List,
    ListItem,
    ListItemIcon,
    ListItemText,
    Button
} from '@mui/material';
import { motion, AnimatePresence } from 'framer-motion';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import zxcvbn from 'zxcvbn';
import {passwordRules, generatePassword, generateUsername} from '../passwordUtils';

const strengthLabels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
const strengthColors = ['error.main', 'warning.main', 'warning.light', 'success.light', 'success.main'];

export default function PasswordField({ form, setForm, errors, setErrors, touched, setTouched }) {
    const [pwdFocused, setPwdFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [capsOn, setCapsOn] = useState(false);
    const [pwdScore, setPwdScore] = useState(0);
    const passwordInputRef = useRef(null);

    const handlePasswordChange = (e) => {
        const password = e.target.value;
        setForm(prev => ({ ...prev, password }));
        const zScore = zxcvbn(password).score;

        const hasLongRepeat = /(.)\1{3,}/.test(password);
        const hasLowDiversity = new Set(password).size < 6;
        const hasSequential = /(0123|1234|2345|3456|4567|5678|6789|7890|abcd|bcde|cdef|qwer|asdf)/i.test(password);
        const hasKeyboardPattern = /(qwe|asd|zxc|rty|fgh|vbn)/i.test(password);
        const hasRepeatedGroup = /(..+?)\1{2,}/.test(password);
        const hasTooFewCharTypes = [/[A-Z]/, /[a-z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(regex => regex.test(password)).length < 3;

        const allRulesPassed = passwordRules.every(rule => rule.test(password));
        const failedStructuralChecks = hasLongRepeat || hasLowDiversity || hasSequential || hasKeyboardPattern || hasRepeatedGroup || hasTooFewCharTypes;
        const adjustedScore = failedStructuralChecks ? Math.min(zScore, 1) : zScore;

        setPwdScore(adjustedScore);

        if (!allRulesPassed || failedStructuralChecks) {
            setErrors(prev => ({ ...prev, password: 'Requirements not met.' }));
        } else {
            setErrors(prev => ({ ...prev, password: undefined }));
        }
    };

    return (
        <FormControl error={touched.password && !!errors.password} fullWidth>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <FormLabel htmlFor="password">Password</FormLabel>
                <Button
                    variant="text"
                    size="small"
                    disableRipple
                    tabIndex={-1}
                    onClick={() => {
                        const newPassword = generatePassword();
                        setForm(prev => ({ ...prev, password: newPassword }));

                        // Manually call handlePasswordChange logic
                        const zScore = zxcvbn(newPassword).score;
                        const hasLongRepeat = /(.)\1{3,}/.test(newPassword);
                        const hasLowDiversity = new Set(newPassword).size < 6;
                        const hasSequential = /(0123|1234|2345|3456|4567|5678|6789|7890|abcd|bcde|cdef|qwer|asdf)/i.test(newPassword);
                        const hasKeyboardPattern = /(qwe|asd|zxc|rty|fgh|vbn)/i.test(newPassword);
                        const hasRepeatedGroup = /(..+?)\1{2,}/.test(newPassword);
                        const hasTooFewCharTypes = [/[A-Z]/, /[a-z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(regex => regex.test(newPassword)).length < 3;

                        const allRulesPassed = passwordRules.every(rule => rule.test(newPassword));
                        const failedStructuralChecks = hasLongRepeat || hasLowDiversity || hasSequential || hasKeyboardPattern || hasRepeatedGroup || hasTooFewCharTypes;
                        const adjustedScore = failedStructuralChecks ? Math.min(zScore, 1) : zScore;

                        setPwdScore(adjustedScore);
                        if (!allRulesPassed || failedStructuralChecks) {
                            setErrors(prev => ({ ...prev, password: 'Requirements not met.' }));
                        } else {
                            setErrors(prev => ({ ...prev, password: undefined }));
                        }
                    }}

                    sx={{
                        fontSize: '0.75rem',
                        textTransform: 'none',
                        px: 0,
                        minWidth: 0,
                        color: 'text.secondary',
                        backgroundColor: 'transparent',
                        '&:hover': {
                            backgroundColor: 'transparent',
                            color: 'text.secondary',
                        }
                    }}
                >
                    Generate password
                </Button>
            </Box>

            <OutlinedInput
                inputRef={passwordInputRef}
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handlePasswordChange}
                onFocus={() => setPwdFocused(true)}
                onBlur={() => { setPwdFocused(false); setTouched(prev => ({ ...prev, password: true })); }}
                onKeyDown={e => setCapsOn(e.getModifierState('CapsLock'))}
                onKeyUp={e => setCapsOn(e.getModifierState('CapsLock'))}
                endAdornment={
                    <InputAdornment position="end">
                        <IconButton onClick={() => setShowPassword(v => !v)} edge="end">
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                    </InputAdornment>
                }
            />

            {pwdFocused && (
                <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" color={strengthColors[pwdScore]}>
                        Strength: {strengthLabels[pwdScore]}
                    </Typography>
                    <LinearProgress variant="determinate" value={(pwdScore + 1) * 20} sx={{ height: 6, borderRadius: 3, '& .MuiLinearProgress-bar': { backgroundColor: strengthColors[pwdScore] } }} />
                    <Typography variant="caption">Caps Lock is {capsOn ? 'ON' : 'OFF'}</Typography>
                </Box>
            )}

            <AnimatePresence>
                {pwdFocused && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        {passwordRules.every(rule => rule.test(form.password)) ? (
                            <Paper variant="outlined" sx={{ mt: 2, p: 2, textAlign: 'center', borderColor: 'success.main', backgroundColor: 'rgba(76, 175, 80, 0.05)' }}>
                                <Typography variant="body2" color="success.main" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontWeight: 500 }}>
                                    <CheckCircleIcon color="success" fontSize="small" /> All requirements met!
                                </Typography>
                            </Paper>
                        ) : (
                            <Paper variant="outlined" sx={{ mt: 2, p: 2 }}>
                                <Typography variant="subtitle2">Password requirements:</Typography>
                                <List dense>
                                    {passwordRules.map(rule => {
                                        const passed = rule.test(form.password);
                                        return (
                                            <ListItem key={rule.label} sx={{ py: 0 }} disableGutters>
                                                <ListItemIcon sx={{ minWidth: 25 }}>
                                                    <motion.div
                                                        key={passed ? 'check' + rule.label : 'cancel' + rule.label}
                                                        initial={{ scale: 0.5, rotate: -90, opacity: 0 }}
                                                        animate={{ scale: 1.3, rotate: 0, opacity: 1, color: passed ? '#4caf50' : '#f44336' }}
                                                        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                                                        style={{ display: 'flex', alignItems: 'center' }}
                                                    >
                                                        {passed ? <CheckCircleIcon sx={{ color: 'inherit' }} /> : <CancelIcon sx={{ color: 'inherit' }} />}
                                                    </motion.div>
                                                </ListItemIcon>
                                                <ListItemText primary={
                                                    <motion.span
                                                        key={passed ? 'text-ok' : 'text-error'}
                                                        initial={{ color: passed ? '#f44336' : '#4caf50' }}
                                                        animate={{ color: passed ? '#4caf50' : '#f44336' }}
                                                        transition={{ duration: 0.3 }}
                                                    >
                                                        {rule.label}
                                                    </motion.span>
                                                } />
                                            </ListItem>
                                        );
                                    })}
                                </List>
                            </Paper>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </FormControl>
    );
}