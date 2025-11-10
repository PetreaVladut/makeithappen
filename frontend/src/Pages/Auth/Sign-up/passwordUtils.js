// Modularization Plan
// 1. Split SignUp form into logical components: PasswordField, UsernameField, EmailField, PersonalDetails, RoleSelect, SocialAuthButtons, Alerts.
// 2. Utilities and constants move to separate file: passwordUtils.js

// File: components/fields/PasswordField.jsx
// Contains the password field with validation and zxcvbn strength feedback.

// File: components/fields/UsernameField.jsx
// Contains username input, validation, and generator.

// File: components/fields/EmailField.jsx
// Handles email input and validation.

// File: components/fields/PersonalDetails.jsx
// Renders first and last name fields.

// File: components/fields/RoleSelect.jsx
// Dropdown for selecting user role.

// File: components/SocialAuthButtons.jsx
// Buttons and handlers for Google, Microsoft, Keycloak signups.

// File: components/Alerts.jsx
// Renders error or success alerts.

// File: Utilities/passwordUtils.js
// Contains:
// - validateEmail
// - generatePassword
// - passwordRules
// - generateUsername

// File: SignUp.jsx (main container)
// - Imports all modular components
// - Manages state, form submission, and form validation

// ---- Sample Export of passwordUtils.js ----

export const commonPasswords = [
    '123456','password','12345678','qwerty','123456789','12345','1234','111111','1234567','dragon',
    'baseball','abc123','football','monkey','letmein','shadow','master'
];

export const passwordRules = [
    { test: pwd => pwd.length >= 12, label: 'At least 12 characters' },
    { test: pwd => /[A-Z]/.test(pwd), label: 'One uppercase letter' },
    { test: pwd => /[a-z]/.test(pwd), label: 'One lowercase letter' },
    { test: pwd => /[0-9]/.test(pwd), label: 'One number' },
    { test: pwd => /[^A-Za-z0-9]/.test(pwd), label: 'One special character' },
    { test: pwd => !/\s/.test(pwd), label: 'No spaces' },
    { test: pwd => !commonPasswords.includes(pwd), label: 'Not a common password' },
    { test: pwd => new Set(pwd).size >= 6, label: 'Contains at least 6 unique characters' },
    { test: pwd => !/(.)\1{4,}/.test(pwd), label: 'No long repeated characters' },
];

export function generatePassword(length = 24) {
    if (length < 12 || length > 128) throw new Error('Password must be 12-128 characters.');
    const sets = {
        upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        lower: 'abcdefghijklmnopqrstuvwxyz',
        digit: '0123456789',
        symbol: '!@#$%^&*()-_=+[]{};:,.<>?/|\\'
    };
    const allChars = Object.values(sets).join('');
    const passwordChars = [
        sets.upper[Math.floor(Math.random() * sets.upper.length)],
        sets.lower[Math.floor(Math.random() * sets.lower.length)],
        sets.digit[Math.floor(Math.random() * sets.digit.length)],
        sets.symbol[Math.floor(Math.random() * sets.symbol.length)],
    ];
    while (passwordChars.length < length) {
        passwordChars.push(allChars[Math.floor(Math.random() * allChars.length)]);
    }
    return passwordChars.sort(() => 0.5 - Math.random()).join('');
}

export function validateEmail(email) {
    const trimmed = email.trim();
    if (!trimmed) return 'Email is required';
    if (trimmed.length > 254) return 'Email is too long';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Invalid email';
    const domain = trimmed.split('@')[1];
    if (['mailinator.com','tempmail.com'].includes(domain)) return 'Disposable email not allowed';
    return '';
}

export function generateUsername() {
    const timestamp = Date.now().toString(36);
    const perf = Math.floor(performance.now()).toString(36);
    const random = Math.random().toString(36).substring(2, 12);
    return `u_${timestamp}_${perf}_${random}`;
} // Sample export for Utilities
