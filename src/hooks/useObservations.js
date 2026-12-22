import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { observationsApi } from '../api/observations';

export const usePatientObservations = (
    patientId,
    params = {}
  ) =>
    useQuery({
      queryKey: ['patient-observations', patientId, params],
      queryFn: () =>
        observationsApi.getPatientObservations(
          patientId,
          params
        ),
      enabled: Boolean(patientId),
      placeholderData: previousData => previousData,
});
  
export const useObservation = id =>
    useQuery({
      queryKey: ['observation', id],
      queryFn: () => observationsApi.getObservation(id),
      enabled: Boolean(id),
});
  
export const useCreateObservation = patientId => {
    const queryClient = useQueryClient();
  
    return useMutation({
      mutationFn: observationsApi.createObservation,
  
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ['patient-observations', patientId],
        });
      },
    });
};
  
export const useUpdateObservation = () => {
    const queryClient = useQueryClient();
  
    return useMutation({
      mutationFn: ({ id, observation }) =>
        observationsApi.updateObservation(id, observation),
  
      onSuccess: (updatedObservation, variables) => {
        queryClient.setQueryData(
          ['observation', variables.id],
          updatedObservation
        );
  
        queryClient.invalidateQueries({
          queryKey: ['patient-observations'],
        });
      },
    });
};
  
export const useDeleteObservation = () => {
    const queryClient = useQueryClient();
  
    return useMutation({
      mutationFn: observationsApi.deleteObservation,
  
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ['patient-observations'],
        });
      },
    });
};
