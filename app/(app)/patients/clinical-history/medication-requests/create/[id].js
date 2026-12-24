import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import MedicationRequestForm from '../../../../../../src/components/patients/MedicationRequestForm';
import { useCreateMedicationRequest } from '../../../../../../src/hooks/useMedicationRequests';
import { usePatient } from '../../../../../../src/hooks/usePatients';
import { colors, spacing, typography } from '../../../../../../src/theme';

const getPatientResource = data => {
  if (!data) return null;

  return data.resource || data.data?.resource || data;
};

const getPatientName = patient => {
  const name = patient?.name?.[0];

  if (!name) return 'Patient';

  return (
    name.text ||
    [name.given?.join(' '), name.family].filter(Boolean).join(' ') ||
    'Patient'
  );
};

export default function CreateMedicationRequestScreen() {
  const { id: patientId } = useLocalSearchParams();

  const patientQuery = usePatient(patientId);
  const createMedicationRequest =
    useCreateMedicationRequest(patientId);

  const patient = useMemo(
    () => getPatientResource(patientQuery.data),
    [patientQuery.data]
  );

  const patientName = useMemo(
    () => getPatientName(patient),
    [patient]
  );

  const isSaving = createMedicationRequest.isPending;

  const handleSave = async medicationRequest => {
    try {
      await createMedicationRequest.mutateAsync(
        medicationRequest
      );

      Alert.alert(
        'Medication request added',
        'The medication request has been added to the patient’s clinical history.',
        [
          {
            text: 'Done',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      const message =
        error?.response?.data?.issue?.[0]?.diagnostics ||
        error?.response?.data?.message ||
        'Unable to save this medication request. Please try again.';

      Alert.alert('Unable to add medication request', message);
    }
  };

  if (patientQuery.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading patient...</Text>
      </View>
    );
  }

  if (patientQuery.isError || !patient) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorTitle}>Unable to load patient</Text>
        <Text style={styles.errorText}>
          The patient details could not be retrieved.
        </Text>

        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <MedicationRequestForm
      patient={patient}
      patientName={patientName}
      title="Add Medication Request"
      subtitle="Prescribe medication for a patient"
      submitLabel="Save medication request"
      isSaving={isSaving}
      onSubmit={handleSave}
      onBack={() => router.back()}
    />
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
  },
  errorTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '700',
    color: colors.text,
  },
  errorText: {
    marginTop: spacing.sm,
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  backButton: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 10,
  },
  backButtonText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: typography.sizes.md,
  },
});
