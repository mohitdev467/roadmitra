import { baseApi } from '@/services/http/baseApi';

export const ownerApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    myGarages: b.query({ query: () => '/garages/mine', providesTags: ['Garage'] }),
    createGarage: b.mutation({
      query: (body) => ({ url: '/garages', method: 'POST', body }),
      invalidatesTags: ['Garage', 'Dashboard', 'Wallet'],
    }),
    updateGarage: b.mutation({
      query: ({ id, ...body }) => ({ url: `/garages/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Garage'],
    }),
    garageTeam: b.query({ query: (garageId) => `/garages/${garageId}/mechanics`, providesTags: ['Team'] }),
    addMechanic: b.mutation({
      query: ({ garageId, ...body }) => ({ url: `/garages/${garageId}/mechanics`, method: 'POST', body }),
      invalidatesTags: ['Team', 'Dashboard'],
    }),
    removeMechanic: b.mutation({
      query: ({ garageId, mechanicUserId }) => ({ url: `/garages/${garageId}/mechanics/${mechanicUserId}`, method: 'DELETE' }),
      invalidatesTags: ['Team', 'Dashboard'],
    }),
    ownerLive: b.query({ query: () => '/garages/mine/live' }),
    ownerDashboard: b.query({ query: () => '/dashboard/owner', providesTags: ['Dashboard', 'Wallet'] }),
  }),
});

export const {
  useMyGaragesQuery,
  useCreateGarageMutation,
  useUpdateGarageMutation,
  useGarageTeamQuery,
  useAddMechanicMutation,
  useRemoveMechanicMutation,
  useOwnerLiveQuery,
  useOwnerDashboardQuery,
} = ownerApi;
