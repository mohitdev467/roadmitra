import { baseApi } from '@/services/http/baseApi';

const bookingTags = (id) => [{ type: 'Booking', id }, 'Bookings', 'Dashboard', 'Open'];

export const bookingApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    services: b.query({
      query: (params) => ({ url: '/services', params: params ?? undefined }),
      providesTags: ['Services'],
    }),
    nearbyMechanics: b.query({
      query: (params) => ({ url: '/mechanics/nearby', params }),
      providesTags: ['Mechanics'],
    }),
    createBooking: b.mutation({
      query: (body) => ({ url: '/bookings', method: 'POST', body }),
      invalidatesTags: ['Bookings', 'Dashboard', 'Me', 'Memberships'],
    }),
    bookings: b.query({ query: (params) => ({ url: '/bookings', params }), providesTags: ['Bookings'] }),
    activeBooking: b.query({ query: () => '/bookings/active', providesTags: ['Bookings'] }),
    booking: b.query({ query: (id) => `/bookings/${id}`, providesTags: (_r, _e, id) => [{ type: 'Booking', id }] }),
    openRequests: b.query({ query: () => '/bookings/open', providesTags: ['Open'] }),
    garageOpenRequests: b.query({ query: () => '/bookings/open/garage', providesTags: ['Open'] }),
    acceptBooking: b.mutation({
      query: (id) => ({ url: `/bookings/${id}/accept`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [...bookingTags(id), 'Mechanic'],
    }),
    assignBooking: b.mutation({
      query: ({ id, mechanicUserId }) => ({ url: `/bookings/${id}/assign`, method: 'POST', body: { mechanicUserId } }),
      invalidatesTags: (_r, _e, { id }) => [...bookingTags(id), 'Team'],
    }),
    arrive: b.mutation({
      query: ({ id, otp }) => ({ url: `/bookings/${id}/arrive`, method: 'POST', body: { otp } }),
      invalidatesTags: (_r, _e, { id }) => bookingTags(id),
    }),
    sendQuote: b.mutation({
      query: ({ id, items }) => ({ url: `/bookings/${id}/quote`, method: 'POST', body: { items } }),
      invalidatesTags: (_r, _e, { id }) => bookingTags(id),
    }),
    respondQuote: b.mutation({
      query: ({ id, approve }) => ({ url: `/bookings/${id}/quote/respond`, method: 'POST', body: { approve } }),
      invalidatesTags: (_r, _e, { id }) => bookingTags(id),
    }),
    completeBooking: b.mutation({
      query: (id) => ({ url: `/bookings/${id}/complete`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [...bookingTags(id), 'Mechanic'],
    }),
    cancelBooking: b.mutation({
      query: ({ id, reason }) => ({ url: `/bookings/${id}/cancel`, method: 'POST', body: { reason } }),
      invalidatesTags: (_r, _e, { id }) => [...bookingTags(id), 'Mechanic', 'Me', 'Memberships'],
    }),
    rateBooking: b.mutation({
      query: ({ id, ...body }) => ({ url: `/bookings/${id}/rate`, method: 'POST', body }),
      invalidatesTags: (_r, _e, { id }) => bookingTags(id),
    }),
    shareBooking: b.mutation({ query: (id) => ({ url: `/bookings/${id}/share`, method: 'POST' }) }),
    demoAdvance: b.mutation({
      query: (id) => ({ url: `/bookings/${id}/demo/advance`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => bookingTags(id),
    }),
    trackPublic: b.query({ query: (token) => `/track/${token}` }),

    messages: b.query({
      query: (bookingId) => `/bookings/${bookingId}/messages`,
      providesTags: (_r, _e, id) => [{ type: 'Chat', id }],
    }),
    sendMessage: b.mutation({
      query: ({ bookingId, body }) => ({ url: `/bookings/${bookingId}/messages`, method: 'POST', body: { body } }),
    }),
    raiseSos: b.mutation({ query: (body) => ({ url: '/safety/sos', method: 'POST', body }) }),

    createPaymentOrder: b.mutation({ query: (bookingId) => ({ url: '/payments/order', method: 'POST', body: { bookingId } }) }),
    verifyPayment: b.mutation({
      query: ({ orderId, paymentId, signature }) => ({ url: '/payments/verify', method: 'POST', body: { orderId, paymentId, signature } }),
      invalidatesTags: ['Bookings', 'Booking', 'Payments', 'Dashboard', 'Wallet', 'Memberships', 'Me'],
    }),
    cashPayment: b.mutation({
      query: (bookingId) => ({ url: '/payments/cash', method: 'POST', body: { bookingId } }),
      invalidatesTags: (_r, _e, id) => [...bookingTags(id), 'Payments', 'Mechanic', 'Wallet'],
    }),
  }),
});

export const {
  useServicesQuery,
  useNearbyMechanicsQuery,
  useCreateBookingMutation,
  useBookingsQuery,
  useActiveBookingQuery,
  useBookingQuery,
  useOpenRequestsQuery,
  useGarageOpenRequestsQuery,
  useAcceptBookingMutation,
  useAssignBookingMutation,
  useArriveMutation,
  useSendQuoteMutation,
  useRespondQuoteMutation,
  useCompleteBookingMutation,
  useCancelBookingMutation,
  useRateBookingMutation,
  useShareBookingMutation,
  useDemoAdvanceMutation,
  useTrackPublicQuery,
  useMessagesQuery,
  useSendMessageMutation,
  useRaiseSosMutation,
  useCreatePaymentOrderMutation,
  useVerifyPaymentMutation,
  useCashPaymentMutation,
} = bookingApi;
