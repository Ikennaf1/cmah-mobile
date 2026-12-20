import api from './client';

export const adminApi = {
  // Pending registrations
  async getPendingRegistrations(params = {}) {
    const response = await api.get('/admin/registrations', { params });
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

  // Staff management
  async getStaff(params = {}) {
    const response = await api.get('/admin/staff', { params });
    return response.data.data;
  },

  async updateStaffRole(userId, role) {
    const response = await api.put(
      `/admin/staff/${userId}/role`,
      { role }
    );

    return response.data.data;
  },

  async deactivateStaff(userId) {
    const response = await api.post(
      `/admin/staff/${userId}/deactivate`
    );

    return response.data.data;
  },

  async reactivateStaff(userId) {
    const response = await api.post(
      `/admin/staff/${userId}/reactivate`
    );

    return response.data.data;
  },
};
