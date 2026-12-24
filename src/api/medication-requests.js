import api from './client';

export const medicationRequestsApi = {
  getPatientMedicationRequests: async (patientId, params = {}) => {
    const response = await api.get('/fhir/r4/medication-request', {
      params: {
        subject: `Patient/${patientId}`,
        _count: 100,
        ...params,
      },
    });

    return response.data;
  },

  getMedicationRequest: async (id) => {
    const response = await api.get(
      `/fhir/r4/medication-request/${id}`
    );

    return response.data;
  },

  createMedicationRequest: async (medicationRequest) => {
    const response = await api.post(
      '/fhir/r4/medication-request',
      medicationRequest
    );

    return response.data;
  },

  updateMedicationRequest: async (id, medicationRequest, versionId) => {
    const response = await api.put(
      `/fhir/r4/medication-request/${id}`,
      medicationRequest,
      versionId
        ? { headers: { 'If-Match': `W/"${versionId}"` } }
        : undefined
    );

    return response.data;
  },

  deleteMedicationRequest: async (id, versionId) => {
    const response = await api.delete(
      `/fhir/r4/medication-request/${id}`,
      versionId
        ? { headers: { 'If-Match': `W/"${versionId}"` } }
        : undefined
    );

    return response.data;
  },
};
