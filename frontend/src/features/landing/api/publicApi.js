import { baseApi } from '@/services/http/baseApi';

/** Public, unauthenticated data used by the marketing site and booking screens. */
export const publicApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    publicPricing: b.query({ query: () => '/pricing', providesTags: ['Pricing'] }),
    pricingPolicy: b.query({ query: () => '/pricing/policy' }),
    membershipPlans: b.query({
      query: (params) => ({ url: '/memberships/plans', params: params ?? undefined }),
      providesTags: ['Plans'],
    }),
    createLead: b.mutation({ query: (body) => ({ url: '/leads', method: 'POST', body }) }),
  }),
});

export const { usePublicPricingQuery, usePricingPolicyQuery, useMembershipPlansQuery, useCreateLeadMutation } = publicApi;
