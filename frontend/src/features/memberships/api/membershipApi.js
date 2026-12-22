import { baseApi } from '@/services/http/baseApi';

export const membershipApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    myMemberships: b.query({ query: () => '/memberships/mine', providesTags: ['Memberships'] }),
    membershipOrder: b.mutation({ query: (body) => ({ url: '/payments/membership-order', method: 'POST', body }) }),
    customerDashboard: b.query({ query: () => '/dashboard/customer', providesTags: ['Dashboard', 'Memberships', 'Me'] }),
  }),
});

export const { useMyMembershipsQuery, useMembershipOrderMutation, useCustomerDashboardQuery } = membershipApi;
