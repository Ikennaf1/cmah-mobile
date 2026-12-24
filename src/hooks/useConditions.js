import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { conditionsApi } from '../api/conditions';

export const usePatientConditions = (patientId, params = {}) => {
  return useQuery({
    queryKey: ['patient-conditions', patientId, params],
    queryFn: () => conditionsApi.getPatientConditions(patientId, params),
    enabled: Boolean(patientId),
  });
};

export const useCondition = (id) => {
  return useQuery({
    queryKey: ['condition', id],
    queryFn: () => conditionsApi.getCondition(id),
    enabled: Boolean(id),
  });
};

export const useCreateCondition = (patientId) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: conditionsApi.createCondition,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['patient-conditions', patientId],
      });
      queryClient.invalidateQueries({
        queryKey: ['clinical-history', patientId],
      });
    },
  });
};

export const useUpdateCondition = (patientId) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, condition, versionId }) =>
      conditionsApi.updateCondition(id, condition, versionId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['patient-conditions', patientId],
      });
      queryClient.invalidateQueries({
        queryKey: ['condition', variables.id],
      });
    },
  });
};

export const useDeleteCondition = (patientId) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: conditionsApi.deleteCondition,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['patient-conditions', patientId],
      });
    },
  });
};
