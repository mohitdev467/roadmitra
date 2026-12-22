import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { API_ORIGIN } from '@/services/http/baseApi';

dayjs.extend(relativeTime);

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const inrWhole = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const money = (v) => inr.format(Number(v ?? 0));
export const moneyWhole = (v) => inrWhole.format(Number(v ?? 0));
export const dateTime = (v) => (v ? dayjs(v).format('DD MMM YYYY, hh:mm A') : '—');
export const dateOnly = (v) => (v ? dayjs(v).format('DD MMM YYYY') : '—');
export const fromNow = (v) => (v ? dayjs(v).fromNow() : '—');
export const firstName = (name = '') => name.trim().split(/\s+/)[0] || '';
export const initials = (name = '') => name.trim().charAt(0).toUpperCase() || '?';

/** Uploaded files are served by the API; in production the API lives on a different origin. */
export const fileUrl = (url) => (!url ? url : /^https?:\/\//.test(url) ? url : `${API_ORIGIN}${url}`);

export const apiError = (err, fallback = 'Something went wrong. Please try again.') => {
  if (err?.status === 'FETCH_ERROR') return 'Cannot reach the server. Check your internet connection.';
  if (err?.status === 429) return 'Too many attempts. Please wait a minute and try again.';
  const message = err?.data?.message;
  if (!message) return fallback;
  return Array.isArray(message) ? message[0] : message;
};
