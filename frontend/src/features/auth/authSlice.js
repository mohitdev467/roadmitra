import { createSlice } from '@reduxjs/toolkit';

/** `initialized` turns true once the silent refresh on app boot has finished. */
const initialState = { user: null, accessToken: null, initialized: false };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.initialized = true;
    },
    setUser(state, action) {
      state.user = action.payload;
    },
    loggedOut(state) {
      state.user = null;
      state.accessToken = null;
      state.initialized = true;
    },
  },
});

export const { setCredentials, setUser, loggedOut } = authSlice.actions;
export default authSlice.reducer;
