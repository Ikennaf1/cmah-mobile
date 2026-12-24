import { useQuery } from '@tanstack/react-query';
import { medicationRequestsApi } from '../api/medication-requests';

export const usePatientMedicationRequests = (patientId, params = {}) => {
  return useQuery({
    queryKey: ['patient-medication-requests', patientId, params],
    queryFn: () =>
      medicationRequestsApi.getPatientMedicationRequests(
        patientId,
        params
      ),
    enabled: Boolean(patientId),
    placeholderData: previousData => previousData,
  });
};

export const useMedicationRequest = id => {
  return useQuery({
    queryKey: ['medication-request', id],
    queryFn: () => medicationRequestsApi.getMedicationRequest(id),
    enabled: Boolean(id),
  });
};
