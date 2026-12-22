import { baseApi } from '@/services/http/baseApi';

export const adminApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    adminDashboard: b.query({ query: () => '/dashboard/admin', providesTags: ['Dashboard', 'Sos', 'Dues', 'Leads'] }),
    users: b.query({ query: (params) => ({ url: '/users', params }), providesTags: ['Users'] }),
    setUserStatus: b.mutation({
      query: ({ id, isActive }) => ({ url: `/users/${id}/status`, method: 'PATCH', body: { isActive } }),
      invalidatesTags: ['Users'],
    }),
    adminMechanics: b.query({ query: (params) => ({ url: '/mechanics', params }), providesTags: ['Mechanics'] }),
    setKyc: b.mutation({
      query: ({ id, ...body }) => ({ url: `/mechanics/${id}/kyc`, method: 'PATCH', body }),
      invalidatesTags: ['Mechanics', 'Dashboard'],
    }),
    adminLive: b.query({ query: () => '/mechanics/live' }),
    adminGarages: b.query({ query: (params) => ({ url: '/garages', params }), providesTags: ['Garage'] }),
    verifyGarage: b.mutation({
      query: ({ id, isVerified }) => ({ url: `/garages/${id}/verify`, method: 'PATCH', body: { isVerified } }),
      invalidatesTags: ['Garage', 'Dashboard'],
    }),
    allServices: b.query({ query: () => '/services/all', providesTags: ['Services'] }),
    createService: b.mutation({ query: (body) => ({ url: '/services', method: 'POST', body }), invalidatesTags: ['Services'] }),
    updateService: b.mutation({
      query: ({ id, ...body }) => ({ url: `/services/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Services'],
    }),
    pricing: b.query({ query: () => '/pricing', providesTags: ['Pricing'] }),
    upsertPricing: b.mutation({ query: (body) => ({ url: '/pricing', method: 'PUT', body }), invalidatesTags: ['Pricing'] }),

    sosAlerts: b.query({ query: (params) => ({ url: '/safety/sos', params }), providesTags: ['Sos'] }),
    resolveSos: b.mutation({
      query: ({ id, resolutionNote }) => ({ url: `/safety/sos/${id}/resolve`, method: 'PATCH', body: { resolutionNote } }),
      invalidatesTags: ['Sos', 'Dashboard'],
    }),
    allPlans: b.query({ query: () => '/memberships/plans/all', providesTags: ['Plans'] }),
    createPlan: b.mutation({ query: (body) => ({ url: '/memberships/plans', method: 'POST', body }), invalidatesTags: ['Plans'] }),
    updatePlan: b.mutation({
      query: ({ id, ...body }) => ({ url: `/memberships/plans/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Plans'],
    }),
    memberships: b.query({ query: (params) => ({ url: '/memberships', params }), providesTags: ['Memberships'] }),
    leads: b.query({ query: (params) => ({ url: '/leads', params }), providesTags: ['Leads'] }),
    updateLead: b.mutation({
      query: ({ id, status }) => ({ url: `/leads/${id}`, method: 'PATCH', body: { status } }),
      invalidatesTags: ['Leads', 'Dashboard'],
    }),
    partnerDues: b.query({ query: () => '/wallet/dues', providesTags: ['Dues'] }),
  }),
});

export const {
  useAdminDashboardQuery,
  useUsersQuery,
  useSetUserStatusMutation,
  useAdminMechanicsQuery,
  useSetKycMutation,
  useAdminLiveQuery,
  useAdminGaragesQuery,
  useVerifyGarageMutation,
  useAllServicesQuery,
  useCreateServiceMutation,
  useUpdateServiceMutation,
  usePricingQuery,
  useUpsertPricingMutation,
  useSosAlertsQuery,
  useResolveSosMutation,
  useAllPlansQuery,
  useCreatePlanMutation,
  useUpdatePlanMutation,
  useMembershipsQuery,
  useLeadsQuery,
  useUpdateLeadMutation,
  usePartnerDuesQuery,
} = adminApi;
