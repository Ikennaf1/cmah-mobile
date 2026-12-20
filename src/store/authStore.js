import { create } from 'zustand';
import { authApi } from '../api/auth';
import { tokenStorage } from '../utils/tokenStorage';

export const useAuthStore = create((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isInitializing: true,

  // Register a new staff account
  register: async (payload) => {
    const result = await authApi.register(payload);

    if (!result?.user) {
      throw new Error('Invalid registration response.');
    }

    return result;
  },

  // Authenticate user
  login: async (credentials) => {
    const result = await authApi.login(credentials);

    if (!result?.token || !result?.user) {
      throw new Error('Invalid authentication response.');
    }

    await tokenStorage.setToken(result.token);

    set({
      user: result.user,
      token: result.token,
      isAuthenticated: true,
      isInitializing: false,
    });

    return result.user;
  },

  // Restore an existing session
  restoreSession: async () => {
    try {
      const token = await tokenStorage.getToken();

      if (!token) {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isInitializing: false,
        });

        return;
      }

      const user = await authApi.getAuthenticatedUser();

      set({
        user,
        token,
        isAuthenticated: true,
        isInitializing: false,
      });
    } catch (error) {
      // Only discard the session when the token is rejected.
      if (error.response?.status === 401) {
        await tokenStorage.removeToken();

        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isInitializing: false,
        });

        return;
      }

      // Network errors should not silently destroy a valid token.
      set({
        isInitializing: false,
      });

      throw error;
    }
  },

  // Logout current device
  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      await tokenStorage.removeToken();

      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isInitializing: false,
      });
    }
  },

  // Update the current user in memory
  setUser: (user) => {
    set({ user });
  },

  // Change password and replace the revoked token
  changePassword: async (payload) => {
    const result = await authApi.changePassword(payload);

    if (!result?.token) {
      throw new Error('The server did not return a replacement token.');
    }

    await tokenStorage.setToken(result.token);

    set({
      token: result.token,
    });

    return result;
  },

  // Clear local authentication state
  clearSession: async () => {
    await tokenStorage.removeToken();

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isInitializing: false,
    });
  },
}));
