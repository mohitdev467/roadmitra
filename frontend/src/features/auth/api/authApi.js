import { baseApi } from '@/services/http/baseApi';

export const authApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    login: b.mutation({ query: (body) => ({ url: '/auth/login', method: 'POST', body }) }),
    register: b.mutation({ query: (body) => ({ url: '/auth/register', method: 'POST', body }) }),
    refresh: b.mutation({ query: () => ({ url: '/auth/refresh', method: 'POST' }) }),
    logout: b.mutation({ query: () => ({ url: '/auth/logout', method: 'POST' }) }),
    me: b.query({ query: () => '/auth/me', providesTags: ['Me'] }),
    forgotPassword: b.mutation({ query: (body) => ({ url: '/auth/forgot-password', method: 'POST', body }) }),
    resetPassword: b.mutation({ query: (body) => ({ url: '/auth/reset-password', method: 'POST', body }) }),
    verifyEmail: b.mutation({ query: (body) => ({ url: '/auth/verify-email', method: 'POST', body }) }),
    resendVerification: b.mutation({ query: () => ({ url: '/auth/resend-verification', method: 'POST' }) }),
    changePassword: b.mutation({ query: (body) => ({ url: '/auth/change-password', method: 'POST', body }) }),
    updateProfile: b.mutation({
      query: (body) => ({ url: '/users/me', method: 'PATCH', body }),
      invalidatesTags: ['Me'],
    }),
    devOutbox: b.query({ query: () => '/mail/dev-outbox', keepUnusedDataFor: 0 }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useRefreshMutation,
  useLogoutMutation,
  useMeQuery,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useChangePasswordMutation,
  useUpdateProfileMutation,
  useLazyDevOutboxQuery,
} = authApi;
