import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Box, Button, CssBaseline, Divider, Stack, Typography, CircularProgress, Link as LinkMui
} from '@mui/material';
import { styled } from '@mui/material/styles';
import ReCAPTCHA from 'react-google-recaptcha';
import AppTheme from '../../../Customization/shared-theme/AppTheme';
import ColorModeSelect from '../../../Customization/shared-theme/ColorModeSelect';
import { useMsal } from '@azure/msal-react';
import { loginRequest } from '../authConfig';
import logo from '../../../Assets/logo.png';
import PersonalDetails from './components/PersonalDetails';
import EmailField from './components/EmailField';
import UsernameField from './components/UsernameField';
import PasswordField from './components/PasswordField';
import RoleSelect from './components/RoleSelect';
import InstitutionField from './components/InstitutionField';
import PhoneField from './components/PhoneField';
import PositionField from './components/PositionField';
import SocialAuthButtons from '../SocialLogins.jsx';
import Alerts from './components/Alerts';
import ConfirmPasswordField from './components/ConfirmPasswordField.jsx';
import { validateEmail } from './passwordUtils';
import AnimatedBackground from '../../shared/AnimatedBackground.jsx';
import InteractiveCard from '../../shared/InteractiveCard.jsx';
import { motion } from "framer-motion";
import useSignIn from '../Sign-in/hooks/useSignIn.js';

const Card = InteractiveCard;

export default function SignUp() {
  const navigate = useNavigate();
  const { instance } = useMsal();

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    username: '',
    password: '',
    confirm_password: '',
    role: '',
    university: '',
    phone: '',
    position: ''
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({ confirm_password: true });
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState({ google: false, microsoft: false });
  const [captchaVisible, setCaptchaVisible] = useState(false);
  const [recaptchaValue, setRecaptchaValue] = useState(null);
  const signup = useSignIn(navigate);

  const handleMicrosoftSignUp = async () => {
    setSocialLoading(s => ({ ...s, microsoft: true }));
    try {
      await instance.loginRedirect({ ...loginRequest, prompt: 'select_account' });
    } catch (error) {
      console.error('Microsoft signup error:', error);
      setAlert({ message: 'Microsoft Sign-up failed.', severity: 'error' });
      setSocialLoading(s => ({ ...s, microsoft: false }));
    }
  };


  const handleSubmit = async e => {
    e.preventDefault();
    if (captchaVisible && !recaptchaValue) {
      setAlert({ message: 'Please complete the CAPTCHA.', severity: 'warning' });
      return;
    }
    const clientErrorsExist = Object.keys(errors).some(k => errors[k]);
    if (clientErrorsExist) {
      setAlert({ message: 'Please fix the errors above.', severity: 'error' });
      setTouched(prev => Object.keys(errors).reduce((acc, field) => ({ ...acc, [field]: true }), prev));
      return;
    }
    setLoading(true);
    setAlert(null);
    try {
      const payload = { ...form, recaptcha: recaptchaValue };
      const res = await fetch('/api/auth/register/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data);
        setAlert({ message: data.detail || 'Something went wrong.', severity: 'error' });
        setTouched(prev => Object.keys(data).reduce((acc, field) => ({ ...acc, [field]: true }), prev));
      } else {
        localStorage.setItem('accessToken', data.access);
        localStorage.setItem('refreshToken', data.refresh);
        navigate('/dashboard');
      }
    } catch {
      setAlert({ message: 'Network error. Please try again.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Redirect if already logged in
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    if (token && refreshToken) {
      navigate('/dashboard');
    }
  }, [navigate]);

  useEffect(() => {
    const newErrors = {};
    ['first_name', 'last_name', 'username'].forEach(field => {
      if (!form[field].trim()) newErrors[field] = 'Required';
    });
    const emailError = validateEmail(form.email);
    if (emailError) newErrors.email = emailError;

    // Password length validation
    if (form.password && form.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters.';
    }

    if (form.confirm_password.length > 0 || form.password.length > 0) {
      newErrors.confirm_password = form.password === form.confirm_password ? undefined : 'Passwords must match.';
    }

    if (!form.role) newErrors.role = 'Select a role.';
    
    // New required fields
    if (!form.university?.trim()) newErrors.university = 'Required';
    if (!form.phone?.trim()) newErrors.phone = 'Required';
    if (!form.position?.trim()) newErrors.position = 'Required';
    
    setErrors(newErrors);

    const allFilled = ['first_name', 'last_name', 'email', 'username', 'password', 'role', 'university', 'phone', 'position']
      .every(field => form[field]?.trim() !== '');
    setCaptchaVisible(allFilled);
  }, [form]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <AppTheme>
        <CssBaseline enableColorScheme />
        <ColorModeSelect sx={{ position: 'fixed', top: 16, right: 16, zIndex: 9999 }} />
        <AnimatedBackground direction="column" alignItems="center">
          <Card
            variant="outlined"
            sx={{
              mt: { xs: 6, sm: 10 },
              mb: { xs: 6, sm: 10 },
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h4" fontWeight="bold">Sign up</Typography>
              <Box component={RouterLink} to="/">
                <Box component="img"
                  src={logo}
                  alt="Make it happen"
                  sx={{
                    height: 40,
                    maxWidth: 140,
                    transition: 'transform 0.3s ease',
                    '&:hover': { transform: 'scale(1.1)' }
                  }}
                />
              </Box>
            </Box>

            <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <PersonalDetails {...{ form, setForm, errors, touched, setTouched }} />
              <EmailField {...{ form, setForm, errors, setErrors, touched, setTouched }} />
              <PhoneField {...{ form, setForm, errors, touched, setTouched }} />
              <UsernameField {...{ form, setForm, errors, touched, setTouched }} />
              <PasswordField {...{ form, setForm, errors, touched, setTouched }} />
              <ConfirmPasswordField {...{ form, setForm, errors, touched, setTouched }} />
              <RoleSelect {...{ form, setForm, errors, touched, setTouched }} />
              <InstitutionField {...{ form, setForm, errors, touched, setTouched }} />
              <PositionField {...{ form, setForm, errors, touched, setTouched }} />
              <Alerts alert={alert} />
              {captchaVisible && (
                <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                  <ReCAPTCHA sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY} onChange={setRecaptchaValue} />
                </Box>
              )}
              <Button type="submit" fullWidth variant="contained" disabled={loading || socialLoading.google || socialLoading.microsoft}>
                {loading ? (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CircularProgress size={20} /> Signing up...
                  </Box>
                ) : 'Sign up'}
              </Button>
            </Box>

            <Divider>or Sign-up with</Divider>
            <SocialAuthButtons
              navigate={navigate}
              setAlert={setAlert}
              setSocialLoading={setSocialLoading}
              socialLoading={socialLoading}
              handleMicrosoftLogin={handleMicrosoftSignUp}
              loadingUVT={signup.loadingUVT}
              loginWithUVT={signup.loginWithUVT}
            />


            <Typography sx={{ textAlign: 'center', mt: 2 }}>
              Already have an account?{' '}
              <LinkMui component={RouterLink} to="/login">Sign in</LinkMui>
            </Typography>
          </Card>
        </AnimatedBackground>
      </AppTheme>
    </motion.div>
  );
}