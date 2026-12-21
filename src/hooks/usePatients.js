import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { patientsApi } from '../api/patients';
  
export const usePatients = (params = {}) => useQuery({
    queryKey: ['patients', params],
    queryFn: () => patientsApi.getPatients(params),
    placeholderData: previousData => previousData,
});
  
export const usePatient = id => useQuery({
    queryKey: ['patient', id],
    queryFn: () => patientsApi.getPatient(id),
    enabled: Boolean(id),
});
  
export const useCreatePatient = () => {
    const queryClient = useQueryClient();
  
    return useMutation({
      mutationFn: patientsApi.createPatient,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['patients'] });
      },
    });
};
  
export const useUpdatePatient = () => {
    const queryClient = useQueryClient();
  
    return useMutation({
      mutationFn: ({ id, patient }) => patientsApi.updatePatient(id, patient),
  
      onSuccess: (updatedPatient, variables) => {
        queryClient.setQueryData(
          ['patient', variables.id],
          updatedPatient
        );
  
        queryClient.invalidateQueries({
          queryKey: ['patients'],
        });
      },
    });
};
  