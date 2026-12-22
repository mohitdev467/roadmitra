import { baseApi } from '@/services/http/baseApi';

export const mechanicApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    myMechanicProfile: b.query({ query: () => '/mechanics/me', providesTags: ['Mechanic'] }),
    updateMechanicProfile: b.mutation({
      query: (body) => ({ url: '/mechanics/me', method: 'PATCH', body }),
      invalidatesTags: ['Mechanic'],
    }),
    setOnline: b.mutation({
      query: (body) => ({ url: '/mechanics/me/online', method: 'PATCH', body }),
      invalidatesTags: ['Mechanic', 'Open'],
    }),
    mechanicDashboard: b.query({ query: () => '/dashboard/mechanic', providesTags: ['Dashboard', 'Wallet'] }),
  }),
});

export const { useMyMechanicProfileQuery, useUpdateMechanicProfileMutation, useSetOnlineMutation, useMechanicDashboardQuery } = mechanicApi;
