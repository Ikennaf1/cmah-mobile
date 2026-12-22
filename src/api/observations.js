import api from './client';

export const observationsApi = {
  async getPatientObservations(patientId, params = {}) {
    const response = await api.get('/fhir/r4/observation', {
      params: {
        patient: patientId,
        _count: 100,
        ...params,
      },
    });

    return response.data;
  },

  async createObservation(observation) {
    const response = await api.post(
      '/fhir/r4/observation',
      observation
    );

    return response.data;
  },

  async getObservation(id) {
    const response = await api.get(
      `/fhir/r4/observation/${id}`
    );

    return response.data;
  },

  async updateObservation(id, observation) {
    const response = await api.put(
      `/fhir/r4/observation/${id}`,
      observation
    );

    return response.data;
  },

  async deleteObservation(id) {
    const response = await api.delete(
      `/fhir/r4/observation/${id}`
    );

    return response.data;
  },
};
