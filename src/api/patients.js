import api from './client';

export const patientsApi = {
  async getPatients(params = {}) {
    const response = await api.get('/fhir/r4/patient', { params });
    return response.data;
  },

  async getPatient(id) {
    const response = await api.get(`/fhir/r4/patient/${id}`);
    return response.data;
  },

  async createPatient(patient) {
    const response = await api.post('/fhir/r4/patient', patient);
    return response.data;
  },

  async updatePatient(id, patient) {
    const response = await api.put(`/fhir/r4/patient/${id}`, patient);
    return response.data;
  },
};
