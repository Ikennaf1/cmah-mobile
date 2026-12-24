import api from './client';

export const conditionsApi = {
  getPatientConditions: async (patientId, params = {}) => {
    const response = await api.get('/fhir/r4/condition', {
      params: {
        subject: `Patient/${patientId}`,
        _count: 100,
        ...params,
      },
    });

    return response.data;
  },

  getCondition: async (id) => {
    const response = await api.get(`/fhir/r4/condition/${id}`);
    return response.data;
  },

  createCondition: async (condition) => {
    const response = await api.post('/fhir/r4/condition', condition);
    return response.data;
  },

  updateCondition: async (id, condition, versionId) => {
    const response = await api.put(
      `/fhir/r4/condition/${id}`,
      condition,
      versionId
        ? { headers: { 'If-Match': `W/"${versionId}"` } }
        : undefined
    );

    return response.data;
  },

  deleteCondition: async (id) => {
    const response = await api.delete(`/fhir/r4/condition/${id}`);
    return response.data;
  },
};
