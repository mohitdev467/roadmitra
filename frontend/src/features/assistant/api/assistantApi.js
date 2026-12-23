import { baseApi } from '@/services/http/baseApi';

export const assistantApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    assistantStatus: b.query({
      query: () => '/assistant/status',
    }),
    assistantChat: b.mutation({
      query: (body) => ({ url: '/assistant/chat', method: 'POST', body }),
    }),
  }),
});

export const { useAssistantStatusQuery, useAssistantChatMutation } = assistantApi;
