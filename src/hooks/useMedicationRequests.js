import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  
  export const useMedicationRequest = (id) => {
    return useQuery({
      queryKey: ['medication-request', id],
      queryFn: () =>
        medicationRequestsApi.getMedicationRequest(id),
      enabled: Boolean(id),
    });
  };
  
  export const useCreateMedicationRequest = (patientId) => {
    const queryClient = useQueryClient();
  
    return useMutation({
      mutationFn: medicationRequestsApi.createMedicationRequest,
  
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ['patient-medication-requests', patientId],
        });
  
        queryClient.invalidateQueries({
          queryKey: ['clinical-history', patientId],
        });
      },
    });
  };
  
  export const useUpdateMedicationRequest = (patientId) => {
    const queryClient = useQueryClient();
  
    return useMutation({
      mutationFn: ({ id, medicationRequest, versionId }) =>
        medicationRequestsApi.updateMedicationRequest(
          id,
          medicationRequest,
          versionId
        ),
  
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({
          queryKey: ['patient-medication-requests', patientId],
        });
  
        queryClient.invalidateQueries({
          queryKey: ['medication-request', variables.id],
        });
  
        queryClient.invalidateQueries({
          queryKey: ['clinical-history', patientId],
        });
      },
    });
  };
  
  export const useDeleteMedicationRequest = (patientId) => {
    const queryClient = useQueryClient();
  
    return useMutation({
      mutationFn: ({ id, versionId }) =>
        medicationRequestsApi.deleteMedicationRequest(
          id,
          versionId
        ),
  
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({
          queryKey: ['patient-medication-requests', patientId],
        });
  
        queryClient.invalidateQueries({
          queryKey: ['medication-request', variables.id],
        });
  
        queryClient.invalidateQueries({
          queryKey: ['clinical-history', patientId],
        });
      },
    });
  };
  