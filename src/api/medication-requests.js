import api from './client';

export const medicationRequestsApi = {
  async getPatientMedicationRequests(patientId, params = {}) {
    const response = await api.get(
      '/fhir/r4/medication-request',
      {
        params: {
          subject: `Patient/${patientId}`,
          _count: 100,
          ...params,
        },
      }
    );

    return response.data;
  },

  async getMedicationRequest(id) {
    const response = await api.get(
      `/fhir/r4/medication-request/${id}`
    );

    return response.data;
  },
};
