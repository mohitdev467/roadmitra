import { baseApi } from '@/services/http/baseApi';

export const walletApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    wallet: b.query({ query: (params) => ({ url: '/wallet', params }), providesTags: ['Wallet'] }),
    walletTopup: b.mutation({ query: (body) => ({ url: '/payments/wallet-topup', method: 'POST', body }) }),
  }),
});

export const { useWalletQuery, useWalletTopupMutation } = walletApi;
