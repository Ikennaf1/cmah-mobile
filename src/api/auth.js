import api from './client';

export const authApi = {
  async register(payload) {
    const response = await api.post('/auth/register', {
      name: payload.name,
      email: payload.email,
      password: payload.password,
      password_confirmation: payload.password_confirmation,
      device_name: 'CMAH Mobile App',
    });
  
    return response.data.data;
  },
  
  async login(credentials) {
    const response = await api.post('/auth/login', {
      email: credentials.email,
      password: credentials.password,
      device_name: credentials.device_name || 'CMAH Mobile App',
    });

    return response.data.data;
  },

  async getAuthenticatedUser() {
    const response = await api.get('/auth/me');
    return response.data.data;
  },

  async logout() {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  async logoutAll() {
    const response = await api.post('/auth/logout-all');
    return response.data;
  },

  async forgotPassword(email) {
    const response = await api.post('/auth/forgot-password', {
      email,
    });

    return response.data;
  },

  async resetPassword(payload) {
    const response = await api.post('/auth/reset-password', payload);
    return response.data;
  },

  async changePassword(payload) {
    const response = await api.put('/auth/change-password', payload);
    return response.data.data;
  },

  async updateProfile(payload) {
    const response = await api.put('/auth/profile', payload);
    return response.data.data;
  },

  async getTokens() {
    const response = await api.get('/auth/tokens');
    return response.data.data;
  },

  async revokeToken(tokenId) {
    const response = await api.delete(`/auth/tokens/${tokenId}`);
    return response.data;
  },
};
