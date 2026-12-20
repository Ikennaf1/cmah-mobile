import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronRight, UserCheck, Users } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import theme, { colors, spacing, typography } from '../../../src/theme';


export default function AdminDashboard() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Pressable
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <ArrowLeft size={20} color={colors.text} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      <Text style={styles.title}>Administration</Text>

      <Text style={styles.subtitle}>
        Manage staff accounts and registration requests.
      </Text>

      {/* View Users and Edit Roles */}
      <Pressable
        // style={styles.menuCard}
        style={styles.menuItem}
        onPress={() => router.push('/admin/staff')}
      >
        {/* <View style={styles.menuIcon}> */}
        <View style={styles.iconContainer}>
          <Users size={24} color={colors.primary} />
        </View>

        <View style={styles.menuContent}>
          <Text style={styles.menuTitle}>Staff Management</Text>
          <Text style={styles.menuDescription}>
            View staff accounts, change roles and manage access.
          </Text>
        </View>

        <ChevronRight size={20} color={colors.textLight} />
      </Pressable>

      {/* Pending Registrations */}
      <Pressable
        style={styles.menuItem}
        onPress={() => router.push('/admin/registrations')}
      >
        <View style={styles.iconContainer}>
          <UserCheck size={24} color={colors.primary} />
        </View>

        <View style={styles.menuContent}>
          <Text style={styles.menuTitle}>
            Pending registrations
          </Text>

          <Text style={styles.menuDescription}>
            Review and approve new staff accounts.
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },

  backText: {
    color: colors.text,
    fontSize: typography.sizes.md,
  },

  title: {
    color: colors.text,
    fontSize: typography.sizes.heading,
    fontWeight: typography.weights.bold,
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },

  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: theme.radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },

  menuContent: {
    flex: 1,
  },

  menuTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
  },

  menuDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: spacing.xs,
  },
});
