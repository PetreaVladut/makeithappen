// 📁 src/auth/Sign-in/SignInCard.jsx
import * as React from 'react';
import { useState, useEffect } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Typography,
  Alert,
  CircularProgress,
  Link as LinkMui
} from '@mui/material';
import { styled } from '@mui/material/styles';
import ErrorIcon from '@mui/icons-material/ErrorOutline';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

import useSignIn from '../hooks/useSignIn.js';
import RememberMe from './RememberMe.jsx';
import CaptchaSection from './Captcha.jsx';
import SocialLogins from '../../SocialLogins.jsx';
import ForgotPassword from './ForgotPassword.jsx';
import logo from '../../../../Assets/logo.png';

// ============== STYLED COMPONENTS ==============

// Glass Card Container
const GlassCard = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  maxWidth: '420px',
  borderRadius: '18px',
  padding: '24px 32px',
  background: 'rgba(255, 255, 255, 0.05)',
  backdropFilter: 'blur(40px)',
  WebkitBackdropFilter: 'blur(40px)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',

  [theme.breakpoints.down('sm')]: {
    maxWidth: '100%',
    padding: '20px',
    borderRadius: '14px',
  },
}));

// Styled Input Container
const InputContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  width: '100%',
});

// Label Text
const LabelText = styled(Typography)({
  fontSize: '13px',
  fontWeight: 500,
  color: 'rgba(255, 255, 255, 0.7)',
  padding: '0 4px',
});

// Styled Input - no glow on focus
const StyledInput = styled('input')({
  width: '100%',
  backgroundColor: 'rgba(30, 41, 59, 0.5)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  borderRadius: '10px',
  padding: '10px 14px',
  fontSize: '14px',
  color: 'white',
  outline: 'none',
  transition: 'background-color 0.2s ease, border-color 0.2s ease',
  '&::placeholder': {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  '&:focus': {
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
});

// Input Wrapper with Icon
const InputWrapper = styled(Box)({
  position: 'relative',
  width: '100%',
});

// Icon Button inside input
const InputIconButton = styled('button')({
  position: 'absolute',
  right: '12px',
  top: '50%',
  transform: 'translateY(-50%)',
  background: 'none',
  border: 'none',
  color: 'rgba(255, 255, 255, 0.4)',
  cursor: 'pointer',
  padding: '4px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'color 0.2s ease',
  '&:hover': {
    color: 'rgba(255, 255, 255, 0.8)',
  },
});

// Submit Button
const SubmitButton = styled('button')({
  width: '100%',
  backgroundColor: 'white',
  color: '#0f172a',
  fontWeight: 700,
  fontSize: '15px',
  padding: '12px',
  borderRadius: '9999px',
  border: 'none',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  boxShadow: '0 4px 15px rgba(255, 255, 255, 0.1)',
  '&:hover': {
    backgroundColor: '#f1f5f9',
    transform: 'scale(1.01)',
  },
  '&:active': {
    transform: 'scale(0.99)',
  },
  '&:disabled': {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    cursor: 'not-allowed',
    transform: 'none',
  },
});

// Divider
const Divider = styled(Box)({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  margin: '20px 0',
  '&::before, &::after': {
    content: '""',
    flex: 1,
    height: '1px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
});

const DividerText = styled('span')({
  padding: '4px 12px',
  fontSize: '11px',
  color: 'rgba(255, 255, 255, 0.4)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  backgroundColor: 'rgba(23, 32, 51, 1)',
  borderRadius: '9999px',
});

// Checkbox styled for glassmorphism
const StyledCheckbox = styled('input')({
  width: '16px',
  height: '16px',
  borderRadius: '4px',
  cursor: 'pointer',
  accentColor: '#3b82f6',
});

export default function SignInCard() {
  const navigate = useNavigate();
  const signin = useSignIn(navigate);
  const [showPassword, setShowPassword] = useState(false);
  const [isCapsLock, setIsCapsLock] = useState(false);
  const [focused, setFocused] = useState({ username: false, password: false });

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      setIsCapsLock(e.getModifierState('CapsLock'));
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleUsernameChange = (e) => {
    const value = e.target.value;
    const isValid = /^[a-zA-Z0-9._]*$/.test(value);
    if (isValid && value.length <= 64) {
      signin.setUsername(value);
    }
  };

  const handleKeyDown = (e) => {
    if ([' ', 'Enter'].includes(e.key) && e.target.name === 'username') {
      e.preventDefault();
    }
  };

  return (
    <GlassCard>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography
          variant="h5"
          sx={{
            fontWeight: 600,
            color: 'white',
            letterSpacing: '-0.02em',
          }}
        >
          Sign in
        </Typography>
        <Box component={RouterLink} to="/" sx={{ textDecoration: 'none' }}>
          <Box
            component="img"
            src={logo}
            alt="Make it happen"
            sx={{
              height: 36,
              maxWidth: 120,
              filter: 'brightness(0) invert(1)',
              transition: 'transform 0.3s ease',
              '&:hover': {
                transform: 'scale(1.05)',
              }
            }}
          />
        </Box>
      </Box>

      {/* Login form */}
      <Box component="form" onSubmit={signin.handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* Username Field */}
        <InputContainer>
          <LabelText>Username</LabelText>
          <StyledInput
            type="text"
            name="username"
            placeholder="Enter your username"
            value={signin.username}
            onChange={handleUsernameChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setFocused(prev => ({ ...prev, username: true }))}
            onBlur={() => setFocused(prev => ({ ...prev, username: false }))}
            autoComplete="username"
            maxLength={64}
          />
          {focused.username && !signin.fieldErrors.username && (
            <Typography sx={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', px: 0.5, mt: 0.5 }}>
              Only letters, numbers, dots (.), and underscores (_)
            </Typography>
          )}
          {signin.fieldErrors.username && (
            <Typography sx={{ fontSize: '11px', color: '#f87171', px: 0.5, mt: 0.5 }}>
              {signin.fieldErrors.username}
            </Typography>
          )}
        </InputContainer>

        {/* Password Field */}
        <InputContainer>
          <LabelText>Password</LabelText>
          <InputWrapper>
            <StyledInput
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="••••••••"
              value={signin.password}
              onChange={e => signin.setPassword(e.target.value)}
              onFocus={() => setFocused(prev => ({ ...prev, password: true }))}
              onBlur={() => setFocused(prev => ({ ...prev, password: false }))}
              autoComplete="current-password"
              style={{ paddingRight: '44px' }}
            />
            <InputIconButton type="button" onClick={() => setShowPassword(v => !v)}>
              {showPassword ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
            </InputIconButton>
          </InputWrapper>
          {focused.password && isCapsLock && (
            <Typography sx={{ fontSize: '11px', color: '#fbbf24', px: 0.5, mt: 0.5 }}>
              Warning: Caps Lock is on
            </Typography>
          )}
          {signin.fieldErrors.password && (
            <Typography sx={{ fontSize: '11px', color: '#f87171', px: 0.5, mt: 0.5 }}>
              {signin.fieldErrors.password}
            </Typography>
          )}
        </InputContainer>

        {/* Remember Me & Forgot Password */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <StyledCheckbox
              type="checkbox"
              id="rememberMe"
              checked={signin.rememberMe}
              onChange={e => signin.setRememberMe(e.target.checked)}
            />
            <Typography
              component="label"
              htmlFor="rememberMe"
              sx={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)', cursor: 'pointer' }}
            >
              Remember me
            </Typography>
          </Box>
          <Typography
            component="button"
            type="button"
            onClick={() => signin.setShowForgot(true)}
            sx={{
              fontSize: '13px',
              color: 'rgba(255,255,255,0.5)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              '&:hover': { color: 'rgba(100, 150, 255, 0.8)' }
            }}
          >
            Forgot password?
          </Typography>
        </Box>

        <ForgotPassword open={signin.showForgot} handleClose={() => signin.setShowForgot(false)} />

        {signin.alert && (
          <Alert
            severity={signin.alert.severity}
            icon={<ErrorIcon fontSize="inherit" />}
            sx={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: 'white',
              '& .MuiAlert-icon': { color: '#f87171' }
            }}
          >
            {signin.alert.message}
          </Alert>
        )}

        <CaptchaSection
          showCaptcha={signin.showCaptcha}
          onChange={signin.setRecaptchaValue}
        />

        <SubmitButton
          type="submit"
          disabled={signin.loading || signin.loadingGoogle || signin.loadingMicrosoft || signin.loadingUVT}
        >
          {signin.loading ? (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
              <CircularProgress size={18} sx={{ color: '#0f172a' }} />
              Signing in...
            </Box>
          ) : 'Sign in'}
        </SubmitButton>
      </Box>

      {/* Divider */}
      <Divider>
        <DividerText>Or sign in with</DividerText>
      </Divider>

      {/* Social login section */}
      <SocialLogins
        loadingGoogle={signin.loadingGoogle}
        loadingMicrosoft={signin.loadingMicrosoft}
        loadingUVT={signin.loadingUVT}
        loginWithUVT={signin.loginWithUVT}
        handleMicrosoftLogin={signin.handleMicrosoftLogin}
        setAlert={signin.setAlert}
        navigate={navigate}
      />

      {/* Footer */}
      <Box sx={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, mt: 2 }}>
        <Typography sx={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}>
          Don't have an account?{' '}
          <LinkMui
            component={RouterLink}
            to="/signup"
            sx={{
              color: 'white',
              fontWeight: 500,
              textDecoration: 'none',
              '&:hover': { textDecoration: 'underline' }
            }}
          >
            Sign up
          </LinkMui>
        </Typography>
        <Typography sx={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)' }}>
          Legal information:{' '}
          <LinkMui
            href="https://www.uvt.ro/gdpr/"
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              color: 'rgba(255,255,255,0.6)',
              textDecoration: 'none',
              '&:hover': { textDecoration: 'underline' }
            }}
          >
            GDPR
          </LinkMui>
        </Typography>
      </Box>
    </GlassCard>
  );
}
