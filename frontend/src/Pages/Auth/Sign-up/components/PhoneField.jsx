// File: components/fields/PhoneField.jsx
import React from 'react';
import { FormControl, TextField, Box, Autocomplete, IconButton, InputAdornment, Typography } from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';

// Shared list of countries with phone prefixes (used by SignUp and can be imported elsewhere)
export const phonePrefixes = [
    { code: '+40', country: 'Romania', flag: '🇷🇴' },
    { code: '+373', country: 'Moldova', flag: '🇲🇩' },
    { code: '+33', country: 'France', flag: '🇫🇷' },
    { code: '+49', country: 'Germany', flag: '🇩🇪' },
    { code: '+39', country: 'Italy', flag: '🇮🇹' },
    { code: '+34', country: 'Spain', flag: '🇪🇸' },
    { code: '+31', country: 'Netherlands', flag: '🇳🇱' },
    { code: '+32', country: 'Belgium', flag: '🇧🇪' },
    { code: '+41', country: 'Switzerland', flag: '🇨🇭' },
    { code: '+43', country: 'Austria', flag: '🇦🇹' },
    { code: '+46', country: 'Sweden', flag: '🇸🇪' },
    { code: '+47', country: 'Norway', flag: '🇳🇴' },
    { code: '+45', country: 'Denmark', flag: '🇩🇰' },
    { code: '+358', country: 'Finland', flag: '🇫🇮' },
    { code: '+48', country: 'Poland', flag: '🇵🇱' },
    { code: '+36', country: 'Hungary', flag: '🇭🇺' },
    { code: '+420', country: 'Czech Republic', flag: '🇨🇿' },
    { code: '+421', country: 'Slovakia', flag: '🇸🇰' },
    { code: '+385', country: 'Croatia', flag: '🇭🇷' },
    { code: '+386', country: 'Slovenia', flag: '🇸🇮' },
    { code: '+359', country: 'Bulgaria', flag: '🇧🇬' },
    { code: '+30', country: 'Greece', flag: '🇬🇷' },
    { code: '+351', country: 'Portugal', flag: '🇵🇹' },
    { code: '+353', country: 'Ireland', flag: '🇮🇪' },
    { code: '+7', country: 'Russia/Kazakhstan', flag: '🇷🇺' },
    { code: '+90', country: 'Turkey', flag: '🇹🇷' },
    { code: '+81', country: 'Japan', flag: '🇯🇵' },
    { code: '+86', country: 'China', flag: '🇨🇳' },
    { code: '+91', country: 'India', flag: '🇮🇳' },
    { code: '+61', country: 'Australia', flag: '🇦🇺' },
    { code: '+27', country: 'South Africa', flag: '🇿🇦' },
    { code: '+55', country: 'Brazil', flag: '🇧🇷' },
    { code: '+52', country: 'Mexico', flag: '🇲🇽' },
    { code: '+54', country: 'Argentina', flag: '🇦🇷' },
    { code: '+1', country: 'United States/Canada', flag: '🇺🇸' },
    { code: '+44', country: 'United Kingdom', flag: '🇬🇧' },
];

export default function PhoneField({ form, setForm, errors, touched, setTouched, inputStyles, menuProps }) {
    const defaultPrefix = phonePrefixes.find(p => p.code === '+40') || phonePrefixes[0];
    const [prefixValue, setPrefixValue] = React.useState(defaultPrefix);
    const [phoneNumber, setPhoneNumber] = React.useState('');

    React.useEffect(() => {
        if (!form.phone) {
            setPrefixValue(defaultPrefix);
            setPhoneNumber('');
        } else {
            const found = phonePrefixes.find(p => form.phone.startsWith(p.code));
            if (found) {
                setPrefixValue(found);
                setPhoneNumber(form.phone.replace(found.code, ''));
            } else {
                setPrefixValue(defaultPrefix);
                setPhoneNumber(form.phone);
            }
        }
    }, []);

    React.useEffect(() => {
        if (prefixValue && phoneNumber) {
            const fullPhone = `${prefixValue.code}${phoneNumber}`;
            setForm(prev => ({ ...prev, phone: fullPhone }));
        } else if (phoneNumber) {
            setForm(prev => ({ ...prev, phone: phoneNumber }));
        }
    }, [prefixValue, phoneNumber, setForm]);

    const hasError = touched.phone && !!errors.phone;

    const handleClearPhone = () => {
        setPhoneNumber('');
        setForm(prev => ({ ...prev, phone: '' }));
    };

    // Note: Phone field removed from main layout per design, but keeping component for potential use
    return null;
}
