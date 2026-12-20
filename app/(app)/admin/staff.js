import { Stack, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ADMIN_ROLE, STAFF_ROLES } from '../../../src/constants/roles';
import { useDeactivateStaff, useReactivateStaff, useStaff, useUpdateStaffRole } from '../../../src/hooks/useAdmin';
import { useAuth } from '../../../src/hooks/useAuth';
import { colors, spacing, typography } from '../../../src/theme';

const PAGE_SIZE = 15;

export default function StaffManagementScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const isSuperAdmin = user?.roles?.includes('super-admin') ?? false;

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [selectedStaff, setSelectedStaff] = useState(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [roleModalVisible, setRoleModalVisible] = useState(false);

  const queryParams = useMemo(
    () => ({
      search: search || undefined,
      role: roleFilter || undefined,
      account_status: statusFilter || undefined,
      per_page: PAGE_SIZE,
      page,
    }),
    [search, roleFilter, statusFilter, page]
  );

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useStaff(queryParams);

  const updateRoleMutation = useUpdateStaffRole();
  const deactivateMutation = useDeactivateStaff();
  const reactivateMutation = useReactivateStaff();

  const staff = data?.data ?? [];
  const currentPage = data?.current_page ?? 1;
  const lastPage = data?.last_page ?? 1;
  const total = data?.total ?? 0;

  const availableRoles = useMemo(
    () => isSuperAdmin
      ? [...STAFF_ROLES, ADMIN_ROLE]
      : STAFF_ROLES,
    [isSuperAdmin]
  );

  const isBusy =
    updateRoleMutation.isPending ||
    deactivateMutation.isPending ||
    reactivateMutation.isPending;

  const applySearch = () => {
    setPage(1);
    setSearch(searchInput.trim());
  };

  const applyRoleFilter = (role) => {
    setPage(1);
    setRoleFilter(role);
  };

  const applyStatusFilter = (status) => {
    setPage(1);
    setStatusFilter(status);
  };

  const openRoleModal = (member) => {
    const currentRole = member.roles?.[0]?.name ?? '';

    setSelectedStaff(member);
    setSelectedRole(currentRole);
    setRoleModalVisible(true);
  };

  const saveRole = () => {
    if (!selectedStaff || !selectedRole) {
      return;
    }

    const currentRole = selectedStaff.roles?.[0]?.name ?? '';

    if (selectedRole === currentRole) {
      setRoleModalVisible(false);
      return;
    }

    Alert.alert(
      'Change staff role',
      `Change ${selectedStaff.name}'s role to ${availableRoles.find(
        (role) => role.value === selectedRole
      )?.label ?? selectedRole}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Confirm',
          onPress: () => {
            updateRoleMutation.mutate(
              {
                userId: selectedStaff.id,
                role: selectedRole,
              },
              {
                onSuccess: () => {
                  setRoleModalVisible(false);
                  setSelectedStaff(null);
                  Alert.alert('Success', 'Staff role updated successfully.');
                },
                onError: (mutationError) => {
                  Alert.alert(
                    'Unable to update role',
                    mutationError.response?.data?.message ??
                      'Something went wrong. Please try again.'
                  );
                },
              }
            );
          },
        },
      ]
    );
  };

  const confirmDeactivate = (member) => {
    Alert.alert(
      'Deactivate account',
      `Are you sure you want to deactivate ${member.name}'s account? They will no longer be able to access the application.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: () => {
            deactivateMutation.mutate(member.id, {
              onSuccess: () => {
                Alert.alert(
                  'Account deactivated',
                  `${member.name}'s account has been deactivated.`
                );
              },
              onError: (mutationError) => {
                Alert.alert(
                  'Unable to deactivate account',
                  mutationError.response?.data?.message ??
                    'Something went wrong. Please try again.'
                );
              },
            });
          },
        },
      ]
    );
  };

  const confirmReactivate = (member) => {
    Alert.alert(
      'Reactivate account',
      `Are you sure you want to reactivate ${member.name}'s account?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reactivate',
          onPress: () => {
            reactivateMutation.mutate(member.id, {
              onSuccess: () => {
                Alert.alert(
                  'Account reactivated',
                  `${member.name}'s account has been reactivated.`
                );
              },
              onError: (mutationError) => {
                Alert.alert(
                  'Unable to reactivate account',
                  mutationError.response?.data?.message ??
                    'Something went wrong. Please try again.'
                );
              },
            });
          },
        },
      ]
    );
  };

  const getRoleLabel = (member) => {
    const role = member.roles?.[0]?.name;

    return availableRoles.find((item) => item.value === role)?.label
      ?? role
      ?? 'No role assigned';
  };

  const renderFilter = (label, selected, onPress) => (
    <Pressable
      key={label}
      onPress={onPress}
      style={[
        styles.filterChip,
        selected && styles.filterChipActive,
      ]}
    >
      <Text
        style={[
          styles.filterText,
          selected && styles.filterTextActive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  const renderStaff = ({ item }) => {
    const isActive = item.account_status === 'active';
    const isOwnAccount = item.id === user?.id;

    return (
      <View style={styles.staffCard}>
        <View style={styles.staffHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {item.name?.charAt(0)?.toUpperCase() ?? '?'}
            </Text>
          </View>

          <View style={styles.staffInfo}>
            <Text style={styles.staffName}>{item.name}</Text>
            <Text style={styles.staffEmail}>{item.email}</Text>

            <View style={styles.metadataRow}>
              <Text style={styles.roleText}>{getRoleLabel(item)}</Text>

              <View
                style={[
                  styles.statusBadge,
                  isActive
                    ? styles.activeBadge
                    : styles.inactiveBadge,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    isActive
                      ? styles.activeText
                      : styles.inactiveText,
                  ]}
                >
                  {isActive ? 'Active' : 'Inactive'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {!isOwnAccount && (
          <View style={styles.actions}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => openRoleModal(item)}
              disabled={isBusy}
            >
              <Text style={styles.secondaryButtonText}>
                Change role
              </Text>
            </Pressable>

            {isActive ? (
              <Pressable
                style={styles.dangerButton}
                onPress={() => confirmDeactivate(item)}
                disabled={isBusy}
              >
                <Text style={styles.dangerButtonText}>
                  Deactivate
                </Text>
              </Pressable>
            ) : (
              <Pressable
                style={styles.successButton}
                onPress={() => confirmReactivate(item)}
                disabled={isBusy}
              >
                <Text style={styles.successButtonText}>
                  Reactivate
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Staff Management',
          headerShown: true,
        }}
      />

      <View style={styles.container}>
        <View style={styles.heading}>
          <Text style={styles.title}>Staff accounts</Text>
          <Text style={styles.subtitle}>
            View and manage approved staff accounts.
          </Text>
        </View>

        <View style={styles.searchContainer}>
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search by name or email"
            placeholderTextColor={colors.textLight}
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={applySearch}
          />

          <Pressable
            style={styles.searchButton}
            onPress={applySearch}
          >
            <Text style={styles.searchButtonText}>Search</Text>
          </Pressable>
        </View>

        <Text style={styles.filterHeading}>Filter by role</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
        >
          {renderFilter('All roles', !roleFilter, () => applyRoleFilter(''))}

          {STAFF_ROLES.map((role) =>
            renderFilter(
              role.label,
              roleFilter === role.value,
              () => applyRoleFilter(role.value)
            )
          )}

          {isSuperAdmin &&
            renderFilter(
              ADMIN_ROLE.label,
              roleFilter === ADMIN_ROLE.value,
              () => applyRoleFilter(ADMIN_ROLE.value)
            )}
        </ScrollView>

        <Text style={styles.filterHeading}>Account status</Text>

        <View style={styles.filterList}>
          {renderFilter(
            'All',
            !statusFilter,
            () => applyStatusFilter('')
          )}

          {renderFilter(
            'Active',
            statusFilter === 'active',
            () => applyStatusFilter('active')
          )}

          {renderFilter(
            'Inactive',
            statusFilter === 'inactive',
            () => applyStatusFilter('inactive')
          )}
        </View>

        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {total} {total === 1 ? 'staff member' : 'staff members'}
          </Text>

          {isFetching && !isLoading && (
            <ActivityIndicator
              size="small"
              color={colors.primary}
            />
          )}
        </View>

        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator
              size="large"
              color={colors.primary}
            />
            <Text style={styles.loadingText}>Loading staff...</Text>
          </View>
        ) : isError ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>
              {error?.response?.data?.message ??
                'Unable to load staff accounts.'}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() => refetch()}
            >
              <Text style={styles.retryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={staff}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderStaff}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isFetching && !isLoading}
                onRefresh={refetch}
                tintColor={colors.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>
                  No staff accounts found
                </Text>
                <Text style={styles.emptyDescription}>
                  Try changing your search or filters.
                </Text>
              </View>
            }
            ListFooterComponent={
              lastPage > 1 ? (
                <View style={styles.pagination}>
                  <Pressable
                    style={[
                      styles.pageButton,
                      page <= 1 && styles.disabledButton,
                    ]}
                    disabled={page <= 1}
                    onPress={() => setPage((value) => value - 1)}
                  >
                    <Text style={styles.pageButtonText}>Previous</Text>
                  </Pressable>

                  <Text style={styles.pageText}>
                    Page {currentPage} of {lastPage}
                  </Text>

                  <Pressable
                    style={[
                      styles.pageButton,
                      page >= lastPage && styles.disabledButton,
                    ]}
                    disabled={page >= lastPage}
                    onPress={() => setPage((value) => value + 1)}
                  >
                    <Text style={styles.pageButtonText}>Next</Text>
                  </Pressable>
                </View>
              ) : null
            }
          />
        )}
      </View>

      <Modal
        visible={roleModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setRoleModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Change staff role</Text>

            <Text style={styles.modalSubtitle}>
              Select a new role for {selectedStaff?.name}.
            </Text>

            <ScrollView style={styles.roleOptions}>
              {availableRoles.map((role) => {
                const selected = selectedRole === role.value;

                return (
                  <Pressable
                    key={role.value}
                    style={[
                      styles.roleOption,
                      selected && styles.roleOptionSelected,
                    ]}
                    onPress={() => setSelectedRole(role.value)}
                  >
                    <Text
                      style={[
                        styles.roleOptionText,
                        selected && styles.roleOptionTextSelected,
                      ]}
                    >
                      {role.label}
                    </Text>

                    {selected && (
                      <Text style={styles.selectedIndicator}>✓</Text>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setRoleModalVisible(false)}
                disabled={isBusy}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={styles.confirmButton}
                onPress={saveRole}
                disabled={isBusy || !selectedRole}
              >
                {updateRoleMutation.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.confirmButtonText}>
                    Save changes
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },

  heading: {
    marginBottom: spacing.lg,
  },

  title: {
    fontSize: typography.xxl,
    fontWeight: '700',
    color: colors.text,
  },

  subtitle: {
    fontSize: typography.md,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  searchContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },

  searchInput: {
    flex: 1,
    height: 46,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    fontSize: typography.md,
    color: colors.text,
  },

  searchButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    borderRadius: 10,
  },

  searchButtonText: {
    color: colors.white,
    fontSize: typography.md,
    fontWeight: '600',
  },

  filterHeading: {
    fontSize: typography.sm,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },

  filterList: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
    alignItems: 'center',
  },

  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
  },

  filterChipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },

  filterText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
  },

  filterTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },

  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },

  resultsCount: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: '600',
  },

  listContent: {
    paddingBottom: spacing.xxxl,
  },

  staffCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },

  staffHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },

  avatarText: {
    color: colors.primary,
    fontSize: typography.xl,
    fontWeight: '700',
  },

  staffInfo: {
    flex: 1,
  },

  staffName: {
    fontSize: typography.lg,
    fontWeight: '600',
    color: colors.text,
  },

  staffEmail: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },

  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },

  roleText: {
    fontSize: typography.sm,
    color: colors.textSecondary,
  },

  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 12,
  },

  activeBadge: {
    backgroundColor: colors.successLight,
  },

  inactiveBadge: {
    backgroundColor: colors.dangerLight,
  },

  statusText: {
    fontSize: typography.xs,
    fontWeight: '600',
  },

  activeText: {
    color: colors.success,
  },

  inactiveText: {
    color: colors.danger,
  },

  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  secondaryButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
  },

  secondaryButtonText: {
    color: colors.primary,
    fontSize: typography.sm,
    fontWeight: '600',
  },

  dangerButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.dangerLight,
  },

  dangerButtonText: {
    color: colors.danger,
    fontSize: typography.sm,
    fontWeight: '600',
  },

  successButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.successLight,
  },

  successButtonText: {
    color: colors.success,
    fontSize: typography.sm,
    fontWeight: '600',
  },

  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },

  loadingText: {
    color: colors.textSecondary,
    marginTop: spacing.md,
    fontSize: typography.md,
  },

  errorText: {
    color: colors.danger,
    textAlign: 'center',
    fontSize: typography.md,
  },

  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginTop: spacing.md,
  },

  retryButtonText: {
    color: colors.white,
    fontWeight: '600',
  },

  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
  },

  emptyTitle: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: '600',
  },

  emptyDescription: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    marginTop: spacing.xs,
    textAlign: 'center',
  },

  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },

  pageButton: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },

  disabledButton: {
    opacity: 0.4,
  },

  pageButtonText: {
    color: colors.primary,
    fontSize: typography.sm,
    fontWeight: '600',
  },

  pageText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },

  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    maxHeight: '80%',
  },

  modalTitle: {
    fontSize: typography.xl,
    fontWeight: '700',
    color: colors.text,
  },

  modalSubtitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },

  roleOptions: {
    maxHeight: 350,
  },

  roleOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    borderRadius: 8,
  },

  roleOptionSelected: {
    backgroundColor: colors.primaryLight,
  },

  roleOptionText: {
    color: colors.text,
    fontSize: typography.md,
  },

  roleOptionTextSelected: {
    color: colors.primary,
    fontWeight: '600',
  },

  selectedIndicator: {
    color: colors.primary,
    fontSize: typography.lg,
    fontWeight: '700',
  },

  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },

  cancelButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.background,
  },

  cancelButtonText: {
    color: colors.textSecondary,
    fontWeight: '600',
  },

  confirmButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.primary,
    minWidth: 120,
    alignItems: 'center',
  },

  confirmButtonText: {
    color: colors.white,
    fontWeight: '600',
  },
});
