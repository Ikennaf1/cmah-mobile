import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../src/hooks/useAuth';
import theme, { colors, spacing, typography } from '../../src/theme';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name.'),
    email: z
      .string()
      .trim()
      .email('Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Za-z]/, 'Password must contain a letter.')
      .regex(/[0-9]/, 'Password must contain a number.'),
    password_confirmation: z.string(),
  })
  .refine(
    (data) => data.password === data.password_confirmation,
    {
      message: 'Passwords do not match.',
      path: ['password_confirmation'],
    }
  );

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();

  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [formError, setFormError] = useState('');
  const [registered, setRegistered] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      password_confirmation: '',
    },
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    setFormError('');

    try {
      await register(values);
      setRegistered(true);
    } catch (error) {
      const response = error.response?.data;
      const validationErrors = response?.errors;

      if (validationErrors) {
        Object.entries(validationErrors).forEach(([field, messages]) => {
          if (
            ['name', 'email', 'password', 'password_confirmation'].includes(field)
          ) {
            setError(field, {
              type: 'server',
              message: Array.isArray(messages)
                ? messages[0]
                : String(messages),
            });
          }
        });
      }

      setFormError(
        response?.message ||
          'Registration failed. Please check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderInput = ({
    name,
    label,
    placeholder,
    secureTextEntry = false,
    showToggle = false,
    visible = false,
    onToggle,
    keyboardType = 'default',
    autoCapitalize = 'none',
  }) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value } }) => (
          <View
            style={[
              styles.inputWrapper,
              errors[name] && styles.inputError,
            ]}
          >
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder={placeholder}
              placeholderTextColor={colors.textLight}
              secureTextEntry={secureTextEntry && !visible}
              keyboardType={keyboardType}
              autoCapitalize={autoCapitalize}
              autoCorrect={false}
              editable={!submitting}
            />

            {showToggle && (
              <Pressable
                onPress={onToggle}
                hitSlop={10}
                disabled={submitting}
              >
                <Text style={styles.toggleText}>
                  {visible ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            )}
          </View>
        )}
      />

      {errors[name]?.message && (
        <Text style={styles.errorText}>
          {errors[name].message}
        </Text>
      )}
    </View>
  );

  if (registered) {
    return (
      <View style={styles.successContainer}>
        <View style={styles.successIcon}>
          <Text style={styles.successIconText}>✓</Text>
        </View>

        <Text style={styles.successTitle}>
          Registration submitted!
        </Text>

        <Text style={styles.successDescription}>
          Your staff account has been created successfully and is awaiting
          administrator approval.
        </Text>

        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>
            What happens next?
          </Text>
          <Text style={styles.noticeText}>
            An administrator will review your registration and assign your
            appropriate staff role. You can log in once your account has
            been approved.
          </Text>
        </View>

        <Pressable
          style={styles.primaryButton}
          onPress={() => router.replace('/(auth)/login')}
        >
          <Text style={styles.primaryButtonText}>
            Go to login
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
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>C</Text>
          </View>

          <Text style={styles.heading}>
            Create your account
          </Text>

          <Text style={styles.subtitle}>
            Register as a staff member to access the CMAH management
            application.
          </Text>
        </View>

        <View style={styles.form}>
          {formError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>
                {formError}
              </Text>
            </View>
          ) : null}

          {renderInput({
            name: 'name',
            label: 'Full name',
            placeholder: 'Enter your full name',
            autoCapitalize: 'words',
          })}

          {renderInput({
            name: 'email',
            label: 'Email address',
            placeholder: 'Enter your email address',
            keyboardType: 'email-address',
          })}

          {renderInput({
            name: 'password',
            label: 'Password',
            placeholder: 'Create a password',
            secureTextEntry: true,
            showToggle: true,
            visible: showPassword,
            onToggle: () => setShowPassword((prev) => !prev),
          })}

          {renderInput({
            name: 'password_confirmation',
            label: 'Confirm password',
            placeholder: 'Enter your password again',
            secureTextEntry: true,
            showToggle: true,
            visible: showConfirmation,
            onToggle: () =>
              setShowConfirmation((prev) => !prev),
          })}

          <View style={styles.approvalNotice}>
            <Text style={styles.approvalTitle}>
              Administrator approval required
            </Text>
            <Text style={styles.approvalDescription}>
              Your account will remain pending until an administrator
              reviews your registration and assigns your staff role.
            </Text>
          </View>

          <Pressable
            style={[
              styles.primaryButton,
              submitting && styles.disabledButton,
            ]}
            onPress={handleSubmit(onSubmit)}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>
                Create account
              </Text>
            )}
          </Pressable>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>
              Already have an account?
            </Text>

            <Link href="/(auth)/login" asChild>
              <Pressable>
                <Text style={styles.loginLink}>Sign in</Text>
              </Pressable>
            </Link>
          </View>
        </View>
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
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxxl,
  },

  header: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },

  logo: {
    width: 58,
    height: 58,
    borderRadius: theme.radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },

  logoText: {
    color: colors.white,
    fontSize: typography.sizes.heading,
    fontWeight: typography.weights.bold,
  },

  heading: {
    color: colors.text,
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 320,
  },

  form: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },

  field: {
    marginBottom: spacing.lg,
  },

  label: {
    color: colors.text,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.sm,
  },

  inputWrapper: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },

  input: {
    flex: 1,
    color: colors.text,
    fontSize: typography.sizes.md,
    paddingVertical: spacing.md,
  },

  inputError: {
    borderColor: colors.danger,
  },

  toggleText: {
    color: colors.primary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    paddingLeft: spacing.sm,
  },

  errorText: {
    color: colors.danger,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
  },

  errorBanner: {
    backgroundColor: colors.dangerLight,
    borderRadius: theme.radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },

  errorBannerText: {
    color: colors.danger,
    fontSize: typography.sizes.sm,
    lineHeight: 19,
  },

  approvalNotice: {
    backgroundColor: colors.infoLight,
    borderRadius: theme.radius.md,
    padding: spacing.md,
    marginBottom: spacing.xl,
  },

  approvalTitle: {
    color: colors.primary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.xs,
  },

  approvalDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    lineHeight: 20,
  },

  primaryButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },

  primaryButtonText: {
    color: colors.white,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
  },

  disabledButton: {
    opacity: 0.65,
  },

  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
    gap: spacing.xs,
  },

  loginText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },

  loginLink: {
    color: colors.primary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },

  successContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: spacing.xl,
  },

  successIcon: {
    width: 68,
    height: 68,
    borderRadius: theme.radius.round,
    backgroundColor: colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: spacing.xl,
  },

  successIconText: {
    color: colors.success,
    fontSize: typography.sizes.heading,
    fontWeight: typography.weights.bold,
  },

  successTitle: {
    color: colors.text,
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    textAlign: 'center',
    marginBottom: spacing.md,
  },

  successDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    lineHeight: 23,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },

  notice: {
    backgroundColor: colors.infoLight,
    borderRadius: theme.radius.md,
    padding: spacing.lg,
    marginBottom: spacing.xxl,
  },

  noticeTitle: {
    color: colors.primary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.sm,
  },

  noticeText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    lineHeight: 21,
  },
});
