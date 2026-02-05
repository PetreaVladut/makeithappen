const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (email) =>
  (email || '').trim().length > 0 && EMAIL_REGEX.test((email || '').trim());

export { EMAIL_REGEX };
