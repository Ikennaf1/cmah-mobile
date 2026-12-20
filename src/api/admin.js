import api from './client';

export const adminApi = {
  async getPendingRegistrations(params = {}) {
    const response = await api.get('/admin/registrations', {
      params,
    });

    return response.data.data;
  },

  async approveRegistration(userId, role) {
    const response = await api.post(
      `/admin/registrations/${userId}/approve`,
      { role }
    );

    return response.data.data;
  },

  async rejectRegistration(userId) {
    const response = await api.post(
      `/admin/registrations/${userId}/reject`
    );

    return response.data.data;
  },
};
