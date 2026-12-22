/**
 * Form rules mirror the backend class-validator DTOs so users see the same
 * message before submitting that the API would return.
 */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,64}$/;
export const PHONE_REGEX = /^[6-9]\d{9}$/;
export const NAME_REGEX = /^[A-Za-z][A-Za-z .'-]{1,118}$/;
export const VEHICLE_NUMBER_REGEX = /^[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{0,3}[ -]?\d{4}$/i;
export const GST_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const DRIVING_LICENSE_REGEX = /^[A-Z]{2}[ -]?\d{2}[ -]?\d{4}[ -]?\d{7}$/i;
export const OTP_REGEX = /^\d{4}$/;

const trimmed = (value) => (typeof value === 'string' ? value.trim() : value);

export const rules = {
  required: (label = 'This field') => ({ required: true, whitespace: true, message: `${label} is required` }),
  name: [
    { required: true, whitespace: true, message: 'Enter your full name' },
    { pattern: NAME_REGEX, message: 'Use letters, spaces, dot, apostrophe or hyphen only' },
  ],
  email: [
    { required: true, message: 'Enter your email' },
    { type: 'email', message: 'Enter a valid email address' },
  ],
  phone: [
    { required: true, message: 'Enter your mobile number' },
    { pattern: PHONE_REGEX, message: 'Enter a valid 10 digit Indian mobile number' },
  ],
  optionalPhone: [{ pattern: PHONE_REGEX, message: 'Enter a valid 10 digit Indian mobile number' }],
  password: [
    { required: true, message: 'Create a password' },
    { pattern: PASSWORD_REGEX, message: '8+ characters with uppercase, lowercase, number & symbol' },
  ],
  vehicleNumber: [{ pattern: VEHICLE_NUMBER_REGEX, message: 'Enter a valid vehicle number, e.g. MH12AB1234' }],
  requiredVehicleNumber: [
    { required: true, message: 'Enter the vehicle number' },
    { pattern: VEHICLE_NUMBER_REGEX, message: 'Enter a valid vehicle number, e.g. MH12AB1234' },
  ],
  gst: [{ pattern: GST_REGEX, message: 'Enter a valid 15 character GSTIN' }],
  drivingLicense: [{ pattern: DRIVING_LICENSE_REGEX, message: 'Enter a valid licence number, e.g. MH12 20190012345' }],
  otp: [
    { required: true, message: 'Enter the 4 digit OTP' },
    { pattern: OTP_REGEX, message: 'OTP must be 4 digits' },
  ],
  minText: (min, label) => [
    { required: true, whitespace: true, message: `${label} is required` },
    { min, message: `${label} must be at least ${min} characters` },
  ],
  confirmPassword: (field = 'password') => [
    { required: true, message: 'Confirm your password' },
    ({ getFieldValue }) => ({
      validator: (_, value) =>
        !value || getFieldValue(field) === value ? Promise.resolve() : Promise.reject(new Error('Passwords do not match')),
    }),
  ],
  mustAccept: (message) => [{ validator: (_, value) => (value ? Promise.resolve() : Promise.reject(new Error(message))) }],
};

export const passwordStrength = (pwd = '') =>
  [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/, /.{8,}/].reduce((score, re) => score + (re.test(pwd) ? 20 : 0), 0);

/** Normalises free-text before sending: collapses whitespace, drops empty strings. */
export const clean = (values) =>
  Object.fromEntries(
    Object.entries(values)
      .map(([k, v]) => [k, typeof v === 'string' ? trimmed(v).replace(/\s+/g, ' ') : v])
      .filter(([, v]) => v !== '' && v !== undefined),
  );

/** Allow only digits while typing in phone / OTP fields. */
export const digitsOnly = (e) => e.target.value.replace(/\D/g, '');
