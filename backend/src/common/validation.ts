export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
export const INDIAN_PHONE_MESSAGE = 'Enter a valid 10 digit Indian mobile number';

/** MH12AB1234, MH 12 AB 1234, DL3CAB1234, KA01F1234 */
export const VEHICLE_NUMBER_REGEX = /^[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{0,3}[ -]?\d{4}$/i;
export const VEHICLE_NUMBER_MESSAGE = 'Enter a valid vehicle number e.g. MH12AB1234';

export const NAME_REGEX = /^[A-Za-z][A-Za-z .'-]{1,118}$/;
export const NAME_MESSAGE = 'Name can contain only letters, spaces, dot, apostrophe and hyphen';

export const GST_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const DRIVING_LICENSE_REGEX = /^[A-Z]{2}[ -]?\d{2}[ -]?\d{4}[ -]?\d{7}$/i;

export const normalizeVehicleNumber = (v?: string | null) => (v ? v.toUpperCase().replace(/[\s-]/g, '') : v ?? null);
