import React, { useState, useEffect } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Box, Button, CssBaseline, Typography, CircularProgress, Link as LinkMui, Autocomplete, TextField, Paper
} from '@mui/material';
import { createFilterOptions } from '@mui/material/Autocomplete';
import { styled } from '@mui/material/styles';
import ReCAPTCHA from 'react-google-recaptcha';
import AppTheme from '../../../Customization/shared-theme/AppTheme';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import SchoolIcon from '@mui/icons-material/School';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';

import { useMsal } from '@azure/msal-react';
import { loginRequest } from '../authConfig';
import logo from '../../../Assets/logo.png';
import SocialAuthButtons from '../SocialLogins.jsx';
import Alerts from './components/Alerts';
import { validateEmail, generateUsername, generatePassword, passwordRules } from './passwordUtils';
import { phonePrefixes } from '../Utilities/phonePrefixes';
import zxcvbn from 'zxcvbn';
import AnimatedBackground from '../../shared/AnimatedBackground.jsx';
import { motion } from "framer-motion";
import useSignIn from '../Sign-in/hooks/useSignIn.js';
import { API_BASE } from '../Utilities/contants.js';

// ============== STYLED COMPONENTS ==============

// Glass Card Container - compact design
const GlassCard = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  maxWidth: '820px',
  borderRadius: '18px',
  padding: '20px 32px',
  background: 'rgba(255, 255, 255, 0.05)',
  backdropFilter: 'blur(40px)',
  WebkitBackdropFilter: 'blur(40px)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',

  [theme.breakpoints.down('md')]: {
    padding: '16px',
    borderRadius: '14px',
  },
}));

// Form Grid
const FormGrid = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  columnGap: '24px',
  rowGap: '12px',

  [theme.breakpoints.down('md')]: {
    gridTemplateColumns: '1fr',
    rowGap: '10px',
  },
}));

// Styled Input Container
const InputContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  width: '100%',
});

// Label Row
const LabelRow = styled(Box)({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '0 4px',
});

// Label Text
const LabelText = styled(Typography)({
  fontSize: '13px',
  fontWeight: 500,
  color: 'rgba(255, 255, 255, 0.7)',
});

// Generate Button
const GenerateButton = styled('button')({
  fontSize: '12px',
  color: 'rgba(255, 255, 255, 0.4)',
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 0,
  transition: 'color 0.2s ease',
  '&:hover': {
    color: 'rgba(96, 165, 250, 1)',
  },
});

// Styled Input - no glow on focus
const StyledInput = styled('input')({
  width: '100%',
  backgroundColor: 'rgba(30, 41, 59, 0.5)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  borderRadius: '10px',
  padding: '9px 12px',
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

// Styled Select - no glow on focus
const StyledSelect = styled('select')({
  width: '100%',
  backgroundColor: 'rgba(30, 41, 59, 0.5)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  borderRadius: '10px',
  padding: '10px 36px 10px 14px',
  fontSize: '14px',
  color: 'white',
  outline: 'none',
  appearance: 'none',
  cursor: 'pointer',
  transition: 'background-color 0.2s ease, border-color 0.2s ease',
  '&:focus': {
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  '& option': {
    backgroundColor: '#1e293b',
    color: 'white',
  },
});

// Role Details Card
const RoleDetailsCard = styled(Box)({
  backgroundColor: 'rgba(30, 41, 59, 0.4)',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  borderRadius: '10px',
  padding: '10px',
});

// Role data - simplified
const rolesData = {
  student: {
    label: 'Student',
    icon: <SchoolIcon sx={{ fontSize: 50, color: '#3b82f6' }} />,
    description: 'As a Student, you can explore innovative projects, join teams, and contribute your skills to bring ideas to life. Connect with like-minded peers and gain valuable hands-on experience.'
  },
  initiator: {
    label: 'Initiator',
    icon: <RocketLaunchIcon sx={{ fontSize: 50, color: '#f97316' }} />,
    description: 'As an Initiator, you can post your innovative ideas, form teams, and manage projects. You\'ll be able to review applications and build teams to bring your ideas to life.'
  }
};

const fieldLabels = {
  first_name: 'First name',
  last_name: 'Last name',
  email: 'Email',
  username: 'Username',
  password: 'Password',
  confirm_password: 'Confirm password',
  role: 'Role',
  university: 'Institution/Company',
  position: 'Position',
  phone: 'Phone',
  recaptcha: 'reCAPTCHA',
};

const formatServerErrors = (detail, normalized) => {
  const entries = Object.entries(normalized || {}).filter(([, value]) => Boolean(value));
  if (!detail && entries.length === 0) {
    return 'Sign-up failed. Please try again.';
  }

  return (
    <Box>
      <Typography component="div" sx={{ fontWeight: 600, mb: entries.length ? 0.75 : 0 }}>
        {detail || 'Sign-up failed. Please correct the following fields:'}
      </Typography>
      {entries.length > 0 && (
        <Box component="ul" sx={{ mt: 0, mb: 0, pl: 2.5 }}>
          {entries.map(([field, value]) => (
            <Box component="li" key={field} sx={{ mb: 0.25 }}>
              <Typography component="span" sx={{ fontWeight: 600 }}>
                {fieldLabels[field] || field}:
              </Typography>{' '}
              <Typography component="span">{String(value)}</Typography>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};

// Select Wrapper
const SelectWrapper = styled(Box)({
  position: 'relative',
  width: '100%',
  '& svg': {
    position: 'absolute',
    right: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'rgba(255, 255, 255, 0.4)',
    pointerEvents: 'none',
  },
});

// Submit Button
const SubmitButton = styled('button')({
  width: '100%',
  backgroundColor: 'white',
  color: '#0f172a',
  fontWeight: 700,
  fontSize: '16px',
  padding: '14px',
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
  margin: '32px 0',
  '&::before, &::after': {
    content: '""',
    flex: 1,
    height: '1px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
});

const DividerText = styled('span')({
  padding: '4px 16px',
  fontSize: '12px',
  color: 'rgba(255, 255, 255, 0.4)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  backgroundColor: 'rgba(23, 32, 51, 1)',
  borderRadius: '9999px',
});

// Social Button
const SocialButton = styled('button')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  backgroundColor: 'rgba(30, 41, 59, 0.5)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  borderRadius: '12px',
  padding: '10px 16px',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  '&:hover': {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    '& img, & svg': {
      transform: 'scale(1.1)',
    },
  },
  '& img, & svg': {
    width: '20px',
    height: '20px',
    transition: 'transform 0.2s ease',
  },
  '& span': {
    fontSize: '14px',
    fontWeight: 500,
    color: 'rgba(255, 255, 255, 0.7)',
  },
});

// ============== COMPONENT ==============

export default function SignUp() {
  const navigate = useNavigate();
  const { instance } = useMsal();
  const recaptchaRef = React.useRef(null);

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    username: '',
    password: '',
    confirm_password: '',
    role: '',
    university: '',
    position: '',
    phone: ''
  });
  const [phonePrefix, setPhonePrefix] = useState(() => phonePrefixes.find(p => p.code === '+40') || phonePrefixes[0]);
  const [phoneNumber, setPhoneNumber] = useState('');
  useEffect(() => {
    const full = phonePrefix && phoneNumber ? `${phonePrefix.code}${phoneNumber.replace(/\D/g, '')}` : '';
    setForm(prev => ({ ...prev, phone: full }));
  }, [phonePrefix, phoneNumber]);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [alert, setAlert] = useState(null);
  const showError = (field) => (touched[field] || submitAttempted) && errors[field];
  // Phone: show "Required" only after submit, not on blur (no permanent Required)
  const showPhoneError = () => submitAttempted && errors.phone;
  const filterCountryOptions = createFilterOptions({
    matchFrom: 'any',
    stringify: (opt) => `${opt.country} ${opt.code} ${opt.flag}`,
  });
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState({ google: false, microsoft: false });
  const [captchaVisible, setCaptchaVisible] = useState(false);
  const [recaptchaValue, setRecaptchaValue] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
    setSubmitAttempted(true);
    if (captchaVisible && !recaptchaValue) {
      setAlert({ message: 'Please complete the CAPTCHA.', severity: 'warning' });
      return;
    }
    const clientErrorsExist = Object.keys(errors).some(k => errors[k]);
    if (clientErrorsExist) {
      setAlert({ message: 'Please fix the errors in the form.', severity: 'error' });
      return;
    }
    setLoading(true);
    setAlert(null);
    try {
      const payload = { ...form, recaptcha: recaptchaValue };
      const res = await fetch(`${API_BASE}/auth/register/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        const normalized = {};
        Object.keys(data).forEach((k) => {
          if (k === 'detail') return;
          const v = data[k];
          normalized[k] = Array.isArray(v) ? (v[0] || String(v)) : (v ?? '');
        });
        setErrors(normalized);
        setTouched((prev) => ({ ...prev, ...Object.fromEntries(Object.keys(normalized).map((k) => [k, true])) }));
        recaptchaRef.current?.reset();
        setRecaptchaValue(null);
        setAlert({ message: formatServerErrors(data.detail, normalized), severity: 'error' });
      } else {
        localStorage.setItem('accessToken', data.access);
        localStorage.setItem('refreshToken', data.refresh);
        navigate('/dashboard');
      }
    } catch {
      recaptchaRef.current?.reset();
      setRecaptchaValue(null);
      setAlert({ message: 'Network error. Sign-up was not completed. Please try again.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    if (token && refreshToken) {
      navigate('/dashboard');
    }
  }, [navigate]);

  useEffect(() => {
    const newErrors = {};
    if (!form.first_name.trim()) newErrors.first_name = 'Required';
    if (!form.last_name.trim()) newErrors.last_name = 'Required';
    if (!form.username.trim()) newErrors.username = 'Required';
    const emailError = validateEmail(form.email);
    if (emailError) newErrors.email = emailError;
    if (form.password) {
      const failed = passwordRules.find(r => !r.test(form.password));
      if (failed) newErrors.password = failed.label;
    }
    if (form.confirm_password && form.password !== form.confirm_password) newErrors.confirm_password = 'Passwords must match';
    if (!form.role) newErrors.role = 'Required';
    if (!form.university?.trim()) newErrors.university = 'Required';
    if (!form.position?.trim()) newErrors.position = 'Required';
    if (!form.phone?.trim()) newErrors.phone = 'Required';
    setErrors(newErrors);

    const allFilled = ['first_name', 'last_name', 'email', 'username', 'password', 'confirm_password', 'role', 'university', 'position', 'phone']
      .every(field => form[field]?.trim() !== '') && form.password === form.confirm_password
      && passwordRules.every(r => r.test(form.password));
    setCaptchaVisible(allFilled);
  }, [form]);

  const handleGenerateUsername = () => {
    if (form.first_name && form.last_name) {
      const newUsername = `${form.first_name.toLowerCase()}.${form.last_name.toLowerCase()}${Math.floor(Math.random() * 100)}`;
      setForm(prev => ({ ...prev, username: newUsername }));
    } else {
      setForm(prev => ({ ...prev, username: generateUsername() }));
    }
  };

  const handleGeneratePassword = () => {
    const newPassword = generatePassword();
    setForm(prev => ({ ...prev, password: newPassword, confirm_password: newPassword }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <AppTheme>
        <CssBaseline enableColorScheme />

        <AnimatedBackground direction="column" alignItems="center" sx={{ minHeight: '100vh', justifyContent: 'center', p: 2, pt: { xs: 3, md: 2 }, pb: { xs: 3, md: 2 } }}>
          <GlassCard>
            {/* Header */}
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
              <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, textDecoration: 'none' }}>
                <Box component="img" src={logo} alt="Make it happen" sx={{ height: 36, filter: 'brightness(0) invert(1)' }} />
              </Box>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 600,
                  color: 'white',
                  alignSelf: 'flex-start',
                  letterSpacing: '-0.02em',
                }}
              >
                Sign up
              </Typography>
            </Box>

            {/* Form */}
            <Box component="form" onSubmit={handleSubmit}>
              {/* First row: desktop = First | Role; mobile = First, Last, Role */}
              <FormGrid>
                <InputContainer>
                  <LabelRow>
                    <LabelText>First Name</LabelText>
                  </LabelRow>
                  <StyledInput
                    type="text"
                    placeholder="John"
                    value={form.first_name}
                    onChange={e => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                    onBlur={() => setTouched(prev => ({ ...prev, first_name: true }))}
                  />
                  {showError('first_name') && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.first_name}</Typography>}
                </InputContainer>

                {/* Last Name: only on mobile here (before Role) */}
                <InputContainer sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: 'column', gap: '4px' }}>
                  <LabelRow>
                    <LabelText>Last Name</LabelText>
                  </LabelRow>
                  <StyledInput
                    type="text"
                    placeholder="Doe"
                    value={form.last_name}
                    onChange={e => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                    onBlur={() => setTouched(prev => ({ ...prev, last_name: true }))}
                  />
                  {showError('last_name') && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.last_name}</Typography>}
                </InputContainer>

                {/* Role: desktop only in first row; on mobile shown after Confirm Password */}
                <InputContainer sx={{ display: { xs: 'none', md: 'flex' } }}>
                  <LabelRow>
                    <LabelText>Select your role</LabelText>
                  </LabelRow>
                  <SelectWrapper>
                    <StyledSelect
                      value={form.role}
                      onChange={e => setForm(prev => ({ ...prev, role: e.target.value }))}
                      onBlur={() => setTouched(prev => ({ ...prev, role: true }))}
                    >
                      <option value="" disabled style={{ color: 'rgba(255,255,255,0.3)' }}>Select an option</option>
                      <option value="student">Student</option>
                      <option value="initiator">Initiator</option>
                    </StyledSelect>
                    <KeyboardArrowDownIcon />
                  </SelectWrapper>
                  {showError('role') && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.role}</Typography>}
                </InputContainer>
              </FormGrid>

              {/* Main Content Row - Left: Fields, Right: Role Card */}
              <FormGrid sx={{ alignItems: 'stretch', mt: 2 }}>
                {/* Left Column - All Input Fields (Last Name only on desktop here) */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {/* Last Name - desktop only (on mobile shown above before Role) */}
                  <InputContainer sx={{ display: { xs: 'none', md: 'flex' } }}>
                    <LabelRow>
                      <LabelText>Last Name</LabelText>
                    </LabelRow>
                    <StyledInput
                      type="text"
                      placeholder="Doe"
                      value={form.last_name}
                      onChange={e => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                      onBlur={() => setTouched(prev => ({ ...prev, last_name: true }))}
                    />
                    {showError('last_name') && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.last_name}</Typography>}
                  </InputContainer>

                  {/* Email */}
                  <InputContainer>
                    <LabelRow>
                      <LabelText>Email</LabelText>
                    </LabelRow>
                    <StyledInput
                      type="email"
                      placeholder="john.doe@example.com"
                      value={form.email}
                      onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                      onBlur={() => setTouched(prev => ({ ...prev, email: true }))}
                    />
                    {showError('email') && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.email}</Typography>}
                  </InputContainer>

                  {/* Username */}
                  <InputContainer>
                    <LabelRow>
                      <LabelText>Username</LabelText>
                      <GenerateButton type="button" onClick={handleGenerateUsername}>
                        Generate username
                      </GenerateButton>
                    </LabelRow>
                    <StyledInput
                      type="text"
                      placeholder="john.doe"
                      value={form.username}
                      onChange={e => setForm(prev => ({ ...prev, username: e.target.value }))}
                      onBlur={() => setTouched(prev => ({ ...prev, username: true }))}
                    />
                    {showError('username') && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.username}</Typography>}
                  </InputContainer>

                  {/* Password */}
                  <InputContainer>
                    <LabelRow>
                      <LabelText>Password</LabelText>
                      <GenerateButton type="button" onClick={handleGeneratePassword}>
                        Generate password
                      </GenerateButton>
                    </LabelRow>
                    <InputWrapper>
                      <StyledInput
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={form.password}
                        onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                        style={{ paddingRight: '44px' }}
                      />
                      <InputIconButton type="button" onClick={() => setShowPassword(v => !v)}>
                        {showPassword ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                      </InputIconButton>
                    </InputWrapper>
                    {form.password && (
                      <Box sx={{ mt: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                          <Box sx={{ flex: 1, height: 4, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.1)', overflow: 'hidden', display: 'flex' }}>
                            <Box sx={{ width: `${(zxcvbn(form.password).score + 1) * 20}%`, height: '100%', bgcolor: ['#ef5350', '#ff9800', '#ffc107', '#8bc34a', '#4caf50'][zxcvbn(form.password).score], transition: 'width 0.2s ease' }} />
                          </Box>
                          <Typography component="span" sx={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)' }}>
                            {['Very weak', 'Weak', 'Fair', 'Good', 'Strong'][zxcvbn(form.password).score]}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {passwordRules.map((rule, i) => (
                            <Typography key={i} component="span" sx={{ fontSize: '11px', color: rule.test(form.password) ? 'rgba(76, 175, 80, 0.9)' : 'rgba(255,255,255,0.4)' }}>
                              {rule.test(form.password) ? '✓' : '○'} {rule.label}
                            </Typography>
                          ))}
                        </Box>
                      </Box>
                    )}
                  </InputContainer>

                  {/* Confirm Password */}
                  <InputContainer>
                    <LabelRow>
                      <LabelText>Confirm Password</LabelText>
                    </LabelRow>
                    <InputWrapper>
                      <StyledInput
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={form.confirm_password}
                        onChange={e => setForm(prev => ({ ...prev, confirm_password: e.target.value }))}
                        onBlur={() => setTouched(prev => ({ ...prev, confirm_password: true }))}
                        style={{ paddingRight: '44px' }}
                      />
                      <InputIconButton type="button" onClick={() => setShowConfirmPassword(v => !v)}>
                        {showConfirmPassword ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                      </InputIconButton>
                    </InputWrapper>
                    {showError('confirm_password') && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.confirm_password}</Typography>}
                  </InputContainer>
                </Box>

                {/* Right Column - Role Info Card + Institution + Position; on mobile Role select first (after Confirm Password) */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, height: '100%' }}>
                  {/* Role select: only on mobile, after Confirm Password */}
                  <InputContainer sx={{ display: { xs: 'flex', md: 'none' }, flexDirection: 'column', gap: '4px' }}>
                    <LabelRow>
                      <LabelText>Select your role</LabelText>
                    </LabelRow>
                    <SelectWrapper>
                      <StyledSelect
                        value={form.role}
                        onChange={e => setForm(prev => ({ ...prev, role: e.target.value }))}
                        onBlur={() => setTouched(prev => ({ ...prev, role: true }))}
                      >
                        <option value="" disabled style={{ color: 'rgba(255,255,255,0.3)' }}>Select an option</option>
                        <option value="student">Student</option>
                        <option value="initiator">Initiator</option>
                      </StyledSelect>
                      <KeyboardArrowDownIcon />
                    </SelectWrapper>
                    {showError('role') && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.role}</Typography>}
                  </InputContainer>

                  {/* Role Info Card - Flexible, fills remaining space */}
                  <RoleDetailsCard sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    {form.role && rolesData[form.role] ? (
                      <>
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 1, mb: 1.5 }}>
                          <Box
                          >
                            {rolesData[form.role].icon}
                          </Box>
                          <Typography sx={{ fontWeight: 600, color: 'white', fontSize: '16px' }}>
                            {rolesData[form.role].label}
                          </Typography>
                        </Box>
                        <Typography sx={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.65)', lineHeight: 1.6, textAlign: 'center' }}>
                          {rolesData[form.role].description}
                        </Typography>
                      </>
                    ) : (
                      <Typography sx={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.5)', lineHeight: 1.7, textAlign: 'left', padding: '12px' }}>
                        Select your role to discover how you'll interact within the platform. You'll be able to see what opportunities are available and how you can collaborate with other members to turn ideas into reality.
                      </Typography>
                    )}
                  </RoleDetailsCard>

                  {/* Institution */}
                  <InputContainer>
                    <LabelRow>
                      <LabelText>Institution/Company</LabelText>
                    </LabelRow>
                    <StyledInput
                      type="text"
                      placeholder="University or Company Name"
                      value={form.university}
                      onChange={e => setForm(prev => ({ ...prev, university: e.target.value }))}
                      onBlur={() => setTouched(prev => ({ ...prev, university: true }))}
                    />
                    {showError('university') && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.university}</Typography>}
                  </InputContainer>

                  {/* Position */}
                  <InputContainer>
                    <LabelRow>
                      <LabelText>Position</LabelText>
                    </LabelRow>
                    <StyledInput
                      type="text"
                      placeholder="e.g. Senior Developer"
                      value={form.position}
                      onChange={e => setForm(prev => ({ ...prev, position: e.target.value }))}
                      onBlur={() => setTouched(prev => ({ ...prev, position: true }))}
                    />
                    {showError('position') && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.position}</Typography>}
                  </InputContainer>

                  {/* Phone - searchable country + number */}
                  <InputContainer>
                    <LabelRow>
                      <LabelText>Phone</LabelText>
                    </LabelRow>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Autocomplete
                        options={phonePrefixes}
                        value={phonePrefix}
                        onChange={(_, newValue) => setPhonePrefix(newValue || phonePrefixes.find(p => p.code === '+40') || phonePrefixes[0])}
                        getOptionLabel={(opt) => `${opt.flag} ${opt.code} – ${opt.country}`}
                        filterOptions={filterCountryOptions}
                        isOptionEqualToValue={(a, b) => a?.code === b?.code}
                        sx={{ flex: '0 0 200px', '& .MuiOutlinedInput-root': { bgcolor: 'rgba(30, 41, 59, 0.5)', borderRadius: '10px', '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.2)' }, '&.Mui-focused fieldset': { borderColor: 'rgba(255,255,255,0.2)' }, '& .MuiInputBase-input': { color: 'white' }, '& .MuiAutocomplete-endAdornment .MuiIconButton-root': { color: 'rgba(255,255,255,0.5)' } } }}
                        renderInput={(params) => <TextField {...params} placeholder="Search by country name..." size="small" />}
                        PaperComponent={({ children }) => <Paper sx={{ bgcolor: '#1e293b', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }}>{children}</Paper>}
                      />
                      <StyledInput
                        type="tel"
                        placeholder="Number"
                        value={phoneNumber}
                        onChange={e => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 15))}
                        onBlur={() => setTouched(prev => ({ ...prev, phone: true }))}
                        style={{ flex: 1 }}
                      />
                    </Box>
                    {showPhoneError() && <Typography sx={{ fontSize: '12px', color: '#ef5350', mt: 0.5 }}>{errors.phone}</Typography>}
                  </InputContainer>
                </Box>
              </FormGrid>

              <Alerts alert={alert} />

              {captchaVisible && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                  <ReCAPTCHA ref={recaptchaRef} sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY} onChange={setRecaptchaValue} />
                </Box>
              )}

              {/* Submit Button */}
              <Box sx={{ mt: 3, mb: 2, display: 'flex', justifyContent: 'center' }}>
                <SubmitButton
                  type="submit"
                  disabled={loading || socialLoading.google || socialLoading.microsoft}
                  style={{ maxWidth: '280px', width: '100%' }}
                >
                  {loading ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                      <CircularProgress size={18} sx={{ color: '#0f172a' }} /> Signing up...
                    </Box>
                  ) : 'Sign up'}
                </SubmitButton>
              </Box>
            </Box>

            {/* Divider */}
            <Divider>
              <DividerText>Or sign up with</DividerText>
            </Divider>

            {/* Social Login */}
            <Box sx={{ mb: 2 }}>
              <SocialAuthButtons
                navigate={navigate}
                setAlert={setAlert}
                setSocialLoading={setSocialLoading}
                socialLoading={socialLoading}
                handleMicrosoftLogin={handleMicrosoftSignUp}
                loadingUVT={signup.loadingUVT}
                loginWithUVT={signup.loginWithUVT}
              />
            </Box>

            {/* Footer */}
            <Box sx={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
              <Typography sx={{ fontSize: '14px', color: 'rgba(255,255,255,0.4)' }}>
                Already have an account?{' '}
                <LinkMui
                  component={RouterLink}
                  to="/login"
                  sx={{
                    color: 'white',
                    fontWeight: 500,
                    textDecoration: 'none',
                    '&:hover': { textDecoration: 'underline' }
                  }}
                >
                  Sign in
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
        </AnimatedBackground>
      </AppTheme >
    </motion.div >
  );
}