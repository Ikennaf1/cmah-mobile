import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, ChevronDown, Save } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import AppHeader from '../../../../src/components/layout/AppHeader';
import { usePatient, useUpdatePatient } from '../../../../src/hooks/usePatients';
import { colors, spacing, typography } from '../../../../src/theme';

const GENDERS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
  { label: 'Unknown', value: 'unknown' },
];

const initialForm = {
  firstName: '',
  middleName: '',
  lastName: '',
  gender: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
  active: true,
};

function getOfficialName(patient) {
  return (
    patient?.name?.find(item => item.use === 'official')
    || patient?.name?.[0]
    || {}
  );
}

function getTelecom(patient, system) {
  return patient?.telecom?.find(item => item.system === system)?.value || '';
}

function getPatientAddress(patient) {
  return (
    patient?.address?.find(item => item.use === 'home')
    || patient?.address?.[0]
    || {}
  );
}

function formatDateForApi(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatDateForDisplay(value) {
  if (!value) return 'Select date of birth';

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getInitialForm(patient) {
  const name = getOfficialName(patient);
  const address = getPatientAddress(patient);
  const given = name.given || [];

  return {
    firstName: given[0] || '',
    middleName: given.slice(1).join(' '),
    lastName: name.family || '',
    gender: patient.gender || '',
    phone: getTelecom(patient, 'phone'),
    email: getTelecom(patient, 'email'),
    address: address.line?.join(', ') || '',
    city: address.city || '',
    state: address.state || '',
    postalCode: address.postalCode || '',
    country: address.country || '',
    active: patient.active !== false,
  };
}

function validateForm(form, birthDate) {
  const errors = {};

  if (!form.firstName.trim() && !form.lastName.trim()) {
    errors.firstName = 'Enter at least a first name or family name.';
  }

  if (
    form.email.trim()
    && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
  ) {
    errors.email = 'Enter a valid email address.';
  }

  if (form.gender && !GENDERS.some(item => item.value === form.gender)) {
    errors.gender = 'Select a valid gender.';
  }

  if (birthDate) {
    const selectedDate = new Date(`${birthDate}T00:00:00`);
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    if (Number.isNaN(selectedDate.getTime())) {
      errors.birthDate = 'Enter a valid date of birth.';
    } else if (selectedDate > today) {
      errors.birthDate = 'Date of birth cannot be in the future.';
    }
  }

  return errors;
}

function updateTelecom(resource, system, value) {
  const telecom = [...(resource.telecom || [])];
  const existingIndex = telecom.findIndex(
    item => item.system === system
  );

  if (!value.trim()) {
    resource.telecom = telecom.filter(
      item => item.system !== system
    );
    return;
  }

  if (existingIndex >= 0) {
    telecom[existingIndex] = {
      ...telecom[existingIndex],
      value: value.trim(),
    };
  } else {
    telecom.push({
      system,
      value: value.trim(),
    });
  }

  resource.telecom = telecom;
}

function buildUpdatedPatient(originalPatient, form, birthDate) {
  // Clone the complete original FHIR resource.
  // This prevents unrelated FHIR fields from being discarded.
  const resource = JSON.parse(JSON.stringify(originalPatient));

  resource.resourceType = 'Patient';

  // Update the official patient name, preserving other name elements.
  const names = [...(resource.name || [])];

  let nameIndex = names.findIndex(item => item.use === 'official');

  if (nameIndex < 0) {
    nameIndex = names.length > 0 ? 0 : -1;
  }

  const existingName = nameIndex >= 0 ? names[nameIndex] : {};

  const given = [
    form.firstName.trim(),
    form.middleName.trim(),
  ].filter(Boolean);

  const fullName = [...given, form.lastName.trim()]
    .filter(Boolean)
    .join(' ');

  const updatedName = {
    ...existingName,
    use: existingName.use || 'official',
    given,
  };

  if (form.lastName.trim()) {
    updatedName.family = form.lastName.trim();
  } else {
    delete updatedName.family;
  }

  if (fullName) {
    updatedName.text = fullName;
  } else {
    delete updatedName.text;
  }

  if (nameIndex >= 0) {
    names[nameIndex] = updatedName;
  } else {
    names.push(updatedName);
  }

  resource.name = names;

  // Update gender.
  if (form.gender) {
    resource.gender = form.gender;
  } else {
    delete resource.gender;
  }

  // Update date of birth.
  if (birthDate) {
    resource.birthDate = birthDate;
  } else {
    delete resource.birthDate;
  }

  // Update phone and email without discarding other telecom entries.
  updateTelecom(resource, 'phone', form.phone);
  updateTelecom(resource, 'email', form.email);

  // Update the existing primary address while preserving extra properties.
  const addresses = [...(resource.address || [])];

  let addressIndex = addresses.findIndex(
    item => item.use === 'home'
  );

  if (addressIndex < 0) {
    addressIndex = addresses.length > 0 ? 0 : -1;
  }

  const existingAddress = addressIndex >= 0
    ? addresses[addressIndex]
    : {};

  const addressLine = form.address.trim()
    ? form.address.split(',').map(line => line.trim()).filter(Boolean)
    : [];

  const updatedAddress = {
    ...existingAddress,
  };

  if (addressLine.length) {
    updatedAddress.line = addressLine;
  } else {
    delete updatedAddress.line;
  }

  ['city', 'state', 'postalCode', 'country'].forEach(field => {
    const value = form[field].trim();

    if (value) {
      updatedAddress[field] = value;
    } else {
      delete updatedAddress[field];
    }
  });

  const hasAddress = Object.keys(updatedAddress).some(
    key => !['use', 'type'].includes(key)
  );

  if (hasAddress) {
    if (addressIndex >= 0) {
      addresses[addressIndex] = updatedAddress;
    } else {
      addresses.push(updatedAddress);
    }
  } else if (addressIndex >= 0) {
    addresses.splice(addressIndex, 1);
  }

  if (addresses.length) {
    resource.address = addresses;
  } else {
    delete resource.address;
  }

  // Update patient active status.
  resource.active = form.active;

  // Do not change resource.id or server-managed metadata here.
  // The backend controls versionId and lastUpdated.

  return resource;
}

function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  autoCapitalize = 'words',
  error,
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textLight}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        style={[
          styles.input,
          error ? styles.inputError : null,
        ]}
      />

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : null}
    </View>
  );
}

function SectionTitle({ title, description }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {description ? (
        <Text style={styles.sectionDescription}>{description}</Text>
      ) : null}
    </View>
  );
}

export default function EditPatientScreen() {
  const { id } = useLocalSearchParams();
  const patientId = Array.isArray(id) ? id[0] : id;

  const {
    data: patient,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = usePatient(patientId);

  const updateMutation = useUpdatePatient();

  const [form, setForm] = useState(initialForm);
  const [birthDate, setBirthDate] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState({});
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!patient) return;

    setForm(getInitialForm(patient));
    setBirthDate(patient.birthDate || '');
    setErrors({});
    setInitialized(true);
  }, [patient]);

  const updateField = (field, value) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));

    setErrors(previous => ({
      ...previous,
      [field]: undefined,
      general: undefined,
    }));
  };

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    if (selectedDate) {
      setBirthDate(formatDateForApi(selectedDate));

      setErrors(previous => ({
        ...previous,
        birthDate: undefined,
        general: undefined,
      }));
    }
  };

  const handleSubmit = async () => {
    const validationErrors = validateForm(form, birthDate);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    if (!patient) return;

    try {
      const updatedResource = buildUpdatedPatient(
        patient,
        form,
        birthDate
      );

      await updateMutation.mutateAsync({
        id: patientId,
        patient: updatedResource,
      });

      Alert.alert(
        'Patient updated',
        'The patient record has been updated successfully.',
        [
          {
            text: 'Continue',
            onPress: () => {
              router.replace({
                pathname: '/(app)/patients/[id]',
                params: { id: patientId },
              });
            },
          },
        ]
      );
    } catch (error) {
      const response = error?.response?.data;

      if (response?.errors) {
        const backendErrors = {};

        Object.entries(response.errors).forEach(([field, messages]) => {
          const message = Array.isArray(messages)
            ? messages[0]
            : messages;

          backendErrors[field] = message;
        });

        setErrors(previous => ({
          ...previous,
          ...backendErrors,
        }));
      }

      setErrors(previous => ({
        ...previous,
        general:
          response?.message
          || 'Unable to update the patient. Please try again.',
      }));
    }
  };

  if (isLoading || !initialized && !isError) {
    return (
      <View style={styles.container}>
        <AppHeader
          title="Edit Patient"
          subtitle="Update patient information"
          onBack={() => router.back()}
        />

        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>
            Loading patient information...
          </Text>
        </View>
      </View>
    );
  }

  if (isError || !patient) {
    return (
      <View style={styles.container}>
        <AppHeader
          title="Edit Patient"
          subtitle="Update patient information"
          onBack={() => router.back()}
        />

        <View style={styles.centered}>
          <Text style={styles.errorTitle}>
            Unable to load patient
          </Text>

          <Text style={styles.sectionDescription}>
            The patient record could not be retrieved.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => refetch()}
            disabled={isFetching}
          >
            {isFetching ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>Try again</Text>
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AppHeader
        title="Edit Patient"
        subtitle="Update patient information"
        onBack={() => router.back()}
      />

      <KeyboardAvoidingView
        style={styles.formContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.intro}>
            <Text style={styles.heading}>Patient information</Text>
            <Text style={styles.introDescription}>
              Update the patient's demographic and contact details.
            </Text>
          </View>

          {errors.general ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>
                {errors.general}
              </Text>
            </View>
          ) : null}

          <View style={styles.formCard}>
            <SectionTitle
              title="Personal information"
              description="Basic patient demographics"
            />

            <FormInput
              label="First name"
              value={form.firstName}
              onChangeText={value => updateField('firstName', value)}
              placeholder="Enter first name"
              error={errors.firstName}
            />

            <FormInput
              label="Middle name"
              value={form.middleName}
              onChangeText={value => updateField('middleName', value)}
              placeholder="Enter middle name"
            />

            <FormInput
              label="Last name"
              value={form.lastName}
              onChangeText={value => updateField('lastName', value)}
              placeholder="Enter family name"
            />

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Gender</Text>

              <View style={styles.genderContainer}>
                {GENDERS.map(item => {
                  const selected = form.gender === item.value;

                  return (
                    <Pressable
                      key={item.value}
                      onPress={() => updateField('gender', item.value)}
                      style={[
                        styles.genderOption,
                        selected && styles.genderOptionSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.genderText,
                          selected && styles.genderTextSelected,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {errors.gender ? (
                <Text style={styles.errorText}>{errors.gender}</Text>
              ) : null}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Date of birth</Text>

              <Pressable
                style={[
                  styles.dateButton,
                  errors.birthDate ? styles.inputError : null,
                ]}
                onPress={() => setShowDatePicker(true)}
              >
                <CalendarDays size={19} color={colors.primary} />

                <Text
                  style={[
                    styles.dateText,
                    !birthDate && styles.placeholderText,
                  ]}
                >
                  {formatDateForDisplay(birthDate)}
                </Text>

                <ChevronDown size={18} color={colors.textSecondary} />
              </Pressable>

              {errors.birthDate ? (
                <Text style={styles.errorText}>
                  {errors.birthDate}
                </Text>
              ) : null}

              {showDatePicker && (
                <View>
                  <DateTimePicker
                    value={
                      birthDate
                        ? new Date(`${birthDate}T00:00:00`)
                        : new Date()
                    }
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={handleDateChange}
                    maximumDate={new Date()}
                    minimumDate={new Date(1900, 0, 1)}
                  />

                  {Platform.OS === 'ios' && (
                    <Pressable
                      style={styles.dateDoneButton}
                      onPress={() => setShowDatePicker(false)}
                    >
                      <Text style={styles.dateDoneText}>Done</Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          </View>

          <View style={styles.formCard}>
            <SectionTitle
              title="Contact information"
              description="How to reach the patient"
            />

            <FormInput
              label="Phone number"
              value={form.phone}
              onChangeText={value => updateField('phone', value)}
              placeholder="Enter phone number"
              keyboardType="phone-pad"
            />

            <FormInput
              label="Email address"
              value={form.email}
              onChangeText={value => updateField('email', value)}
              placeholder="Enter email address"
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
            />
          </View>

          <View style={styles.formCard}>
            <SectionTitle
              title="Address"
              description="Patient's residential address"
            />

            <FormInput
              label="Street address"
              value={form.address}
              onChangeText={value => updateField('address', value)}
              placeholder="Enter street address"
            />

            <FormInput
              label="City"
              value={form.city}
              onChangeText={value => updateField('city', value)}
              placeholder="Enter city"
            />

            <FormInput
              label="State"
              value={form.state}
              onChangeText={value => updateField('state', value)}
              placeholder="Enter state"
            />

            <FormInput
              label="Postal code"
              value={form.postalCode}
              onChangeText={value => updateField('postalCode', value)}
              placeholder="Enter postal code"
              autoCapitalize="none"
            />

            <FormInput
              label="Country"
              value={form.country}
              onChangeText={value => updateField('country', value)}
              placeholder="Enter country"
            />
          </View>

          <View style={styles.formCard}>
            <SectionTitle
              title="Patient status"
              description="Control whether this patient record is active"
            />

            <View style={styles.statusRow}>
              <View style={styles.statusContent}>
                <Text style={styles.statusLabel}>
                  {form.active ? 'Active patient' : 'Inactive patient'}
                </Text>

                <Text style={styles.statusDescription}>
                  {form.active
                    ? 'This patient record is currently active.'
                    : 'This patient record is currently inactive.'}
                </Text>
              </View>

              <Switch
                value={form.active}
                onValueChange={value => updateField('active', value)}
                trackColor={{
                  false: colors.border,
                  true: colors.primaryLight,
                }}
                thumbColor={
                  form.active ? colors.primary : colors.textLight
                }
              />
            </View>
          </View>

          <View style={styles.buttonContainer}>
            <Pressable
              style={[
                styles.primaryButton,
                updateMutation.isPending && styles.disabledButton,
              ]}
              onPress={handleSubmit}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <Save size={18} color={colors.white} />
                  <Text style={styles.primaryButtonText}>
                    Save changes
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={styles.cancelButton}
              onPress={() => router.back()}
              disabled={updateMutation.isPending}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  formContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    fontSize: typography.md,
  },
  errorTitle: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.sm,
  },
  intro: {
    marginBottom: spacing.lg,
  },
  heading: {
    color: colors.text,
    fontSize: typography.xl,
    fontWeight: typography.weights.bold,
  },
  introDescription: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    marginTop: spacing.xs,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeading: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.lg,
    fontWeight: typography.weights.bold,
  },
  sectionDescription: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    marginTop: spacing.xs,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  inputLabel: {
    color: colors.text,
    fontSize: typography.sm,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.sm,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    color: colors.text,
    backgroundColor: colors.surface,
    fontSize: typography.md,
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.xs,
    marginTop: spacing.xs,
  },
  genderContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  genderOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  genderOptionSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  genderText: {
    color: colors.textSecondary,
    fontSize: typography.sm,
  },
  genderTextSelected: {
    color: colors.primary,
    fontWeight: typography.weights.semibold,
  },
  dateButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    gap: spacing.sm,
  },
  dateText: {
    flex: 1,
    color: colors.text,
    fontSize: typography.md,
  },
  placeholderText: {
    color: colors.textLight,
  },
  dateDoneButton: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  dateDoneText: {
    color: colors.primary,
    fontSize: typography.md,
    fontWeight: typography.weights.semibold,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusContent: {
    flex: 1,
    marginRight: spacing.md,
  },
  statusLabel: {
    color: colors.text,
    fontSize: typography.md,
    fontWeight: typography.weights.semibold,
  },
  statusDescription: {
    color: colors.textSecondary,
    fontSize: typography.sm,
    marginTop: spacing.xs,
  },
  buttonContainer: {
    marginTop: spacing.sm,
    gap: spacing.md,
  },
  primaryButton: {
    minHeight: 50,
    backgroundColor: colors.primary,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: typography.md,
    fontWeight: typography.weights.semibold,
  },
  disabledButton: {
    opacity: 0.65,
  },
  cancelButton: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  cancelButtonText: {
    color: colors.textSecondary,
    fontSize: typography.md,
    fontWeight: typography.weights.semibold,
  },
  errorBanner: {
    backgroundColor: colors.dangerLight,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorBannerText: {
    color: colors.danger,
    fontSize: typography.sm,
  },
});
