import React, { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import TranslateIcon from '@mui/icons-material/Translate';

const COOKIE_NAME = 'googtrans';
const COOKIE_PATH = 'path=/';
const COOKIE_MAX_AGE = 'max-age=31536000'; // 1 year

const LANGUAGES = [
    { value: '', label: 'English' },
    { value: 'ro', label: 'Română' },
];

function getCurrentLang() {
    if (typeof document === 'undefined') return '';
    const m = document.cookie.match(new RegExp(COOKIE_NAME + '=([^;]+)'));
    if (m && m[1]) {
        const parts = m[1].split('/').filter(Boolean);
        if (parts.length >= 2) return parts[1];
    }
    return '';
}

function setLanguageAndReload(langValue) {
    if (langValue) {
        document.cookie = `${COOKIE_NAME}=/en/${langValue};${COOKIE_PATH};${COOKIE_MAX_AGE}`;
    } else {
        document.cookie = `${COOKIE_NAME}=;${COOKIE_PATH};max-age=0`;
    }
    window.location.reload();
}

/**
 * Google Translate: custom UI matching dashboard. Sets cookie and reloads so translation applies.
 * variant 'floating' = fixed on page; 'inline' = compact in dashboard header.
 */
export default function GoogleTranslateWidget({ variant = 'floating' }) {
    const [anchorEl, setAnchorEl] = useState(null);
    const [currentLang, setCurrentLang] = useState('');

    useEffect(() => {
        setCurrentLang(getCurrentLang());
    }, []);

    const handleOpen = (e) => setAnchorEl(e.currentTarget);
    const handleClose = () => setAnchorEl(null);
    const handleSelect = (langValue) => {
        handleClose();
        if (getCurrentLang() === langValue) return;
        setLanguageAndReload(langValue);
    };

    const isInline = variant === 'inline';
    const isMobile = variant === 'mobile';

    const buttonSx = isMobile
        ? {
              width: '100%',
              justifyContent: 'flex-start',
              py: 1.25,
              borderRadius: 2,
              border: '1px solid rgba(51, 167, 73, 0.5)',
              color: 'rgba(255,255,255,0.9)',
              bgcolor: 'transparent',
              '&:hover': {
                  borderColor: '#33A749',
                  bgcolor: 'rgba(51, 167, 73, 0.1)',
              },
          }
        : isInline
        ? {
              height: 42,
              minWidth: 42,
              borderRadius: '50px',
              backgroundColor: '#1e2a3a',
              border: '1px solid rgba(255,255,255,0.2)',
              color: 'rgba(255,255,255,0.9)',
              '&:hover': {
                  backgroundColor: '#2a3a4a',
                  borderColor: 'rgba(255,255,255,0.4)',
              },
          }
        : {
              minHeight: 40,
              borderRadius: 2,
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              color: 'text.primary',
              '&:hover': {
                  bgcolor: 'action.hover',
              },
          };

    return (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Button
                size="small"
                onClick={handleOpen}
                startIcon={<TranslateIcon sx={{ fontSize: isInline || isMobile ? 18 : 20 }} />}
                sx={{
                    ...buttonSx,
                    textTransform: 'none',
                    fontSize: isInline || isMobile ? '0.8125rem' : '0.875rem',
                }}
            >
                {currentLang ? LANGUAGES.find((l) => l.value === currentLang)?.label || 'Language' : 'Language'}
            </Button>
            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                PaperProps={{
                    sx: {
                        mt: 1.5,
                        minWidth: 140,
                        bgcolor: '#1e2a3a',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 2,
                        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                    },
                }}
            >
                {LANGUAGES.map((lang) => (
                    <MenuItem
                        key={lang.value || 'en'}
                        selected={currentLang === lang.value}
                        onClick={() => handleSelect(lang.value)}
                        sx={{
                            color: 'rgba(255,255,255,0.9)',
                            fontSize: '0.875rem',
                            '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
                            '&.Mui-selected': { bgcolor: 'rgba(33, 150, 243, 0.2)' },
                        }}
                    >
                        {lang.label}
                    </MenuItem>
                ))}
            </Menu>
        </Box>
    );
}
