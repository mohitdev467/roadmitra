import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { loggedOut, setCredentials } from '@/features/auth/authSlice';

export const API_ORIGIN = import.meta.env.VITE_API_URL || '';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: `${API_ORIGIN}/api/v1`,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.accessToken;
    if (token) headers.set('authorization', `Bearer ${token}`);
    return headers;
  },
});

let refreshing = null;

/** Silently rotates the access token using the httpOnly refresh cookie, then retries once. */
const baseQueryWithReauth = async (args, api, extra) => {
  let result = await rawBaseQuery(args, api, extra);
  const url = typeof args === 'string' ? args : args.url;
  if (result.error?.status === 401 && !url.startsWith('/auth/')) {
    refreshing ??= (async () => {
      const r = await rawBaseQuery({ url: '/auth/refresh', method: 'POST' }, api, extra);
      if (r.data) {
        api.dispatch(setCredentials(r.data));
        return true;
      }
      api.dispatch(loggedOut());
      return false;
    })().finally(() => {
      refreshing = null;
    });
    if (await refreshing) result = await rawBaseQuery(args, api, extra);
  }
  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Me',
    'Booking',
    'Bookings',
    'Open',
    'Mechanic',
    'Mechanics',
    'Garage',
    'Team',
    'Users',
    'Services',
    'Pricing',
    'Dashboard',
    'Payments',
    'Wallet',
    'Plans',
    'Memberships',
    'Sos',
    'Leads',
    'Chat',
    'Dues',
  ],
  endpoints: () => ({}),
});

/** Multipart upload outside RTK Query (FormData + progress-free). Returns { url, name, size, mimeType }. */
export async function uploadFile(file, getState) {
  const body = new FormData();
  body.append('file', file);
  const token = getState().auth.accessToken;
  const res = await fetch(`${API_ORIGIN}/api/v1/uploads`, {
    method: 'POST',
    body,
    credentials: 'include',
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { status: res.status, data };
  return data;
}
