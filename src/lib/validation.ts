const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/g;
const BOOK_ID_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const HEX_TOKEN_REGEX = /^[a-f0-9]{64}$/i;
const TOTP_REGEX = /^\d{6}$/;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string) {
  if (!email || email.length > 255) {
    return { ok: false, error: "Invalid email." };
  }
  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, error: "Invalid email." };
  }
  return { ok: true };
}

export function validatePassword(password: string) {
  if (!password || password.length < 8 || password.length > 72) {
    return { ok: false, error: "Password must be 8-72 characters." };
  }
  return { ok: true };
}

export function sanitizeTextInput(value: string, maxLength = 255) {
  return value.replace(CONTROL_CHAR_REGEX, "").trim().slice(0, maxLength);
}

export function sanitizeDisplayText(value: string, maxLength = 255) {
  return sanitizeTextInput(value, maxLength).replace(/[<>]/g, "");
}

export function validateBookId(id: string) {
  if (!BOOK_ID_REGEX.test(id)) {
    return { ok: false, error: "Invalid book id." };
  }
  return { ok: true };
}

export function validateVerificationToken(token: string) {
  if (!HEX_TOKEN_REGEX.test(token)) {
    return { ok: false, error: "Invalid verification token." };
  }
  return { ok: true };
}

export function validateTotpCode(code: string) {
  if (!TOTP_REGEX.test(code)) {
    return { ok: false, error: "Authenticator code must be 6 digits." };
  }
  return { ok: true };
}
