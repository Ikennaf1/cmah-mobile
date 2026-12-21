import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, Plus, Search, UserRound } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import AppHeader from '../../../src/components/layout/AppHeader';
import { usePatients } from '../../../src/hooks/usePatients';
import { colors, spacing, typography } from '../../../src/theme';

const PAGE_SIZE = 15;

const GENDERS = [
  { label: 'All', value: '' },
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
  { label: 'Unknown', value: 'unknown' },
];

const STATUSES = [
  { label: 'All', value: '' },
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' },
];

function getPatientName(patient) {
  const name = patient?.name?.[0];

  if (!name) return 'Unnamed patient';

  if (name.text) return name.text;

  const given = Array.isArray(name.given)
    ? name.given.join(' ')
    : '';

  return [given, name.family].filter(Boolean).join(' ') || 'Unnamed patient';
}

function getPatientIdentifier(patient) {
  const identifier = patient?.identifier?.[0];

  return identifier?.value || patient?.id || 'No ID';
}

function getPatientPhone(patient) {
  return patient?.telecom?.find(
    (item) => item.system === 'phone'
  )?.value || 'No phone number';
}

function FilterGroup({ title, options, value, onChange }) {
  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterTitle}>{title}</Text>

      <View style={styles.filterOptions}>
        {options.map((option) => {
          const selected = value === option.value;

          return (
            <Pressable
              key={option.value || 'all'}
              onPress={() => onChange(option.value)}
              style={[
                styles.filterChip,
                selected && styles.filterChipSelected,
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selected && styles.filterChipTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function PatientCard({ patient, onPress }) {
  const name = getPatientName(patient);
  const identifier = getPatientIdentifier(patient);
  const phone = getPatientPhone(patient);
  const gender = patient?.gender || 'Unknown';
  const active = patient?.active !== false;

  return (
    <Pressable
      onPress={onPress}
      style={styles.patientCard}
    >
      <View style={styles.patientAvatar}>
        <Text style={styles.patientInitial}>
          {name.charAt(0).toUpperCase()}
        </Text>
      </View>

      <View style={styles.patientInfo}>
        <Text style={styles.patientName} numberOfLines={1}>
          {name}
        </Text>

        <Text style={styles.patientIdentifier}>
          ID: {identifier}
        </Text>

        <Text style={styles.patientMeta}>
          {gender.charAt(0).toUpperCase() + gender.slice(1)}
          {'  ·  '}
          {phone}
        </Text>
      </View>

      <View style={styles.patientRight}>
        <View
          style={[
            styles.statusBadge,
            active ? styles.activeBadge : styles.inactiveBadge,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              active ? styles.activeText : styles.inactiveText,
            ]}
          >
            {active ? 'Active' : 'Inactive'}
          </Text>
        </View>

        <ChevronRight size={18} color={colors.textLight} />
      </View>
    </Pressable>
  );
}

export default function PatientsScreen() {
  const router = useRouter();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('');
  const [active, setActive] = useState('');
  const [offset, setOffset] = useState(0);

  const params = {
    _count: PAGE_SIZE,
    _offset: offset,
    ...(search.trim() ? { name: search.trim() } : {}),
    ...(gender ? { gender } : {}),
    ...(active ? { active } : {}),
  };

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = usePatients(params);

  const patients = data?.entry?.map((entry) => entry.resource) || [];
  const total = data?.total || 0;

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const submitSearch = () => {
    setOffset(0);
    setSearch(searchInput);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setGender('');
    setActive('');
    setOffset(0);
  };

  const goToNextPage = () => {
    if (offset + PAGE_SIZE < total) {
      setOffset((previous) => previous + PAGE_SIZE);
    }
  };

  const goToPreviousPage = () => {
    setOffset((previous) => Math.max(0, previous - PAGE_SIZE));
  };

  const openPatient = (patient) => {
    router.push({
      pathname: '/(app)/patients/[id]',
      params: { id: patient.id },
    });
  };

  return (
    <View style={styles.container}>
      <AppHeader
        title="Patients"
        subtitle="Search and manage patient records"
      />
      <FlatList
        data={patients}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PatientCard
            patient={item}
            onPress={() => openPatient(item)}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.searchContainer}>
              <Search size={20} color={colors.textSecondary} />

              <TextInput
                value={searchInput}
                onChangeText={setSearchInput}
                onSubmitEditing={submitSearch}
                placeholder="Search patient by name"
                placeholderTextColor={colors.textLight}
                returnKeyType="search"
                style={styles.searchInput}
              />

              {searchInput.length > 0 && (
                <Pressable onPress={() => {
                  setSearchInput('');
                  setSearch('');
                  setOffset(0);
                }}>
                  <Text style={styles.clearSearch}>Clear</Text>
                </Pressable>
              )}
            </View>

            <FilterGroup
              title="Gender"
              options={GENDERS}
              value={gender}
              onChange={(value) => {
                setGender(value);
                setOffset(0);
              }}
            />

            <FilterGroup
              title="Record status"
              options={STATUSES}
              value={active}
              onChange={(value) => {
                setActive(value);
                setOffset(0);
              }}
            />

            <View style={styles.resultsHeader}>
              <Text style={styles.resultsTitle}>Patients</Text>
              <Text style={styles.resultsCount}>
                {total} {total === 1 ? 'record' : 'records'}
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            {isLoading ? (
              <ActivityIndicator
                size="large"
                color={colors.primary}
              />
            ) : isError ? (
              <>
                <Text style={styles.emptyTitle}>
                  Unable to load patients
                </Text>
                <Text style={styles.emptyText}>
                  {error?.response?.data?.issue?.[0]?.diagnostics ||
                    error?.message ||
                    'Please check your connection and try again.'}
                </Text>
                <Pressable
                  style={styles.retryButton}
                  onPress={() => refetch()}
                >
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              </>
            ) : (
              <>
                <UserRound size={36} color={colors.textLight} />
                <Text style={styles.emptyTitle}>
                  No patients found
                </Text>
                <Text style={styles.emptyText}>
                  Try another search or clear your filters.
                </Text>
                <Pressable onPress={clearFilters}>
                  <Text style={styles.clearFiltersText}>
                    Clear filters
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        }
        ListFooterComponent={
          total > 0 ? (
            <View style={styles.pagination}>
              <Pressable
                onPress={goToPreviousPage}
                disabled={offset === 0}
                style={[
                  styles.pageButton,
                  offset === 0 && styles.disabledButton,
                ]}
              >
                <ChevronLeft size={18} color={colors.text} />
                <Text style={styles.pageButtonText}>Previous</Text>
              </Pressable>

              <Text style={styles.pageInfo}>
                {currentPage} / {totalPages}
              </Text>

              <Pressable
                onPress={goToNextPage}
                disabled={offset + PAGE_SIZE >= total}
                style={[
                  styles.pageButton,
                  offset + PAGE_SIZE >= total && styles.disabledButton,
                ]}
              >
                <Text style={styles.pageButtonText}>Next</Text>
                <ChevronRight size={18} color={colors.text} />
              </Pressable>
            </View>
          ) : null
        }
      />

      <Pressable
        style={styles.fab}
        onPress={() => router.push('/patients/create')}
        accessibilityRole="button"
        accessibilityLabel="Add new patient"
      >
        <Plus size={28} color={colors.white} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  heading: {
    fontSize: typography.xxl,
    fontWeight: typography.weights.bold,
    color: colors.text,
  },
  subtitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  addButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 10,
  },
  addButtonText: {
    color: colors.white,
    fontSize: typography.md,
    fontWeight: typography.weights.semibold,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    minHeight: 50,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    color: colors.text,
    fontSize: typography.md,
  },
  clearSearch: {
    color: colors.primary,
    fontSize: typography.sm,
    fontWeight: typography.weights.medium,
  },
  filterGroup: {
    marginBottom: spacing.md,
  },
  filterTitle: {
    color: colors.text,
    fontSize: typography.sm,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.sm,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
  },
  filterChipSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  filterChipText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
  },
  filterChipTextSelected: {
    color: colors.primary,
    fontWeight: typography.weights.semibold,
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  resultsTitle: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.weights.semibold,
  },
  resultsCount: {
    color: colors.textSecondary,
    fontSize: typography.sm,
  },
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  patientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  patientInitial: {
    color: colors.primary,
    fontSize: typography.lg,
    fontWeight: typography.weights.bold,
  },
  patientInfo: {
    flex: 1,
    minWidth: 0,
  },
  patientName: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: typography.weights.semibold,
  },
  patientIdentifier: {
    color: colors.textSecondary,
    fontSize: typography.xs,
    marginTop: 3,
  },
  patientMeta: {
    color: colors.textSecondary,
    fontSize: typography.xs,
    marginTop: spacing.xs,
  },
  patientRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginLeft: spacing.sm,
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
    fontWeight: typography.weights.medium,
  },
  activeText: {
    color: colors.success,
  },
  inactiveText: {
    color: colors.danger,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.lg,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.weights.semibold,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  retryButton: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
  },
  retryText: {
    color: colors.white,
    fontWeight: typography.weights.semibold,
  },
  clearFiltersText: {
    color: colors.primary,
    marginTop: spacing.md,
    fontWeight: typography.weights.semibold,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
  },
  pageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
  },
  disabledButton: {
    opacity: 0.35,
  },
  pageButtonText: {
    color: colors.text,
    fontSize: typography.sm,
    fontWeight: typography.weights.medium,
  },
  pageInfo: {
    color: colors.textSecondary,
    fontSize: typography.sm,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.black,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
});
