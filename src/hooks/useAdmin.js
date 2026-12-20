import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api/admin';

export const usePendingRegistrations = (params = {}) => {
  return useQuery({
    queryKey: ['admin', 'pending-registrations', params],
    queryFn: () => adminApi.getPendingRegistrations(params),
  });
};

export const useApproveRegistration = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, role }) =>
      adminApi.approveRegistration(userId, role),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin', 'pending-registrations'],
      });
    },
  });
};

export const useRejectRegistration = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId) =>
      adminApi.rejectRegistration(userId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin', 'pending-registrations'],
      });
    },
  });
};
