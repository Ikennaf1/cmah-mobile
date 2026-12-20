import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronRight, Clock, UserCheck, UserX, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { ADMIN_ROLE, STAFF_ROLES } from '../../../src/constants/roles';
import { useApproveRegistration, usePendingRegistrations, useRejectRegistration } from '../../../src/hooks/useAdmin';
import { useAuth } from '../../../src/hooks/useAuth';
import { colors, spacing, typography } from '../../../src/theme';

const PAGE_SIZE = 15;

export default function PendingRegistrationsScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const isSuperAdmin = user?.roles?.includes('super-admin');

  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('');

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = usePendingRegistrations({
    page,
    per_page: PAGE_SIZE,
  });

  const approveMutation = useApproveRegistration();
  const rejectMutation = useRejectRegistration();

  // Laravel paginator response:
  // data.data contains the actual registration records.
  const registrations = data?.data ?? [];

  const currentPage = data?.current_page ?? page;
  const lastPage = data?.last_page ?? 1;
  const total = data?.total ?? registrations.length;

  const availableRoles = isSuperAdmin
    ? [...STAFF_ROLES, ADMIN_ROLE]
    : STAFF_ROLES;

  const openApprovalModal = (registration) => {
    setSelectedUser(registration);
    setSelectedRole('');
  };

  const closeApprovalModal = () => {
    if (approveMutation.isPending) return;

    setSelectedUser(null);
    setSelectedRole('');
  };

  const handleApprove = async () => {
    if (!selectedUser || !selectedRole) {
      Alert.alert(
        'Select a role',
        'Please select a staff role before approving this registration.'
      );
      return;
    }

    try {
      await approveMutation.mutateAsync({
        userId: selectedUser.id,
        role: selectedRole,
      });

      setSelectedUser(null);
      setSelectedRole('');

      Alert.alert(
        'Registration approved',
        'The staff account has been approved and the selected role assigned.'
      );
    } catch (err) {
      Alert.alert(
        'Approval failed',
        err.response?.data?.message ||
          'Unable to approve this registration. Please try again.'
      );
    }
  };

  const handleReject = (registration) => {
    Alert.alert(
      'Reject registration',
      `Are you sure you want to reject ${registration.name}'s registration?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              await rejectMutation.mutateAsync(registration.id);

              Alert.alert(
                'Registration rejected',
                'The registration has been rejected successfully.'
              );
            } catch (err) {
              Alert.alert(
                'Rejection failed',
                err.response?.data?.message ||
                  'Unable to reject this registration. Please try again.'
              );
            }
          },
        },
      ]
    );
  };

  const renderRegistration = ({ item }) => (
    <View style={styles.registrationCard}>
      <View style={styles.registrationHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.name?.charAt(0)?.toUpperCase() || '?'}
          </Text>
        </View>

        <View style={styles.userDetails}>
          <Text style={styles.userName}>{item.name}</Text>
          <Text style={styles.userEmail}>{item.email}</Text>
        </View>

        <View style={styles.pendingBadge}>
          <Clock size={13} color={colors.warning} />
          <Text style={styles.pendingText}>Pending</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.dateRow}>
        <Text style={styles.detailLabel}>Registered</Text>
        <Text style={styles.detailValue}>
          {item.created_at
            ? new Date(item.created_at).toLocaleDateString()
            : 'Not available'}
        </Text>
      </View>

      <View style={styles.actionRow}>
        <Pressable
          style={styles.approveButton}
          onPress={() => openApprovalModal(item)}
          disabled={approveMutation.isPending || rejectMutation.isPending}
        >
          <UserCheck size={17} color={colors.white} />
          <Text style={styles.approveButtonText}>Approve</Text>
        </Pressable>

        <Pressable
          style={styles.rejectButton}
          onPress={() => handleReject(item)}
          disabled={approveMutation.isPending || rejectMutation.isPending}
        >
          <UserX size={17} color={colors.danger} />
          <Text style={styles.rejectButtonText}>Reject</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <UserCheck size={32} color={colors.success} />
      </View>

      <Text style={styles.emptyTitle}>
        No pending registrations
      </Text>

      <Text style={styles.emptyDescription}>
        There are currently no staff registrations awaiting approval.
      </Text>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>
          Loading registrations...
        </Text>
      </View>
    );
  }

  if (isError && !data) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>
          Unable to load registrations
        </Text>

        <Text style={styles.errorDescription}>
          {error?.response?.data?.message ||
            'Please check your connection and try again.'}
        </Text>

        <Pressable style={styles.retryButton} onPress={() => refetch()}>
          <Text style={styles.retryButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={22} color={colors.text} />
        </Pressable>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            Pending registrations
          </Text>
          <Text style={styles.headerSubtitle}>
            Review and approve staff accounts
          </Text>
        </View>
      </View>

      {/* Summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <Clock size={23} color={colors.warning} />
        </View>

        <View style={styles.summaryContent}>
          <Text style={styles.summaryNumber}>{total}</Text>
          <Text style={styles.summaryLabel}>
            Pending registrations
          </Text>
        </View>
      </View>

      {/* Registration list */}
      <FlatList
        data={registrations}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderRegistration}
        contentContainerStyle={
          registrations.length === 0
            ? styles.emptyList
            : styles.listContent
        }
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
        ListFooterComponent={
          registrations.length > 0 ? (
            <View style={styles.pagination}>
              <Pressable
                style={[
                  styles.pageButton,
                  currentPage <= 1 && styles.disabledPageButton,
                ]}
                disabled={currentPage <= 1}
                onPress={() => setPage((prev) => prev - 1)}
              >
                <Text style={styles.pageButtonText}>Previous</Text>
              </Pressable>

              <Text style={styles.pageInfo}>
                Page {currentPage} of {lastPage}
              </Text>

              <Pressable
                style={[
                  styles.pageButton,
                  currentPage >= lastPage && styles.disabledPageButton,
                ]}
                disabled={currentPage >= lastPage}
                onPress={() => setPage((prev) => prev + 1)}
              >
                <Text style={styles.pageButtonText}>Next</Text>
              </Pressable>
            </View>
          ) : null
        }
      />

      {/* Role selection modal */}
      <Modal
        visible={!!selectedUser}
        transparent
        animationType="slide"
        onRequestClose={closeApprovalModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeading}>
                <Text style={styles.modalTitle}>
                  Assign staff role
                </Text>

                <Text style={styles.modalSubtitle}>
                  Select a role for {selectedUser?.name}.
                </Text>
              </View>

              <Pressable
                onPress={closeApprovalModal}
                style={styles.closeButton}
                disabled={approveMutation.isPending}
              >
                <X size={21} color={colors.textSecondary} />
              </Pressable>
            </View>

            <Text style={styles.roleLabel}>
              Available roles
            </Text>

            <FlatList
              data={availableRoles}
              keyExtractor={(item) => item.value}
              style={styles.roleList}
              renderItem={({ item }) => {
                const selected = selectedRole === item.value;

                return (
                  <Pressable
                    style={[
                      styles.roleOption,
                      selected && styles.selectedRoleOption,
                    ]}
                    onPress={() => setSelectedRole(item.value)}
                  >
                    <View style={styles.roleOptionContent}>
                      <Text
                        style={[
                          styles.roleOptionText,
                          selected && styles.selectedRoleText,
                        ]}
                      >
                        {item.label}
                      </Text>

                      <Text style={styles.roleValue}>
                        {item.value}
                      </Text>
                    </View>

                    {selected && (
                      <UserCheck
                        size={19}
                        color={colors.primary}
                      />
                    )}

                    {!selected && (
                      <ChevronRight
                        size={18}
                        color={colors.textLight}
                      />
                    )}
                  </Pressable>
                );
              }}
            />

            <Pressable
              style={[
                styles.confirmButton,
                (!selectedRole || approveMutation.isPending) &&
                  styles.disabledButton,
              ]}
              onPress={handleApprove}
              disabled={!selectedRole || approveMutation.isPending}
            >
              {approveMutation.isPending ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.confirmButtonText}>
                  Approve and assign role
                </Text>
              )}
            </Pressable>

            <Pressable
              style={styles.cancelButton}
              onPress={closeApprovalModal}
              disabled={approveMutation.isPending}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl,
  },

  loadingText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    marginTop: spacing.md,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: spacing.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    color: colors.text,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
  },

  headerSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: spacing.xs,
  },

  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    padding: spacing.lg,
    borderRadius: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },

  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: spacing.sm,
    backgroundColor: colors.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },

  summaryContent: {
    flex: 1,
  },

  summaryNumber: {
    color: colors.text,
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
  },

  summaryLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },

  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },

  registrationCard: {
    backgroundColor: colors.surface,
    borderRadius: spacing.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },

  registrationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },

  avatarText: {
    color: colors.primary,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
  },

  userDetails: {
    flex: 1,
  },

  userName: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
  },

  userEmail: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: spacing.xs,
  },

  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warningLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: spacing.sm,
    gap: spacing.xs,
  },

  pendingText: {
    color: colors.warning,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },

  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },

  detailLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },

  detailValue: {
    color: colors.text,
    fontSize: typography.sizes.sm,
  },

  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },

  approveButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.success,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: spacing.sm,
    gap: spacing.sm,
  },

  approveButtonText: {
    color: colors.white,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },

  rejectButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.dangerLight,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: spacing.sm,
    gap: spacing.sm,
  },

  rejectButtonText: {
    color: colors.danger,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },

  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
  },

  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },

  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },

  emptyTitle: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    textAlign: 'center',
  },

  emptyDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: spacing.sm,
  },

  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },

  pageButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: spacing.sm,
  },

  disabledPageButton: {
    opacity: 0.4,
  },

  pageButtonText: {
    color: colors.primary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },

  pageInfo: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },

  errorTitle: {
    color: colors.danger,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    textAlign: 'center',
  },

  errorDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
    marginVertical: spacing.md,
  },

  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: spacing.sm,
  },

  retryButtonText: {
    color: colors.white,
    fontWeight: typography.weights.semibold,
  },

  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },

  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: spacing.lg,
    borderTopRightRadius: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    maxHeight: '85%',
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },

  modalHeading: {
    flex: 1,
  },

  modalTitle: {
    color: colors.text,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
  },

  modalSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: spacing.xs,
  },

  closeButton: {
    padding: spacing.xs,
  },

  roleLabel: {
    color: colors.text,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.sm,
  },

  roleList: {
    flexGrow: 0,
    marginBottom: spacing.lg,
  },

  roleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.sm,
    marginBottom: spacing.sm,
  },

  selectedRoleOption: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },

  roleOptionContent: {
    flex: 1,
  },

  roleOptionText: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.medium,
  },

  selectedRoleText: {
    color: colors.primary,
    fontWeight: typography.weights.bold,
  },

  roleValue: {
    color: colors.textLight,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
  },

  confirmButton: {
    minHeight: 50,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: spacing.sm,
  },

  confirmButtonText: {
    color: colors.white,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
  },

  disabledButton: {
    opacity: 0.5,
  },

  cancelButton: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
  },

  cancelButtonText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.medium,
  },
});
