import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter } from 'expo-router';
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { z } from 'zod';
import { useAuthStore } from '../../src/store/authStore';
import { colors, spacing, typography } from '../../src/theme';

const COLORS = {
  primary: '#0756B9',
  primaryDark: '#06418C',
  primaryLight: '#E8F1FC',
  secondary: '#16A085',
  background: '#F4F7FB',
  surface: '#FFFFFF',
  text: '#172B4D',
  textSecondary: '#667085',
  border: '#E4EAF1',
  danger: '#D92D20',
  dangerLight: '#FEF3F2',
};

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Enter a valid email address.'),

  password: z
    .string()
    .min(1, 'Password is required.'),
});

export default function LoginScreen() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');

    try {
      await login({
        email: values.email.trim(),
        password: values.password,
      });

      router.replace('/(app)/(tabs)');
    } catch (error) {
      const status = error.response?.status;
      const responseData = error.response?.data;

      // Laravel validation errors
      if (status === 422 && responseData?.errors) {
        const validationErrors = responseData.errors;

        if (validationErrors.email?.[0]) {
          setError('email', {
            type: 'server',
            message: validationErrors.email[0],
          });
        }

        if (validationErrors.password?.[0]) {
          setError('password', {
            type: 'server',
            message: validationErrors.password[0],
          });
        }

        setServerError(
          responseData.message || 'Please check your login details.'
        );

        return;
      }

      if (status === 401) {
        setServerError('Incorrect email address or password.');
        return;
      }

      if (!error.response) {
        setServerError(
          'Unable to connect to the server. Check your internet connection and try again.'
        );
        return;
      }

      setServerError(
        responseData?.message ||
        'Something went wrong. Please try again.'
      );
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Branding */}
          <View style={styles.brandSection}>
            <View style={styles.logoContainer}>
              <ShieldCheck
                size={34}
                color={COLORS.surface}
                strokeWidth={2}
              />
            </View>

            <Text style={styles.brandName}>CMAH</Text>
            <Text style={styles.brandSubtitle}>
              Christabel Maternity and Aged Home
            </Text>
          </View>

          {/* Login heading */}
          <View style={styles.headingSection}>
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.description}>
              Sign in with your staff account to continue.
            </Text>
          </View>

          {/* Server error */}
          {serverError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>
                {serverError}
              </Text>
            </View>
          ) : null}

          {/* Email */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Email address</Text>

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <View
                  style={[
                    styles.inputContainer,
                    errors.email && styles.inputError,
                  ]}
                >
                  <Mail
                    size={19}
                    color={COLORS.textSecondary}
                  />

                  <TextInput
                    style={styles.input}
                    placeholder="Enter your email address"
                    placeholderTextColor="#98A2B3"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    returnKeyType="next"
                    editable={!isSubmitting}
                  />
                </View>
              )}
            />

            {errors.email ? (
              <Text style={styles.fieldError}>
                {errors.email.message}
              </Text>
            ) : null}
          </View>

          {/* Password */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Password</Text>

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <View
                  style={[
                    styles.inputContainer,
                    errors.password && styles.inputError,
                  ]}
                >
                  <LockKeyhole
                    size={19}
                    color={COLORS.textSecondary}
                  />

                  <TextInput
                    style={styles.input}
                    placeholder="Enter your password"
                    placeholderTextColor="#98A2B3"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    secureTextEntry={!passwordVisible}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="current-password"
                    textContentType="password"
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit(onSubmit)}
                    editable={!isSubmitting}
                  />

                  <Pressable
                    onPress={() =>
                      setPasswordVisible((visible) => !visible)
                    }
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={
                      passwordVisible ? 'Hide password' : 'Show password'
                    }
                  >
                    {passwordVisible ? (
                      <EyeOff
                        size={20}
                        color={COLORS.textSecondary}
                      />
                    ) : (
                      <Eye
                        size={20}
                        color={COLORS.textSecondary}
                      />
                    )}
                  </Pressable>
                </View>
              )}
            />

            {errors.password ? (
              <Text style={styles.fieldError}>
                {errors.password.message}
              </Text>
            ) : null}
          </View>

          {/* Forgot password */}
          <Pressable
            style={styles.forgotPassword}
            onPress={() => router.push('/(auth)/forgot-password')}
            disabled={isSubmitting}
          >
            <Text style={styles.forgotPasswordText}>
              Forgot password?
            </Text>
          </Pressable>
          
          {/* Submit */}
          <Pressable
            style={[
              styles.loginButton,
              isSubmitting && styles.loginButtonDisabled,
            ]}
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color={COLORS.surface} />
            ) : (
              <Text style={styles.loginButtonText}>
                Sign in
              </Text>
            )}
          </Pressable>

          {/* Register account */}
          <View style={styles.registerRow}>
            <Text style={styles.registerText}>
              Don't have an account?
            </Text>

            <Link href="/(auth)/register" asChild>
              <Pressable>
                <Text style={styles.registerLink}>
                  Create an account
                </Text>
              </Pressable>
            </Link>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Authorized hospital personnel only.
            </Text>

            <Text style={styles.versionText}>
              CMAH · Staff Portal
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },

  container: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 26,
    paddingVertical: 36,
  },

  brandSection: {
    alignItems: 'center',
    marginBottom: 42,
  },

  logoContainer: {
    width: 66,
    height: 66,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },

  brandName: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.primaryDark,
    letterSpacing: 1.5,
  },

  brandSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },

  headingSection: {
    marginBottom: 27,
  },

  heading: {
    fontSize: 27,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },

  description: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 21,
  },

  errorBanner: {
    backgroundColor: COLORS.dangerLight,
    borderRadius: 10,
    padding: 13,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FECDCA',
  },

  errorBannerText: {
    color: COLORS.danger,
    fontSize: 13,
    lineHeight: 19,
  },

  fieldContainer: {
    marginBottom: 20,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 9,
  },

  inputContainer: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 15,
    gap: 11,
  },

  input: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: COLORS.text,
  },

  inputError: {
    borderColor: COLORS.danger,
  },

  fieldError: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: 6,
  },

  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
  
  registerText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },
  
  registerLink: {
    color: colors.primary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },

  forgotPassword: {
    alignSelf: 'flex-end',
    marginTop: -3,
    marginBottom: 25,
  },

  forgotPasswordText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '600',
  },

  loginButton: {
    height: 54,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loginButtonDisabled: {
    opacity: 0.7,
  },

  loginButtonText: {
    color: COLORS.surface,
    fontSize: 15,
    fontWeight: '700',
  },

  footer: {
    alignItems: 'center',
    marginTop: 45,
  },

  footerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },

  versionText: {
    fontSize: 11,
    color: '#98A2B3',
    marginTop: 8,
  },
});
