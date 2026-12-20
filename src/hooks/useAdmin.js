import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api/admin';

// Pending registrations
export const usePendingRegistrations = (params = {}) =>
  useQuery({
    queryKey: ['admin', 'pending-registrations', params],
    queryFn: () => adminApi.getPendingRegistrations(params),
  });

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
    mutationFn: (userId) => adminApi.rejectRegistration(userId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin', 'pending-registrations'],
      });
    },
  });
};

// Staff management
export const useStaff = (params = {}) =>
  useQuery({
    queryKey: ['admin', 'staff', params],
    queryFn: () => adminApi.getStaff(params),
    placeholderData: (previousData) => previousData,
  });

export const useUpdateStaffRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, role }) =>
      adminApi.updateStaffRole(userId, role),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin', 'staff'],
      });
    },
  });
};

export const useDeactivateStaff = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId) => adminApi.deactivateStaff(userId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin', 'staff'],
      });
    },
  });
};

export const useReactivateStaff = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId) => adminApi.reactivateStaff(userId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin', 'staff'],
      });
    },
  });
};
