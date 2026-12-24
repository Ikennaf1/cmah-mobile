import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, spacing, typography } from '../../theme';
import AppHeader from '../layout/AppHeader';

const STATUSES = [
  { label: 'Draft', value: 'draft' },
  { label: 'Active', value: 'active' },
  { label: 'On hold', value: 'on-hold' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
  { label: 'Stopped', value: 'stopped' },
  { label: 'Entered in error', value: 'entered-in-error' },
  { label: 'Unknown', value: 'unknown' },
];

const INTENTS = [
  { label: 'Proposal', value: 'proposal' },
  { label: 'Plan', value: 'plan' },
  { label: 'Order', value: 'order' },
  { label: 'Original order', value: 'original-order' },
  { label: 'Reflex order', value: 'reflex-order' },
  { label: 'Filler order', value: 'filler-order' },
  { label: 'Instance order', value: 'instance-order' },
  { label: 'Option', value: 'option' },
];

const PRIORITIES = [
  { label: 'Routine', value: 'routine' },
  { label: 'Urgent', value: 'urgent' },
  { label: 'ASAP', value: 'asap' },
  { label: 'STAT', value: 'stat' },
];

const PERIOD_UNITS = [
  { label: 'Hours', value: 'h' },
  { label: 'Days', value: 'd' },
  { label: 'Weeks', value: 'wk' },
  { label: 'Months', value: 'mo' },
];

const getCodingCode = concept =>
  concept?.coding?.[0]?.code ?? '';

const formatDate = date => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const parseDate = value => {
  if (!value) return new Date();

  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);

  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

const ChoiceGroup = ({ label, options, value, onChange }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>

    <View style={styles.choiceContainer}>
      {options.map(option => {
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

const DateField = ({
  label,
  value,
  onChange,
  maximumDate,
  helperText,
}) => {
  const [visible, setVisible] = useState(false);

  const handleChange = (event, selectedDate) => {
    setVisible(false);

    if (event.type === 'set' && selectedDate) {
      onChange(formatDate(selectedDate));
    }
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        onPress={() => setVisible(true)}
        style={styles.input}
      >
        <Text
          style={{
            color: value ? colors.text : colors.textLight,
            fontSize: typography.sizes.md,
          }}
        >
          {value || 'Select date'}
        </Text>
      </Pressable>

      {visible && (
        <DateTimePicker
          value={parseDate(value)}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          maximumDate={maximumDate}
          onChange={handleChange}
        />
      )}

      {!!helperText && (
        <Text style={styles.helperText}>{helperText}</Text>
      )}
    </View>
  );
};

const getInitialValues = resource => {
  const dosage = resource?.dosageInstruction?.[0] ?? {};
  const repeat = dosage?.timing?.repeat ?? {};
  const dose = dosage?.doseAndRate?.[0]?.doseQuantity ?? {};
  const dispense = resource?.dispenseRequest ?? {};
  const quantity = dispense?.quantity ?? {};

  return {
    medicationName:
      resource?.medicationCodeableConcept?.text ??
      resource?.medicationCodeableConcept?.coding?.[0]?.display ??
      resource?.medicationReference?.display ??
      '',

    status: resource?.status ?? 'active',
    intent: resource?.intent ?? 'order',
    priority: resource?.priority ?? 'routine',

    dosageText: dosage?.text ?? '',
    route: dosage?.route?.text ??
      dosage?.route?.coding?.[0]?.display ??
      '',

    frequency: repeat?.frequency
      ? String(repeat.frequency)
      : '',

    period: repeat?.period
      ? String(repeat.period)
      : '',

    periodUnit: repeat?.periodUnit ?? 'd',

    dose: dose?.value !== undefined
      ? String(dose.value)
      : '',

    doseUnit: dose?.unit ?? '',

    quantity: quantity?.value !== undefined
      ? String(quantity.value)
      : '',

    quantityUnit: quantity?.unit ?? '',

    startDate: dispense?.validityPeriod?.start?.slice(0, 10) ?? '',
    endDate: dispense?.validityPeriod?.end?.slice(0, 10) ?? '',

    reason:
      resource?.reasonCode?.[0]?.text ??
      resource?.reasonCode?.[0]?.coding?.[0]?.display ??
      '',

    notes:
      resource?.note
        ?.map(item => item?.text)
        .filter(Boolean)
        .join('\n') ?? '',
  };
};

export default function MedicationRequestForm({
  patient,
  patientName,
  initialResource,
  title,
  subtitle,
  submitLabel,
  onSubmit,
  isSaving,
  onBack,
}) {
  const [values, setValues] = useState(() =>
    getInitialValues(initialResource)
  );

  useEffect(() => {
    setValues(getInitialValues(initialResource));
  }, [initialResource?.id]);

  const update = (field, value) => {
    setValues(previous => ({
      ...previous,
      [field]: value,
    }));
  };

  const validate = () => {
    if (!values.medicationName.trim()) {
      Alert.alert(
        'Medication required',
        'Enter the name of the medication.'
      );
      return false;
    }

    if (!values.status || !values.intent) {
      Alert.alert(
        'Required information',
        'Select a medication status and intent.'
      );
      return false;
    }

    if (
      values.frequency &&
      (!Number.isFinite(Number(values.frequency)) ||
        Number(values.frequency) <= 0)
    ) {
      Alert.alert(
        'Invalid frequency',
        'Frequency must be a positive number.'
      );
      return false;
    }

    if (
      values.period &&
      (!Number.isFinite(Number(values.period)) ||
        Number(values.period) <= 0)
    ) {
      Alert.alert(
        'Invalid period',
        'The dosage period must be a positive number.'
      );
      return false;
    }

    if (
      values.dose &&
      (!Number.isFinite(Number(values.dose)) ||
        Number(values.dose) <= 0)
    ) {
      Alert.alert(
        'Invalid dose',
        'Dose must be a positive number.'
      );
      return false;
    }

    if (
      values.quantity &&
      (!Number.isFinite(Number(values.quantity)) ||
        Number(values.quantity) < 0)
    ) {
      Alert.alert(
        'Invalid quantity',
        'Dispense quantity must be zero or greater.'
      );
      return false;
    }

    if (
      values.startDate &&
      values.endDate &&
      values.endDate < values.startDate
    ) {
      Alert.alert(
        'Invalid validity period',
        'The end date cannot be earlier than the start date.'
      );
      return false;
    }

    if (!patient?.id) {
      Alert.alert(
        'Patient unavailable',
        'Unable to identify this patient.'
      );
      return false;
    }

    return true;
  };

  const buildResource = () => {
    const resource = {
      ...(initialResource ?? {}),
      resourceType: 'MedicationRequest',
      status: values.status,
      intent: values.intent,
      subject: {
        ...(initialResource?.subject ?? {}),
        reference: `Patient/${patient.id}`,
        display: patientName,
      },
      medicationCodeableConcept: {
        text: values.medicationName.trim(),
      },
    };

    // A MedicationRequest must use only one medication choice.
    delete resource.medicationReference;

    if (values.priority) {
      resource.priority = values.priority;
    } else {
      delete resource.priority;
    }

    const dosage = {};

    if (values.dosageText.trim()) {
      dosage.text = values.dosageText.trim();
    }

    if (values.route.trim()) {
      dosage.route = {
        text: values.route.trim(),
      };
    }

    if (
      values.frequency ||
      values.period
    ) {
      dosage.timing = {
        repeat: {
          ...(values.frequency
            ? { frequency: Number(values.frequency) }
            : {}),
          ...(values.period
            ? {
                period: Number(values.period),
                periodUnit: values.periodUnit,
              }
            : {}),
        },
      };
    }

    if (values.dose) {
      dosage.doseAndRate = [
        {
          doseQuantity: {
            value: Number(values.dose),
            ...(values.doseUnit.trim()
              ? { unit: values.doseUnit.trim() }
              : {}),
          },
        },
      ];
    }

    if (Object.keys(dosage).length) {
      resource.dosageInstruction = [dosage];
    } else {
      delete resource.dosageInstruction;
    }

    const dispenseRequest = {
      ...(initialResource?.dispenseRequest ?? {}),
    };

    if (values.startDate || values.endDate) {
      dispenseRequest.validityPeriod = {
        ...(values.startDate
          ? { start: values.startDate }
          : {}),
        ...(values.endDate
          ? { end: values.endDate }
          : {}),
      };
    } else {
      delete dispenseRequest.validityPeriod;
    }

    if (values.quantity) {
      dispenseRequest.quantity = {
        value: Number(values.quantity),
        ...(values.quantityUnit.trim()
          ? { unit: values.quantityUnit.trim() }
          : {}),
      };
    } else {
      delete dispenseRequest.quantity;
    }

    if (Object.keys(dispenseRequest).length) {
      resource.dispenseRequest = dispenseRequest;
    } else {
      delete resource.dispenseRequest;
    }

    if (values.reason.trim()) {
      resource.reasonCode = [
        {
          text: values.reason.trim(),
        },
      ];
    } else {
      delete resource.reasonCode;
    }

    if (values.notes.trim()) {
      resource.note = [
        {
          text: values.notes.trim(),
        },
      ];
    } else {
      delete resource.note;
    }

    return resource;
  };

  const handleSave = () => {
    if (!validate()) return;

    onSubmit(buildResource());
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader
        title={title}
        subtitle={subtitle}
        onBack={onBack}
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
            <Text style={styles.sectionTitle}>
              Medication details
            </Text>
            <Text style={styles.sectionDescription}>
              Enter the prescribed medication and order details.
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              Medication name <Text style={styles.required}>*</Text>
            </Text>

            <TextInput
              value={values.medicationName}
              onChangeText={value => update('medicationName', value)}
              placeholder="e.g. Amoxicillin 500mg"
              placeholderTextColor={colors.textLight}
              style={styles.input}
              autoCapitalize="sentences"
              returnKeyType="next"
            />
          </View>

          <ChoiceGroup
            label="Status"
            options={STATUSES}
            value={values.status}
            onChange={value => update('status', value)}
          />

          <ChoiceGroup
            label="Intent"
            options={INTENTS}
            value={values.intent}
            onChange={value => update('intent', value)}
          />

          <ChoiceGroup
            label="Priority"
            options={PRIORITIES}
            value={values.priority}
            onChange={value => update('priority', value)}
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>
              Dosage instructions
            </Text>
            <Text style={styles.sectionDescription}>
              Specify how the medication should be administered.
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Dosage instructions</Text>
            <TextInput
              value={values.dosageText}
              onChangeText={value => update('dosageText', value)}
              placeholder="e.g. Take one tablet three times daily after meals"
              placeholderTextColor={colors.textLight}
              style={[styles.input, styles.textArea]}
              multiline
              textAlignVertical="top"
              maxLength={1000}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Route of administration</Text>
            <TextInput
              value={values.route}
              onChangeText={value => update('route', value)}
              placeholder="e.g. Oral, Intravenous, Topical"
              placeholderTextColor={colors.textLight}
              style={styles.input}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.rowFields}>
            <View style={styles.halfField}>
              <Text style={styles.label}>Frequency</Text>
              <TextInput
                value={values.frequency}
                onChangeText={value => update('frequency', value)}
                placeholder="e.g. 3"
                placeholderTextColor={colors.textLight}
                style={styles.input}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.halfField}>
              <Text style={styles.label}>Every</Text>
              <TextInput
                value={values.period}
                onChangeText={value => update('period', value)}
                placeholder="e.g. 1"
                placeholderTextColor={colors.textLight}
                style={styles.input}
                keyboardType="numeric"
              />
            </View>
          </View>

          <ChoiceGroup
            label="Period unit"
            options={PERIOD_UNITS}
            value={values.periodUnit}
            onChange={value => update('periodUnit', value)}
          />

          <View style={styles.rowFields}>
            <View style={styles.halfField}>
              <Text style={styles.label}>Dose amount</Text>
              <TextInput
                value={values.dose}
                onChangeText={value => update('dose', value)}
                placeholder="e.g. 500"
                placeholderTextColor={colors.textLight}
                style={styles.input}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.halfField}>
              <Text style={styles.label}>Dose unit</Text>
              <TextInput
                value={values.doseUnit}
                onChangeText={value => update('doseUnit', value)}
                placeholder="e.g. mg, ml, tablet"
                placeholderTextColor={colors.textLight}
                style={styles.input}
              />
            </View>
          </View>

          <Text style={styles.helperText}>
            Frequency and period describe the timing. For example,
            frequency 3 and period 1 day means three times per day.
          </Text>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>
              Dispensing and validity
            </Text>
            <Text style={styles.sectionDescription}>
              Optional quantity and prescription validity details.
            </Text>
          </View>

          <View style={styles.rowFields}>
            <View style={styles.halfField}>
              <Text style={styles.label}>Quantity</Text>
              <TextInput
                value={values.quantity}
                onChangeText={value => update('quantity', value)}
                placeholder="e.g. 21"
                placeholderTextColor={colors.textLight}
                style={styles.input}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.halfField}>
              <Text style={styles.label}>Quantity unit</Text>
              <TextInput
                value={values.quantityUnit}
                onChangeText={value => update('quantityUnit', value)}
                placeholder="e.g. tablets"
                placeholderTextColor={colors.textLight}
                style={styles.input}
              />
            </View>
          </View>

          <DateField
            label="Start date"
            value={values.startDate}
            onChange={value => update('startDate', value)}
          />

          <DateField
            label="End date"
            value={values.endDate}
            onChange={value => update('endDate', value)}
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>
              Additional information
            </Text>
            <Text style={styles.sectionDescription}>
              Optional clinical context for this medication request.
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Reason for medication</Text>
            <TextInput
              value={values.reason}
              onChangeText={value => update('reason', value)}
              placeholder="e.g. Treatment of bacterial infection"
              placeholderTextColor={colors.textLight}
              style={styles.input}
              autoCapitalize="sentences"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Clinical notes</Text>
            <TextInput
              value={values.notes}
              onChangeText={value => update('notes', value)}
              placeholder="Add relevant prescribing notes..."
              placeholderTextColor={colors.textLight}
              style={[styles.input, styles.textArea]}
              multiline
              textAlignVertical="top"
              maxLength={2000}
            />
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Medication record</Text>
          <Text style={styles.infoText}>
            This medication request will be saved to {patientName}’s
            FHIR clinical history and linked to their patient record.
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
            <Text style={styles.saveButtonText}>{submitLabel}</Text>
          )}
        </Pressable>

        <Pressable
          onPress={onBack}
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
    minHeight: 100,
    paddingTop: spacing.md,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
    lineHeight: 18,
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
  rowFields: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfField: {
    flex: 1,
    marginBottom: spacing.lg,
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
