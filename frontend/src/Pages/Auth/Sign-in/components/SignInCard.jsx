// 📁 src/auth/Sign-in/SignInCard.jsx
import * as React from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
    Box,
    Button,
    Card as MuiCard,
    Typography,
    Alert,
    CircularProgress, Link, Divider
} from '@mui/material';
import { styled } from '@mui/material/styles';
import ErrorIcon from '@mui/icons-material/ErrorOutline';

import useSignIn from '../hooks/useSignIn.js';
import UsernameField from './UsernameField.jsx';
import PasswordField from './PasswordField.jsx';
import RememberMe from './RememberMe.jsx';
import CaptchaSection from './Captcha.jsx';
import SocialLogins from '../../SocialLogins.jsx';
import ForgotPassword from './ForgotPassword.jsx';
import logo from '../../../../Assets/logo.png';
import InteractiveCard from "../../../shared/InteractiveCard.jsx";

const Card = InteractiveCard;

export default function SignInCard() {
  const navigate = useNavigate();
  const signin = useSignIn(navigate);

  return (
      <Card variant="outlined">
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography component="h1" variant="h4" fontWeight="bold">
            Sign in
          </Typography>
          <Box
              component={RouterLink}
              to="/"
              sx={{ ml: 2, display: 'flex', alignItems: 'center', textDecoration: 'none' }}
          >
            <Box component={RouterLink} to="/">
              <Box
                  component="img"
                  src={logo}
                  alt="Make it happen"
                  sx={{
                    height: 40,
                    maxWidth: 140,
                    transition: 'transform 0.3s ease',
                    '&:hover': {
                      transform: 'scale(1.1)',
                    }
                  }}
              />
            </Box>
          </Box>
        </Box>

        {/* Login form */}
        <Box component="form" onSubmit={signin.handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <UsernameField
              username={signin.username}
              onChange={e => signin.setUsername(e.target.value)}
              error={signin.fieldErrors.username}
          />
          <PasswordField
              password={signin.password}
              onChange={e => signin.setPassword(e.target.value)}
              showPassword={signin.showPassword}
              toggleShowPassword={() => signin.setShowPassword(prev => !prev)}
              error={signin.fieldErrors.password}
          />
          <RememberMe
              rememberMe={signin.rememberMe}
              setRememberMe={signin.setRememberMe}
              clearLogin={signin.clearRememberedLogin}
              username={signin.username}
          />
          <ForgotPassword open={signin.showForgot} handleClose={() => signin.setShowForgot(false)} />

          {signin.alert && (
              <Alert severity={signin.alert.severity} icon={<ErrorIcon fontSize="inherit" />}>
                {signin.alert.message}
              </Alert>
          )}

          <CaptchaSection
              showCaptcha={signin.showCaptcha}
              onChange={signin.setRecaptchaValue}
          />

          <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={signin.loading || signin.loadingGoogle || signin.loadingMicrosoft || signin.loadingUVT}
              sx={{ height: 40 }}
          >
            {signin.loading ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CircularProgress size={20} color="secondary" />
                  Signing in...
                </Box>
            ) : 'Sign in'}
          </Button>
        </Box>

        <Divider>or Sign-in with</Divider>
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
        <Typography textAlign="center">
          Don’t have an account?{' '}
          <Link component={RouterLink} to="/signup" variant="body2">
            Sign up
          </Link>
        </Typography>
      </Card>
  );
}
