import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, ChevronDown, FileText, Stethoscope } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AppHeader from '../../../../../../src/components/layout/AppHeader';
import { useCreateEncounter } from '../../../../../../src/hooks/useEncounters';
import { usePatient } from '../../../../../../src/hooks/usePatients';
import { colors, spacing, typography } from '../../../../../../src/theme';

// --------------------------------------------------
// Options
// --------------------------------------------------

const ENCOUNTER_CLASSES = [
  {
    code: 'AMB',
    label: 'Outpatient',
    description: 'Ambulatory or outpatient visit',
  },
  {
    code: 'IMP',
    label: 'Inpatient',
    description: 'Hospital admission',
  },
  {
    code: 'EMER',
    label: 'Emergency',
    description: 'Emergency department visit',
  },
];

const ENCOUNTER_STATUSES = [
  { value: 'planned', label: 'Planned' },
  { value: 'arrived', label: 'Arrived' },
  { value: 'triaged', label: 'Triaged' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'onleave', label: 'On leave' },
  { value: 'finished', label: 'Finished' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'unknown', label: 'Unknown' },
];

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const getPatientResource = data => data?.resource ?? data;

const getPatientName = data => {
  const name = getPatientResource(data)?.name?.[0];

  if (!name) return 'Patient';

  return [
    ...(name.given ?? []),
    name.family,
  ].filter(Boolean).join(' ');
};

const formatDate = date => {
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const getErrorMessage = error => {
  const data = error?.response?.data;

  if (data?.message) return data.message;

  if (data?.errors) {
    return Object.values(data.errors)
      .flat()
      .join('\n');
  }

  const issues = data?.issue
    ?.map(issue => issue.diagnostics ?? issue.details?.text)
    .filter(Boolean);

  if (issues?.length) return issues.join('\n');

  return error?.message ?? 'Unable to create encounter.';
};

// --------------------------------------------------
// Reusable components
// --------------------------------------------------

const FormSection = ({ title, subtitle, children }) => (
  <View style={styles.formSection}>
    <Text style={styles.sectionTitle}>{title}</Text>

    {subtitle ? (
      <Text style={styles.sectionSubtitle}>{subtitle}</Text>
    ) : null}

    {children}
  </View>
);

const FieldLabel = ({ children, required }) => (
  <Text style={styles.fieldLabel}>
    {children}
    {required ? <Text style={styles.required}> *</Text> : null}
  </Text>
);

const FormInput = ({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  required = false,
  ...props
}) => (
  <View style={styles.fieldContainer}>
    <FieldLabel required={required}>{label}</FieldLabel>

    <TextInput
      style={[
        styles.input,
        multiline && styles.multilineInput,
      ]}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textLight}
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : 'center'}
      {...props}
    />
  </View>
);

const SelectionChip = ({
  label,
  selected,
  onPress,
}) => (
  <Pressable
    onPress={onPress}
    style={[
      styles.selectionChip,
      selected && styles.selectionChipSelected,
    ]}
  >
    <Text
      style={[
        styles.selectionChipText,
        selected && styles.selectionChipTextSelected,
      ]}
    >
      {label}
    </Text>
  </Pressable>
);

// --------------------------------------------------
// Main screen
// --------------------------------------------------

export default function CreateEncounterScreen() {
  const { id } = useLocalSearchParams();

  const patientId = Array.isArray(id) ? id[0] : id;

  const {
    data: patientData,
    isLoading: patientLoading,
    isError: patientError,
  } = usePatient(patientId);

  const createMutation = useCreateEncounter(patientId);

  const [encounterClass, setEncounterClass] = useState('AMB');
  const [status, setStatus] = useState('in-progress');

  const [encounterDate, setEncounterDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [reason, setReason] = useState('');

  const [validationError, setValidationError] = useState('');

  const patientName = getPatientName(patientData);

  const selectedClass = ENCOUNTER_CLASSES.find(
    item => item.code === encounterClass
  );

  // ------------------------------------------------
  // Date picker
  // ------------------------------------------------

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    if (selectedDate) {
      setEncounterDate(selectedDate);
    }
  };

  // ------------------------------------------------
  // Form submission
  // ------------------------------------------------

  const handleSubmit = async () => {
    setValidationError('');

    if (!patientId) {
      setValidationError('Patient ID is missing.');
      return;
    }

    if (!selectedClass) {
      setValidationError('Please select an encounter class.');
      return;
    }

    const encounterPayload = {
      resourceType: 'Encounter',

      status,

      class: {
        system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
        code: selectedClass.code,
        display: selectedClass.label,
      },

      subject: {
        reference: `Patient/${patientId}`,
        display: patientName,
      },

      period: {
        start: encounterDate.toISOString(),
      },

      ...(reason.trim()
        ? {
            reasonCode: [
              {
                text: reason.trim(),
              },
            ],
          }
        : {}),
    };

    try {
      await createMutation.mutateAsync(encounterPayload);

      Alert.alert(
        'Encounter created',
        'The encounter has been successfully recorded for this patient.',
        [
          {
            text: 'Continue',
            onPress: () => {
              router.replace(
                `/(app)/patients/clinical-history/${patientId}`
              );
            },
          },
        ]
      );
    } catch (error) {
      setValidationError(getErrorMessage(error));
    }
  };

  // ------------------------------------------------
  // Loading and patient error states
  // ------------------------------------------------

  if (patientLoading) {
    return (
      <View style={styles.container}>
        <AppHeader
          title="Add Encounter"
          subtitle="Patient record"
          onBack={() => router.back()}
        />

        <View style={styles.centeredState}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />

          <Text style={styles.stateText}>
            Loading patient information...
          </Text>
        </View>
      </View>
    );
  }

  if (patientError || !patientData) {
    return (
      <View style={styles.container}>
        <AppHeader
          title="Add Encounter"
          subtitle="Patient record"
          onBack={() => router.back()}
        />

        <View style={styles.centeredState}>
          <Text style={styles.stateTitle}>
            Unable to load patient
          </Text>

          <Text style={styles.stateText}>
            Please return to the patient's record and try again.
          </Text>
        </View>
      </View>
    );
  }

  // ------------------------------------------------
  // Screen
  // ------------------------------------------------

  return (
    <View style={styles.container}>
      <AppHeader
        title="Add Encounter"
        subtitle={patientName}
        onBack={() => router.back()}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Patient information */}
          <View style={styles.patientCard}>
            <View style={styles.patientIcon}>
              <Stethoscope
                size={22}
                color={colors.primary}
              />
            </View>

            <View style={styles.patientInfo}>
              <Text style={styles.patientLabel}>
                Creating encounter for
              </Text>

              <Text style={styles.patientName}>
                {patientName}
              </Text>

              <Text style={styles.patientId}>
                Patient ID: {patientId}
              </Text>
            </View>
          </View>

          {/* Encounter details */}
          <FormSection
            title="Encounter details"
            subtitle="Provide the basic information about this visit."
          >
            <FieldLabel required>Encounter class</FieldLabel>

            <View style={styles.classOptions}>
              {ENCOUNTER_CLASSES.map(item => (
                <Pressable
                  key={item.code}
                  onPress={() => setEncounterClass(item.code)}
                  style={[
                    styles.classOption,
                    encounterClass === item.code &&
                      styles.classOptionSelected,
                  ]}
                >
                  <View style={styles.classOptionHeader}>
                    <Text
                      style={[
                        styles.classOptionTitle,
                        encounterClass === item.code &&
                          styles.classOptionTitleSelected,
                      ]}
                    >
                      {item.label}
                    </Text>

                    {encounterClass === item.code ? (
                      <View style={styles.selectedIndicator} />
                    ) : null}
                  </View>

                  <Text style={styles.classOptionDescription}>
                    {item.description}
                  </Text>
                </Pressable>
              ))}
            </View>

            <FieldLabel required>Encounter status</FieldLabel>

            <View style={styles.chipContainer}>
              {ENCOUNTER_STATUSES.map(item => (
                <SelectionChip
                  key={item.value}
                  label={item.label}
                  selected={status === item.value}
                  onPress={() => setStatus(item.value)}
                />
              ))}
            </View>
          </FormSection>

          {/* Date */}
          <FormSection
            title="Visit date"
            subtitle="Select when this encounter began."
          >
            <FieldLabel required>Encounter date</FieldLabel>

            <Pressable
              style={styles.dateInput}
              onPress={() => setShowDatePicker(true)}
            >
              <CalendarDays
                size={19}
                color={colors.primary}
              />

              <Text style={styles.dateText}>
                {formatDate(encounterDate)}
              </Text>

              <ChevronDown
                size={19}
                color={colors.textSecondary}
              />
            </Pressable>

            {showDatePicker && (
              <DateTimePicker
                value={encounterDate}
                mode="date"
                display={
                  Platform.OS === 'ios'
                    ? 'spinner'
                    : 'default'
                }
                maximumDate={new Date()}
                onChange={handleDateChange}
              />
            )}

            {Platform.OS === 'ios' && showDatePicker ? (
              <Pressable
                style={styles.dateDoneButton}
                onPress={() => setShowDatePicker(false)}
              >
                <Text style={styles.dateDoneText}>
                  Done
                </Text>
              </Pressable>
            ) : null}
          </FormSection>

          {/* Reason */}
          <FormSection
            title="Reason for visit"
            subtitle="Describe why the patient is receiving care."
          >
            <FormInput
              label="Clinical reason"
              value={reason}
              onChangeText={setReason}
              placeholder="e.g. Routine consultation, fever, follow-up..."
              multiline
              numberOfLines={4}
            />

            <View style={styles.helperRow}>
              <FileText
                size={15}
                color={colors.textSecondary}
              />

              <Text style={styles.helperText}>
                This information will be recorded as the
                encounter reason.
              </Text>
            </View>
          </FormSection>

          {/* Validation errors */}
          {validationError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {validationError}
              </Text>
            </View>
          ) : null}

          {/* Actions */}
          <View style={styles.buttonContainer}>
            <Pressable
              style={styles.cancelButton}
              onPress={() => router.back()}
              disabled={createMutation.isPending}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.saveButton,
                createMutation.isPending &&
                  styles.disabledButton,
              ]}
              onPress={handleSubmit}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <ActivityIndicator
                  size="small"
                  color={colors.white}
                />
              ) : (
                <Text style={styles.saveButtonText}>
                  Save encounter
                </Text>
              )}
            </Pressable>
          </View>

          <Text style={styles.requiredNote}>
            * Required fields
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// --------------------------------------------------
// Styles
// --------------------------------------------------

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },

  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },

  centeredState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },

  stateTitle: {
    fontSize: typography.lg,
    fontWeight: '700',
    color: colors.text,
  },

  stateText: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },

  // Patient card
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.primaryLight,
    borderRadius: 14,
    marginBottom: spacing.xl,
  },

  patientIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },

  patientInfo: {
    flex: 1,
  },

  patientLabel: {
    fontSize: typography.xs,
    color: colors.textSecondary,
  },

  patientName: {
    fontSize: typography.md,
    fontWeight: '700',
    color: colors.text,
    marginTop: 3,
  },

  patientId: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginTop: 3,
  },

  // Sections
  formSection: {
    marginBottom: spacing.xl,
  },

  sectionTitle: {
    fontSize: typography.lg,
    fontWeight: '700',
    color: colors.text,
  },

  sectionSubtitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.lg,
    lineHeight: 19,
  },

  // Fields
  fieldContainer: {
    marginTop: spacing.md,
  },

  fieldLabel: {
    fontSize: typography.sm,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },

  required: {
    color: colors.danger,
  },

  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    paddingHorizontal: spacing.md,
    fontSize: typography.md,
    color: colors.text,
    backgroundColor: colors.surface,
  },

  multilineInput: {
    minHeight: 110,
    paddingTop: spacing.md,
  },

  // Encounter classes
  classOptions: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },

  classOption: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
  },

  classOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },

  classOptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  classOptionTitle: {
    fontSize: typography.md,
    fontWeight: '600',
    color: colors.text,
  },

  classOptionTitleSelected: {
    color: colors.primary,
  },

  classOptionDescription: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginTop: 4,
  },

  selectedIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },

  // Status chips
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },

  selectionChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },

  selectionChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },

  selectionChipText: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  selectionChipTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },

  // Date
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },

  dateText: {
    flex: 1,
    fontSize: typography.md,
    color: colors.text,
    fontWeight: '500',
  },

  dateDoneButton: {
    alignSelf: 'flex-end',
    padding: spacing.md,
  },

  dateDoneText: {
    color: colors.primary,
    fontWeight: '700',
  },

  // Helper
  helperRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing.sm,
    gap: spacing.xs,
  },

  helperText: {
    flex: 1,
    fontSize: typography.xs,
    color: colors.textSecondary,
    lineHeight: 18,
  },

  // Errors
  errorBox: {
    padding: spacing.md,
    backgroundColor: colors.dangerLight,
    borderRadius: 10,
    marginBottom: spacing.lg,
  },

  errorText: {
    fontSize: typography.sm,
    color: colors.danger,
    lineHeight: 20,
  },

  // Buttons
  buttonContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },

  cancelButton: {
    flex: 1,
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },

  cancelButtonText: {
    fontSize: typography.md,
    fontWeight: '600',
    color: colors.text,
  },

  saveButton: {
    flex: 1.5,
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  saveButtonText: {
    fontSize: typography.md,
    fontWeight: '700',
    color: colors.white,
  },

  disabledButton: {
    opacity: 0.6,
  },

  requiredNote: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginTop: spacing.md,
    textAlign: 'right',
  },
});
