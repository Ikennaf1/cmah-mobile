
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AppHeader from '../../../../../../src/components/layout/AppHeader';
import { useCondition, useUpdateCondition } from '../../../../../../src/hooks/useConditions';
import { usePatient } from '../../../../../../src/hooks/usePatients';
import { colors, spacing, typography } from '../../../../../../src/theme';

const CLINICAL_STATUSES = [
  { label: 'Active', value: 'active' },
  { label: 'Recurrence', value: 'recurrence' },
  { label: 'Relapse', value: 'relapse' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Remission', value: 'remission' },
  { label: 'Resolved', value: 'resolved' },
];

const VERIFICATION_STATUSES = [
  { label: 'Unconfirmed', value: 'unconfirmed' },
  { label: 'Provisional', value: 'provisional' },
  { label: 'Differential', value: 'differential' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Refuted', value: 'refuted' },
  { label: 'Entered in error', value: 'entered-in-error' },
];

const CATEGORIES = [
  { label: 'Problem list item', value: 'problem-list-item' },
  { label: 'Encounter diagnosis', value: 'encounter-diagnosis' },
];

const SEVERITIES = [
  { label: 'Mild', value: '255604002', display: 'Mild' },
  { label: 'Moderate', value: '6736007', display: 'Moderate' },
  { label: 'Severe', value: '24484000', display: 'Severe' },
];

const getPatientResource = (data) => {
  if (!data) return null;
  return data.resource || data.data?.resource || data;
};

const getPatientName = (patient) => {
  const name = patient?.name?.[0];

  if (!name) return 'Patient';

  return (
    name.text ||
    [name.given?.join(' '), name.family].filter(Boolean).join(' ') ||
    'Patient'
  );
};

const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const ChoiceGroup = ({ label, options, value, onChange }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>

    <View style={styles.choiceContainer}>
      {options.map((option) => {
        const selected = value === option.value;

        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[
              styles.choice,
              selected && styles.choiceSelected,
            ]}
          >
            <Text
              style={[
                styles.choiceText,
                selected && styles.choiceTextSelected,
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

const getConditionResource = data =>
  data?.resource ??
  data?.data?.resource ??
  data?.data ??
  data;

const getCodingCode = concept =>
  concept?.coding?.[0]?.code ?? '';

const getConditionPatientId = condition => {
  const reference = condition?.subject?.reference;

  if (!reference) return null;

  return reference.replace(/^Patient\//, '').split('/')[0];
};

const getConditionOnsetDate = condition => {
  const value =
    condition?.onsetDateTime ??
    condition?.onsetPeriod?.start ??
    '';

  if (!value) return '';

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value.slice(0, 10);
  }

  return formatDate(parsed);
};

// --------------------------------------------------
// Main screen
// --------------------------------------------------

export default function EditConditionScreen() {
    const params = useLocalSearchParams();
  
    const conditionId = Array.isArray(params.id)
      ? params.id[0]
      : params.id;
  
    const suppliedPatientId = Array.isArray(params.patientId)
      ? params.patientId[0]
      : params.patientId;
  
    const {
      data: conditionData,
      isLoading: conditionLoading,
      isError: conditionError,
      refetch: refetchCondition,
    } = useCondition(conditionId);
  
    const condition = getConditionResource(conditionData);
  
    const patientId =
      suppliedPatientId ||
      getConditionPatientId(condition);
  
    const patientQuery = usePatient(patientId);
  
    const updateCondition = useUpdateCondition(patientId);
  
    const [conditionName, setConditionName] = useState('');
    const [clinicalStatus, setClinicalStatus] = useState('active');
    const [verificationStatus, setVerificationStatus] = useState('unconfirmed');
    const [category, setCategory] = useState('problem-list-item');
    const [severity, setSeverity] = useState('');
    const [onsetDate, setOnsetDate] = useState('');
    const [showOnsetDatePicker, setShowOnsetDatePicker] = useState(false);
    const [notes, setNotes] = useState('');
    const [formReady, setFormReady] = useState(false);
  
    const patient = useMemo(
      () => getPatientResource(patientQuery.data),
      [patientQuery.data]
    );
  
    const patientName = useMemo(
      () => getPatientName(patient),
      [patient]
    );
  
    const isLoading = conditionLoading || patientQuery.isLoading;
    const isSaving = updateCondition.isPending;
  
    useEffect(() => {
      if (!condition) return;
  
      setConditionName(
        condition.code?.text ??
        condition.code?.coding?.[0]?.display ??
        ''
      );
  
      setClinicalStatus(
        getCodingCode(condition.clinicalStatus) || 'active'
      );
  
      setVerificationStatus(
        getCodingCode(condition.verificationStatus) || 'unconfirmed'
      );
  
      setCategory(
        getCodingCode(condition.category?.[0]) || 'problem-list-item'
      );
  
      setSeverity(
        getCodingCode(condition.severity) || ''
      );
  
      setOnsetDate(getConditionOnsetDate(condition));
  
      setNotes(
        condition.note
          ?.map(item => item?.text)
          .filter(Boolean)
          .join('\n') ?? ''
      );
  
      setFormReady(true);
    }, [condition?.id]);
  
    const handleOnsetDateChange = (event, selectedDate) => {
      setShowOnsetDatePicker(false);
  
      if (event.type === 'set' && selectedDate) {
        setOnsetDate(formatDate(selectedDate));
      }
    };
  
    const validateForm = () => {
      if (!conditionName.trim()) {
        Alert.alert('Condition required', 'Enter the name of the condition.');
        return false;
      }
  
      if (!patientId) {
        Alert.alert('Patient unavailable', 'Unable to identify this patient.');
        return false;
      }
  
      if (
        verificationStatus === 'entered-in-error' &&
        clinicalStatus
      ) {
        Alert.alert(
          'Invalid status combination',
          'A condition entered in error cannot have a clinical status. Change the verification status or clear the clinical status.'
        );
        return false;
      }
  
      return true;
    };
  
    const handleSave = async () => {
      if (!validateForm() || !condition) return;
  
      const updatedResource = {
        ...condition,
  
        resourceType: 'Condition',
  
        clinicalStatus: {
          coding: [
            {
              system:
                'http://terminology.hl7.org/CodeSystem/condition-clinical',
              code: clinicalStatus,
              display: CLINICAL_STATUSES.find(
                item => item.value === clinicalStatus
              )?.label,
            },
          ],
        },
  
        verificationStatus: {
          coding: [
            {
              system:
                'http://terminology.hl7.org/CodeSystem/condition-ver-status',
              code: verificationStatus,
              display: VERIFICATION_STATUSES.find(
                item => item.value === verificationStatus
              )?.label,
            },
          ],
        },
  
        category: [
          {
            coding: [
              {
                system:
                  'http://terminology.hl7.org/CodeSystem/condition-category',
                code: category,
                display: CATEGORIES.find(
                  item => item.value === category
                )?.label,
              },
            ],
          },
        ],
  
        code: {
          ...(condition.code ?? {}),
          text: conditionName.trim(),
        },
  
        subject: {
          ...(condition.subject ?? {}),
          reference: `Patient/${patientId}`,
          display: patientName,
        },
  
        note: notes.trim()
          ? [{ text: notes.trim() }]
          : [],
      };
  
      if (severity) {
        const selectedSeverity = SEVERITIES.find(
          item => item.value === severity
        );
  
        updatedResource.severity = {
          coding: [
            {
              system: 'http://snomed.info/sct',
              code: selectedSeverity.value,
              display: selectedSeverity.display,
            },
          ],
        };
      } else {
        delete updatedResource.severity;
      }
  
      if (onsetDate.trim()) {
        updatedResource.onsetDateTime = onsetDate.trim();
        delete updatedResource.onsetPeriod;
      } else {
        delete updatedResource.onsetDateTime;
      }
  
      try {
        await updateCondition.mutateAsync({
          id: conditionId,
          condition: updatedResource,
          versionId: condition.meta?.versionId,
        });
  
        Alert.alert(
          'Condition updated',
          'The condition has been updated in the patient’s clinical history.',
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
          'Unable to update this condition. Please try again.';
  
        Alert.alert('Unable to update condition', message);
      }
    };
  
    if (isLoading || !formReady) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>
            Loading condition...
          </Text>
        </View>
      );
    }
  
    if (
      conditionError ||
      patientQuery.isError ||
      !condition ||
      !patient
    ) {
      return (
        <View style={styles.loadingContainer}>
          <Text style={styles.errorTitle}>
            Unable to load condition
          </Text>
  
          <Text style={styles.errorText}>
            The condition or patient details could not be retrieved.
          </Text>
  
          <Pressable
            style={styles.backButton}
            onPress={() => refetchCondition()}
          >
            <Text style={styles.backButtonText}>
              Try again
            </Text>
          </Pressable>
        </View>
      );
    }
  
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <AppHeader
          title="Edit Condition"
          subtitle="Update a patient's clinical condition"
          onBack={() => router.back()}
        />
  
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.patientCard}>
            <View style={styles.patientIcon}>
              <Text style={styles.patientIconText}>
                {patientName.charAt(0).toUpperCase()}
              </Text>
            </View>
  
            <View style={styles.patientInfo}>
              <Text style={styles.patientLabel}>PATIENT</Text>
              <Text style={styles.patientName}>{patientName}</Text>
            </View>
          </View>
  
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Condition details</Text>
              <Text style={styles.sectionDescription}>
                Update the condition being documented.
              </Text>
            </View>
  
            <View style={styles.field}>
              <Text style={styles.label}>
                Condition name <Text style={styles.required}>*</Text>
              </Text>
  
              <TextInput
                value={conditionName}
                onChangeText={setConditionName}
                placeholder="e.g. Hypertension, Diabetes mellitus"
                placeholderTextColor={colors.textLight}
                style={styles.input}
                autoCapitalize="sentences"
                returnKeyType="next"
              />
            </View>
  
            <ChoiceGroup
              label="Clinical status"
              options={CLINICAL_STATUSES}
              value={clinicalStatus}
              onChange={setClinicalStatus}
            />
  
            <ChoiceGroup
              label="Verification status"
              options={VERIFICATION_STATUSES}
              value={verificationStatus}
              onChange={setVerificationStatus}
            />
  
            <ChoiceGroup
              label="Category"
              options={CATEGORIES}
              value={category}
              onChange={setCategory}
            />
  
            <ChoiceGroup
              label="Severity"
              options={SEVERITIES}
              value={severity}
              onChange={setSeverity}
            />
          </View>
  
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Additional information</Text>
              <Text style={styles.sectionDescription}>
                These details are optional.
              </Text>
            </View>
  
            <View style={styles.field}>
              <Text style={styles.label}>Onset date</Text>
  
              <Pressable
                onPress={() => setShowOnsetDatePicker(true)}
                style={styles.input}
              >
                <Text
                  style={{
                    color: onsetDate ? colors.text : colors.textLight,
                    fontSize: typography.sizes.md,
                  }}
                >
                  {onsetDate || 'Select onset date'}
                </Text>
              </Pressable>
  
              {showOnsetDatePicker && (
                <DateTimePicker
                  value={
                    onsetDate
                      ? new Date(`${onsetDate}T00:00:00`)
                      : new Date()
                  }
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  maximumDate={new Date()}
                  onChange={handleOnsetDateChange}
                />
              )}
  
              <Text style={styles.helperText}>
                The date when the condition began, if known.
              </Text>
            </View>
  
            <View style={styles.field}>
              <Text style={styles.label}>Clinical notes</Text>
  
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Add relevant clinical observations or notes..."
                placeholderTextColor={colors.textLight}
                style={[styles.input, styles.textArea]}
                multiline
                textAlignVertical="top"
                maxLength={2000}
              />
            </View>
          </View>
  
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Clinical record</Text>
            <Text style={styles.infoText}>
              Changes will be saved to {patientName}’s FHIR clinical
              history and linked to their patient record.
            </Text>
          </View>
  
          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            style={({ pressed }) => [
              styles.saveButton,
              pressed && !isSaving && styles.saveButtonPressed,
              isSaving && styles.saveButtonDisabled,
            ]}
          >
            {isSaving ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.saveButtonText}>
                Update condition
              </Text>
            )}
          </Pressable>
  
          <Pressable
            onPress={() => router.back()}
            disabled={isSaving}
            style={styles.cancelButton}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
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
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  patientIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  patientIconText: {
    color: colors.primary,
    fontSize: typography.sizes.xl,
    fontWeight: '700',
  },
  patientInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  patientLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  patientName: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: '700',
    marginTop: 3,
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeading: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: '700',
  },
  sectionDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: spacing.xs,
  },
  field: {
    marginBottom: spacing.lg,
  },
  label: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  required: {
    color: colors.danger,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: typography.sizes.md,
  },
  textArea: {
    minHeight: 110,
    paddingTop: spacing.md,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
  },
  choiceContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  choice: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  choiceSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  choiceText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: '500',
  },
  choiceTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  infoCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  infoTitle: {
    color: colors.primaryDark,
    fontSize: typography.sizes.md,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  infoText: {
    color: colors.text,
    fontSize: typography.sizes.sm,
    lineHeight: 20,
  },
  saveButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonPressed: {
    opacity: 0.85,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },
  cancelButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
  },
  cancelButtonText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    fontWeight: '600',
  },
});
