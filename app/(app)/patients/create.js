import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { CalendarDays } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AppHeader from '../../../src/components/layout/AppHeader';
import { useCreatePatient } from '../../../src/hooks/usePatients';
import { colors, spacing, typography } from '../../../src/theme';


const GENDERS = ['male', 'female', 'other', 'unknown'];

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
  country: 'Nigeria',
  active: true,
};

const formatDateForApi = date => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const formatDateForDisplay = date => {
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  error,
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        style={[
          styles.input,
          error && styles.inputError,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textLight}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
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
        <Text style={styles.sectionDescription}>
          {description}
        </Text>
      ) : null}
    </View>
  );
}

export default function CreatePatientScreen() {
  const [form, setForm] = useState(initialForm);
  const [birthDate, setBirthDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState({});

  const createPatient = useCreatePatient();

  const updateField = (field, value) => {
    setForm(current => ({
      ...current,
      [field]: value,
    }));

    if (errors[field]) {
      setErrors(current => ({
        ...current,
        [field]: null,
      }));
    }
  };

  const validateForm = () => {
    const nextErrors = {};

    if (
      !form.firstName.trim() &&
      !form.lastName.trim()
    ) {
      nextErrors.name =
        'Enter at least a first name or family name.';
    }

    if (birthDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const selectedDate = new Date(birthDate);
      selectedDate.setHours(0, 0, 0, 0);

      if (selectedDate > today) {
        nextErrors.birthDate =
          'Date of birth cannot be in the future.';
      }
    }

    if (form.email.trim()) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(form.email.trim())) {
        nextErrors.email = 'Enter a valid email address.';
      }
    }

    if (
      form.gender &&
      !GENDERS.includes(form.gender)
    ) {
      nextErrors.gender = 'Select a valid gender.';
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const buildPatientResource = () => {
    const patient = {
      resourceType: 'Patient',
      active: form.active,
    };

    const given = [
      form.firstName.trim(),
      form.middleName.trim(),
    ].filter(Boolean);

    if (given.length || form.lastName.trim()) {
      patient.name = [
        {
          use: 'official',
          ...(form.lastName.trim()
            ? { family: form.lastName.trim() }
            : {}),
          ...(given.length ? { given } : {}),
        },
      ];
    }

    if (form.gender) {
      patient.gender = form.gender;
    }

    if (birthDate) {
      patient.birthDate = formatDateForApi(birthDate);
    }

    const telecom = [];

    if (form.phone.trim()) {
      telecom.push({
        system: 'phone',
        value: form.phone.trim(),
        use: 'mobile',
      });
    }

    if (form.email.trim()) {
      telecom.push({
        system: 'email',
        value: form.email.trim(),
      });
    }

    if (telecom.length) {
      patient.telecom = telecom;
    }

    const address = {
      ...(form.address.trim()
        ? { line: [form.address.trim()] }
        : {}),
      ...(form.city.trim()
        ? { city: form.city.trim() }
        : {}),
      ...(form.state.trim()
        ? { state: form.state.trim() }
        : {}),
      ...(form.postalCode.trim()
        ? { postalCode: form.postalCode.trim() }
        : {}),
      ...(form.country.trim()
        ? { country: form.country.trim() }
        : {}),
    };

    if (Object.keys(address).length) {
      patient.address = [address];
    }

    return patient;
  };

  const handleSubmit = () => {
    if (!validateForm()) {
      return;
    }

    const patient = buildPatientResource();

    createPatient.mutate(patient, {
      onSuccess: () => {
        router.replace('/(app)/(tabs)/patients');
      },

      onError: error => {
        const responseErrors =
          error?.response?.data?.errors;

        if (responseErrors) {
          const mappedErrors = {};

          Object.entries(responseErrors).forEach(
            ([key, messages]) => {
              mappedErrors[key] = Array.isArray(messages)
                ? messages[0]
                : String(messages);
            }
          );

          setErrors(current => ({
            ...current,
            ...mappedErrors,
          }));
        }
      },
    });
  };

  const serverError =
    createPatient.error?.response?.data?.message;

  return (
    <View style={styles.container}>
      <AppHeader
        title="Add Patient"
        subtitle="Register a new patient record"
        onBack={() => router.back()}
      />

      <KeyboardAvoidingView
        style={styles.formContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.intro}>
            <Text style={styles.heading}>
              Patient information
            </Text>

            <Text style={styles.introDescription}>
              Enter the patient's information below.
              You can add more information later.
            </Text>
          </View>

          {serverError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>
                {serverError}
              </Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <SectionTitle
              title="Personal information"
              description="Basic patient identification details."
            />

            <FormInput
              label="First name"
              value={form.firstName}
              onChangeText={value => updateField('firstName', value)}
              placeholder="Enter first name"
            />

            <FormInput
              label="Middle name"
              value={form.middleName}
              onChangeText={value => updateField('middleName', value)}
              placeholder="Enter middle name (optional)"
            />

            <FormInput
              label="Family name"
              value={form.lastName}
              onChangeText={value => updateField('lastName', value)}
              placeholder="Enter family name"
            />

            {errors.name ? (
              <Text style={styles.errorText}>
                {errors.name}
              </Text>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.label}>Gender</Text>

              <View style={styles.genderOptions}>
                {GENDERS.map(gender => {
                  const selected = form.gender === gender;

                  return (
                    <Pressable
                      key={gender}
                      onPress={() =>
                        updateField('gender', selected ? '' : gender)
                      }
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
                        {gender.charAt(0).toUpperCase() + gender.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {errors.gender ? (
                <Text style={styles.errorText}>
                  {errors.gender}
                </Text>
              ) : null}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Date of birth</Text>

              <Pressable
                style={[
                  styles.dateInput,
                  errors.birthDate && styles.inputError,
                ]}
                onPress={() => setShowDatePicker(true)}
              >
                <Text
                  style={[
                    styles.dateInputText,
                    !birthDate && styles.datePlaceholder,
                  ]}
                >
                  {birthDate
                    ? formatDateForDisplay(birthDate)
                    : 'Select date of birth'}
                </Text>

                <CalendarDays
                  size={21}
                  color={colors.primary}
                />
              </Pressable>

              {errors.birthDate ? (
                <Text style={styles.errorText}>
                  {errors.birthDate}
                </Text>
              ) : null}
            </View>

            {showDatePicker && (
              <DateTimePicker
                value={birthDate || new Date()}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
                minimumDate={new Date(1900, 0, 1)}
                maximumDate={new Date()}
                onChange={(event, selectedDate) => {
                  if (Platform.OS === 'android') {
                    setShowDatePicker(false);
                  }

                  if (event.type === 'set' && selectedDate) {
                    setBirthDate(selectedDate);

                    setErrors(current => ({
                      ...current,
                      birthDate: null,
                    }));
                  }

                  if (event.type === 'dismissed') {
                    setShowDatePicker(false);
                  }
                }}
              />
            )}

            {Platform.OS === 'ios' && showDatePicker && (
              <Pressable
                style={styles.dateDoneButton}
                onPress={() => setShowDatePicker(false)}
              >
                <Text style={styles.dateDoneText}>Done</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.card}>
            <SectionTitle
              title="Contact information"
              description="How the patient can be contacted."
            />

            <FormInput
              label="Phone number"
              value={form.phone}
              onChangeText={value => updateField('phone', value)}
              placeholder="e.g. +2348012345678"
              keyboardType="phone-pad"
            />

            <FormInput
              label="Email address"
              value={form.email}
              onChangeText={value => updateField('email', value)}
              placeholder="patient@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
            />
          </View>

          <View style={styles.card}>
            <SectionTitle
              title="Address"
              description="The patient's residential address."
            />

            <FormInput
              label="Street address"
              value={form.address}
              onChangeText={value => updateField('address', value)}
              placeholder="Street and house number"
            />

            <FormInput
              label="City"
              value={form.city}
              onChangeText={value => updateField('city', value)}
              placeholder="City"
            />

            <FormInput
              label="State"
              value={form.state}
              onChangeText={value => updateField('state', value)}
              placeholder="State"
            />

            <FormInput
              label="Postal code"
              value={form.postalCode}
              onChangeText={value => updateField('postalCode', value)}
              placeholder="Postal code"
              keyboardType="numeric"
            />

            <FormInput
              label="Country"
              value={form.country}
              onChangeText={value => updateField('country', value)}
              placeholder="Country"
            />
          </View>

          <View style={styles.card}>
            <SectionTitle
              title="Patient status"
              description="Inactive patients can remain in the records."
            />

            <Pressable
              style={styles.statusRow}
              onPress={() => updateField('active', !form.active)}
            >
              <View style={styles.statusCopy}>
                <Text style={styles.statusTitle}>
                  Active patient
                </Text>

                <Text style={styles.statusDescription}>
                  {form.active
                    ? 'This patient is currently active.'
                    : 'This patient is currently inactive.'}
                </Text>
              </View>

              <View
                style={[
                  styles.toggle,
                  form.active && styles.toggleActive,
                ]}
              >
                <View
                  style={[
                    styles.toggleThumb,
                    form.active && styles.toggleThumbActive,
                  ]}
                />
              </View>
            </Pressable>
          </View>

          <Pressable
            style={[
              styles.submitButton,
              createPatient.isPending && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={createPatient.isPending}
          >
            {createPatient.isPending ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={styles.submitButtonText}>
                Save patient
              </Text>
            )}
          </Pressable>

          <Pressable
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={createPatient.isPending}
          >
            <Text style={styles.cancelButtonText}>
              Cancel
            </Text>
          </Pressable>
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

  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },

  intro: {
    marginBottom: spacing.lg,
  },

  heading: {
    fontSize: typography.xxl,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },

  introDescription: {
    fontSize: typography.md,
    lineHeight: 21,
    color: colors.textSecondary,
  },

  card: {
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
    fontSize: typography.lg,
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },

  sectionDescription: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    lineHeight: 19,
  },

  field: {
    marginBottom: spacing.md,
  },

  label: {
    fontSize: typography.sm,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.xs,
  },

  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingHorizontal: spacing.md,
    fontSize: typography.md,
    color: colors.text,
    backgroundColor: colors.surface,
  },

  inputError: {
    borderColor: colors.danger,
  },

  errorText: {
    color: colors.danger,
    fontSize: typography.xs,
    marginTop: spacing.xs,
  },

  genderOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  genderOption: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },

  genderOptionSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },

  genderText: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },

  genderTextSelected: {
    color: colors.primary,
    fontWeight: typography.weights.semibold,
  },

  dateInput: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
  },

  dateInputText: {
    fontSize: typography.md,
    color: colors.text,
  },

  datePlaceholder: {
    color: colors.textLight,
  },

  dateDoneButton: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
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

  statusCopy: {
    flex: 1,
    marginRight: spacing.md,
  },

  statusTitle: {
    fontSize: typography.md,
    fontWeight: typography.weights.semibold,
    color: colors.text,
  },

  statusDescription: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  toggle: {
    width: 46,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.border,
    padding: 3,
    justifyContent: 'center',
  },

  toggleActive: {
    backgroundColor: colors.primary,
  },

  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },

  toggleThumbActive: {
    alignSelf: 'flex-end',
  },

  submitButton: {
    minHeight: 50,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },

  submitButtonDisabled: {
    opacity: 0.65,
  },

  submitButtonText: {
    color: colors.surface,
    fontSize: typography.md,
    fontWeight: typography.weights.bold,
  },

  cancelButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },

  cancelButtonText: {
    color: colors.textSecondary,
    fontSize: typography.md,
    fontWeight: typography.weights.semibold,
  },

  errorBanner: {
    backgroundColor: colors.dangerLight,
    borderRadius: 9,
    padding: spacing.md,
    marginBottom: spacing.md,
  },

  errorBannerText: {
    color: colors.danger,
    fontSize: typography.sm,
  },
});
