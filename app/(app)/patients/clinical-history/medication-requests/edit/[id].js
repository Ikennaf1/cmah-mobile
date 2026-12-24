import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import MedicationRequestForm from '../../../../../../src/components/patients/MedicationRequestForm';
import { useMedicationRequest, useUpdateMedicationRequest } from '../../../../../../src/hooks/useMedicationRequests';
import { usePatient } from '../../../../../../src/hooks/usePatients';
import { colors, spacing, typography } from '../../../../../../src/theme';

const getMedicationRequestResource = data =>
  data?.resource ??
  data?.data?.resource ??
  data?.data ??
  data;

const getPatientResource = data => {
  if (!data) return null;

  return data.resource || data.data?.resource || data;
};

const getPatientId = medicationRequest => {
  const reference = medicationRequest?.subject?.reference;

  if (!reference) return null;

  return reference.replace(/^Patient\//, '').split('/')[0];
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

export default function EditMedicationRequestScreen() {
  const params = useLocalSearchParams();

  const medicationRequestId = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  const suppliedPatientId = Array.isArray(params.patientId)
    ? params.patientId[0]
    : params.patientId;

  const {
    data: medicationRequestData,
    isLoading: medicationRequestLoading,
    isError: medicationRequestError,
    refetch: refetchMedicationRequest,
  } = useMedicationRequest(medicationRequestId);

  const medicationRequest =
    getMedicationRequestResource(medicationRequestData);

  const patientId =
    suppliedPatientId || getPatientId(medicationRequest);

  const patientQuery = usePatient(patientId);

  const updateMedicationRequest =
    useUpdateMedicationRequest(patientId);

  const patient = useMemo(
    () => getPatientResource(patientQuery.data),
    [patientQuery.data]
  );

  const patientName = useMemo(
    () => getPatientName(patient),
    [patient]
  );

  const isLoading =
    medicationRequestLoading || patientQuery.isLoading;

  const isSaving = updateMedicationRequest.isPending;

  const handleSave = async updatedResource => {
    if (!medicationRequest?.meta?.versionId) {
      Alert.alert(
        'Version unavailable',
        'The medication request version could not be identified. Reload the record before updating it.'
      );
      return;
    }

    try {
      await updateMedicationRequest.mutateAsync({
        id: medicationRequestId,
        medicationRequest: updatedResource,
        versionId: medicationRequest.meta.versionId,
      });

      Alert.alert(
        'Medication request updated',
        'The medication request has been updated in the patient’s clinical history.',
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
        'Unable to update this medication request. Please try again.';

      Alert.alert('Unable to update medication request', message);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>
          Loading medication request...
        </Text>
      </View>
    );
  }

  if (
    medicationRequestError ||
    patientQuery.isError ||
    !medicationRequest ||
    !patient
  ) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorTitle}>
          Unable to load medication request
        </Text>

        <Text style={styles.errorText}>
          The medication request or patient details could not be retrieved.
        </Text>

        <Pressable
          style={styles.backButton}
          onPress={() => refetchMedicationRequest()}
        >
          <Text style={styles.backButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <MedicationRequestForm
      patient={patient}
      patientName={patientName}
      initialResource={medicationRequest}
      title="Edit Medication Request"
      subtitle="Update a patient's medication request"
      submitLabel="Update medication request"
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
    textAlign: 'center',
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
