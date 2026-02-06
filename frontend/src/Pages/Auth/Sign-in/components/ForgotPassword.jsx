import * as React from 'react';
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box,
  InputAdornment,
  IconButton,
  Alert,
  CircularProgress,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import EmailOutlined from '@mui/icons-material/EmailOutlined';
import KeyOutlined from '@mui/icons-material/KeyOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import axios from 'axios';
import { API_BASE } from '../../Utilities/contants.js';

const STEP_EMAIL = 1;
const STEP_CODE = 2;
const STEP_SUCCESS = 3;

function ForgotPassword({ open, handleClose }) {
  const [step, setStep] = React.useState(STEP_EMAIL);
  const [email, setEmail] = React.useState('');
  const [code, setCode] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showNewPassword, setShowNewPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [successMessage, setSuccessMessage] = React.useState('');

  const resetState = React.useCallback(() => {
    setStep(STEP_EMAIL);
    setEmail('');
    setCode('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccessMessage('');
    setLoading(false);
  }, []);

  React.useEffect(() => {
    if (open) resetState();
  }, [open, resetState]);

  const handleCloseDialog = React.useCallback(() => {
    resetState();
    handleClose();
  }, [handleClose, resetState]);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = (email || '').trim().toLowerCase();
    if (!trimmed) {
      setError('Please enter your email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/auth/forgot-password-request/`, { email: trimmed });
      setSuccessMessage(res.data?.detail || 'If an account exists with this email, you will receive a code shortly.');
      setStep(STEP_CODE);
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Something went wrong.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setError('');
    const trimmedEmail = (email || '').trim().toLowerCase();
    const trimmedCode = (code || '').trim();
    if (!trimmedEmail || !trimmedCode) {
      setError('Please enter the code from your email.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/auth/forgot-password-confirm/`, {
        email: trimmedEmail,
        code: trimmedCode,
        new_password: newPassword,
      });
      setStep(STEP_SUCCESS);
      setSuccessMessage('Password has been reset. You can now sign in with your new password.');
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Invalid or expired code. Please request a new one.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleCloseDialog}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          backgroundImage: 'none',
          bgcolor: 'background.paper',
          borderRadius: 3,
          boxShadow: 24,
        },
      }}
    >
      <DialogTitle sx={{ pb: 0, fontWeight: 700 }}>
        {step === STEP_EMAIL && 'Reset password'}
        {step === STEP_CODE && 'Enter verification code'}
        {step === STEP_SUCCESS && 'Password reset'}
      </DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        {step === STEP_EMAIL && (
          <Box component="form" onSubmit={handleRequestCode} noValidate>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              Enter your account&apos;s email address and we&apos;ll send you a 6-digit code to reset your password.
            </Typography>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                {error}
              </Alert>
            )}
            <TextField
              autoFocus
              fullWidth
              required
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailOutlined color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />
            <DialogActions sx={{ px: 0, pb: 0 }}>
              <Button onClick={handleCloseDialog} disabled={loading}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={loading}
                sx={{
                  '&.Mui-disabled': {
                    color: 'grey.500',
                    backgroundColor: 'action.disabledBackground',
                  },
                }}
              >
                {loading ? <CircularProgress size={24} /> : 'Send code'}
              </Button>
            </DialogActions>
          </Box>
        )}

        {step === STEP_CODE && (
          <Box component="form" onSubmit={handleConfirmReset} noValidate>
            <Alert severity="info" sx={{ mb: 2 }}>
              {successMessage}
            </Alert>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              Enter the 6-digit code from your email and choose a new password.
            </Typography>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                {error}
              </Alert>
            )}
            <TextField
              autoFocus
              fullWidth
              required
              label="Verification code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              inputProps={{ maxLength: 6, inputMode: 'numeric' }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <KeyOutlined color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              required
              label="New password"
              type={showNewPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlined color="action" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle password"
                      onClick={() => setShowNewPassword((s) => !s)}
                      edge="end"
                    >
                      {showNewPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              required
              label="Confirm new password"
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              error={confirmPassword.length > 0 && newPassword !== confirmPassword}
              helperText={confirmPassword.length > 0 && newPassword !== confirmPassword ? 'Passwords do not match' : ''}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle confirm password"
                      onClick={() => setShowConfirmPassword((s) => !s)}
                      edge="end"
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 2 }}
            />
            <DialogActions sx={{ px: 0, pb: 0 }}>
              <Button
                onClick={() => {
                  setStep(STEP_EMAIL);
                  setError('');
                  setCode('');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
                disabled={loading}
              >
                Back
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={loading || newPassword.length < 8 || newPassword !== confirmPassword}
                sx={{
                  '&.Mui-disabled': {
                    color: 'grey.500',
                    backgroundColor: 'action.disabledBackground',
                  },
                }}
              >
                {loading ? <CircularProgress size={24} /> : 'Reset password'}
              </Button>
            </DialogActions>
          </Box>
        )}

        {step === STEP_SUCCESS && (
          <>
            <Alert severity="success" sx={{ mb: 2 }}>
              {successMessage}
            </Alert>
            <DialogActions sx={{ px: 0, pb: 0 }}>
              <Button variant="contained" onClick={handleCloseDialog}>
                Sign in
              </Button>
            </DialogActions>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

ForgotPassword.propTypes = {
  handleClose: PropTypes.func.isRequired,
  open: PropTypes.bool.isRequired,
};

export default ForgotPassword;
