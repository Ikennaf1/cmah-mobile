import api from './client';

export const encountersApi = {
  async getPatientEncounters(patientId, params = {}) {
    const response = await api.get('/fhir/r4/encounter', {
      params: {
        subject: `Patient/${patientId}`,
        _count: 100,
        ...params,
      },
    });

    return response.data;
  },

  async createEncounter(encounter) {
    const response = await api.post('/fhir/r4/encounter', encounter);
    return response.data;
  },

  async getEncounter(id) {
    const response = await api.get(`/fhir/r4/encounter/${id}`);
    return response.data;
  },

  async updateEncounter(id, encounter, versionId) {
    const response = await api.put(
      `/fhir/r4/encounter/${id}`,
      encounter,
      versionId
        ? { headers: { 'If-Match': `W/"${versionId}"` } }
        : undefined
    );

    return response.data;
  },

  async deleteEncounter(id) {
    const response = await api.delete(`/fhir/r4/encounter/${id}`);
    return response.data;
  },
};
