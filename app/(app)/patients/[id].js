import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, ChevronRight, ClipboardList, Mail, MapPin, Pencil, Phone, UserRound } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppHeader from '../../../src/components/layout/AppHeader';
import { usePatient } from '../../../src/hooks/usePatients';
import { colors, spacing, typography } from '../../../src/theme';


function getPatientName(patient) {
  const name = patient?.name?.find(item => item.use === 'official')
    || patient?.name?.[0];

  if (!name) return 'Unnamed patient';

  return [
    ...(name.given || []),
    name.family,
  ].filter(Boolean).join(' ') || 'Unnamed patient';
}

function getTelecom(patient, system) {
  return patient?.telecom?.find(item => item.system === system)?.value || null;
}

function getAddress(patient) {
  const address = patient?.address?.[0];

  if (!address) return null;

  return [
    ...(address.line || []),
    address.city,
    address.state,
    address.postalCode,
    address.country,
  ].filter(Boolean).join(', ');
}

function formatDate(value) {
  if (!value) return 'Not provided';

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function calculateAge(birthDate) {
  if (!birthDate) return null;

  const birth = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();

  const hasHadBirthdayThisYear =
    today.getMonth() > birth.getMonth()
    || (
      today.getMonth() === birth.getMonth()
      && today.getDate() >= birth.getDate()
    );

  if (!hasHadBirthdayThisYear) age -= 1;

  return age >= 0 ? age : null;
}

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null;

  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Icon size={18} color={colors.primary} />
      </View>

      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

function SectionCard({ title, children }) {
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function PatientDetailsScreen() {
  const { id } = useLocalSearchParams();
  const patientId = Array.isArray(id) ? id[0] : id;

  const {
    data: patient,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = usePatient(patientId);

  const fullName = getPatientName(patient);
  const phone = getTelecom(patient, 'phone');
  const email = getTelecom(patient, 'email');
  const address = getAddress(patient);
  const age = calculateAge(patient?.birthDate);

  const gender = patient?.gender
    ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)
    : null;

  const identifier = patient?.identifier?.[0]?.value || null;

  return (
    <View style={styles.container}>
      <AppHeader
        title="Patient Details"
        subtitle={fullName}
        onBack={() => router.back()}
        rightAction={
            <Pressable
            onPress={() =>
                router.push({
                pathname: '/(app)/patients/edit/[id]',
                params: { id: patientId },
                })
            }
            style={styles.editButton}
            accessibilityRole="button"
            accessibilityLabel="Edit patient"
            >
            <Pencil size={19} color={colors.white} />
            </Pressable>
        }
      />

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading patient details...</Text>
        </View>
      ) : isError || !patient ? (
        <View style={styles.centered}>
          <Text style={styles.errorTitle}>Unable to load patient</Text>
          <Text style={styles.errorDescription}>
            We couldn't retrieve this patient's record. Please try again.
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={() => refetch()}
            disabled={isFetching}
          >
            {isFetching ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.retryButtonText}>Try again</Text>
            )}
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <UserRound size={32} color={colors.primary} />
            </View>

            <Text style={styles.patientName}>{fullName}</Text>

            {identifier ? (
              <Text style={styles.identifier}>ID: {identifier}</Text>
            ) : (
              <Text style={styles.identifier}>Patient record</Text>
            )}

            <View
              style={[
                styles.statusBadge,
                patient.active === false
                  ? styles.inactiveBadge
                  : styles.activeBadge,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  patient.active === false
                    ? styles.inactiveDot
                    : styles.activeDot,
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  patient.active === false
                    ? styles.inactiveText
                    : styles.activeText,
                ]}
              >
                {patient.active === false ? 'Inactive' : 'Active'}
              </Text>
            </View>
          </View>
          
          {/* Clinical History */}
          <Pressable
            style={styles.clinicalHistoryButton}
            onPress={() =>
                router.push(`/(app)/patients/clinical-history/${id}`)
            }
            >
            <View style={styles.clinicalHistoryIcon}>
                <ClipboardList size={21} color={colors.primary} />
            </View>

            <View style={styles.clinicalHistoryText}>
                <Text style={styles.clinicalHistoryTitle}>
                Clinical History
                </Text>
                <Text style={styles.clinicalHistorySubtitle}>
                View encounters and medical records
                </Text>
            </View>

            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>

          <SectionCard title="Personal information">
            <InfoRow
              icon={UserRound}
              label="Gender"
              value={gender}
            />
            <InfoRow
              icon={CalendarDays}
              label="Date of birth"
              value={
                patient.birthDate
                  ? `${formatDate(patient.birthDate)}${age !== null ? ` (${age} years)` : ''}`
                  : null
              }
            />
            {patient.deceasedBoolean === true && (
              <InfoRow
                icon={CalendarDays}
                label="Patient status"
                value="Deceased"
              />
            )}
            {patient.deceasedDateTime && (
              <InfoRow
                icon={CalendarDays}
                label="Date of death"
                value={formatDate(patient.deceasedDateTime.slice(0, 10))}
              />
            )}
          </SectionCard>

          <SectionCard title="Contact information">
            <InfoRow
              icon={Phone}
              label="Phone number"
              value={phone}
            />
            <InfoRow
              icon={Mail}
              label="Email address"
              value={email}
            />

            {!phone && !email && (
              <Text style={styles.emptyText}>
                No contact information available.
              </Text>
            )}
          </SectionCard>

          <SectionCard title="Address">
            <InfoRow
              icon={MapPin}
              label="Residential address"
              value={address}
            />

            {!address && (
              <Text style={styles.emptyText}>
                No address information available.
              </Text>
            )}
          </SectionCard>

          <View style={styles.recordNote}>
            <Text style={styles.recordNoteText}>
              Patient information is retrieved from the hospital's patient
              record.
            </Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: typography.md,
    marginTop: spacing.md,
  },
  errorTitle: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.weights.bold,
  },
  errorDescription: {
    color: colors.textSecondary,
    fontSize: typography.md,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 10,
    marginTop: spacing.lg,
  },
  retryButtonText: {
    color: colors.white,
    fontSize: typography.md,
    fontWeight: typography.weights.semibold,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  patientName: {
    color: colors.text,
    fontSize: typography.xxl,
    fontWeight: typography.weights.bold,
    textAlign: 'center',
  },
  identifier: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    marginTop: spacing.xs,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
    marginTop: spacing.md,
  },
  activeBadge: {
    backgroundColor: colors.successLight,
  },
  inactiveBadge: {
    backgroundColor: colors.dangerLight,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  activeDot: {
    backgroundColor: colors.success,
  },
  inactiveDot: {
    backgroundColor: colors.danger,
  },
  statusText: {
    fontSize: typography.sm,
    fontWeight: typography.weights.semibold,
  },
  activeText: {
    color: colors.success,
  },
  inactiveText: {
    color: colors.danger,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  infoContent: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 36,
  },
  infoLabel: {
    color: colors.textSecondary,
    fontSize: typography.xs,
    marginBottom: 3,
  },
  infoValue: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: typography.weights.medium,
  },
  emptyText: {
    color: colors.textLight,
    fontSize: typography.sm,
  },
  recordNote: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
  },
  recordNoteText: {
    color: colors.textLight,
    fontSize: typography.xs,
    textAlign: 'center',
  },
  editButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clinicalHistoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    marginVertical: spacing.md,
  },
  clinicalHistoryIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  clinicalHistoryText: {
    flex: 1,
  },
  clinicalHistoryTitle: {
    fontSize: typography.md,
    fontWeight: '600',
    color: colors.text,
  },
  clinicalHistorySubtitle: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
