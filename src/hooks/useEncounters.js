import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { encountersApi } from '../api/encounters';

export const usePatientEncounters = (patientId, params = {}) => {
  return useQuery({
    queryKey: ['patient-encounters', patientId, params],
    queryFn: () => encountersApi.getPatientEncounters(patientId, params),
    enabled: Boolean(patientId),
    placeholderData: previousData => previousData,
  });
};

export const useEncounter = id => {
  return useQuery({
    queryKey: ['encounter', id],
    queryFn: () => encountersApi.getEncounter(id),
    enabled: Boolean(id),
  });
};

export const useCreateEncounter = patientId => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: encountersApi.createEncounter,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['patient-encounters', patientId],
      });

      queryClient.invalidateQueries({
        queryKey: ['encounters'],
      });

      queryClient.invalidateQueries({
        queryKey: ['clinical-history', patientId],
      });
    },
  });
};

export const useUpdateEncounter = patientId => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, encounter, versionId }) =>
      encountersApi.updateEncounter(id, encounter, versionId),

    onSuccess: (updatedEncounter, variables) => {
      queryClient.setQueryData(
        ['encounter', variables.id],
        updatedEncounter
      );

      queryClient.invalidateQueries({
        queryKey: ['patient-encounters', patientId],
      });

      queryClient.invalidateQueries({
        queryKey: ['encounters'],
      });

      queryClient.invalidateQueries({
        queryKey: ['clinical-history', patientId],
      });
    },
  });
};

export const useDeleteEncounter = patientId => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: encountersApi.deleteEncounter,

    onSuccess: (_, id) => {
      queryClient.removeQueries({
        queryKey: ['encounter', id],
      });

      queryClient.invalidateQueries({
        queryKey: ['patient-encounters', patientId],
      });

      queryClient.invalidateQueries({
        queryKey: ['encounters'],
      });

      queryClient.invalidateQueries({
        queryKey: ['clinical-history', patientId],
      });
    },
  });
};
