import { useRouter } from 'expo-router';
import { ChevronRight, ShieldCheck } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import LogoutButton from '../../../src/components/auth/LogoutButton';
import PageHeader from '../../../src/components/common/PageHeader';
import ScreenContainer from '../../../src/components/common/ScreenContainer';
import { useAuth } from '../../../src/hooks/useAuth';
import theme, { spacing, typography } from '../../../src/theme';
import colors from '../../../src/theme/colors';

export default function MoreScreen() {

  const router = useRouter();
  const { user } = useAuth();

  const roles = user?.roles ?? [];

  const hasAdminAccess = roles.includes('admin') || roles.includes('super-admin');

  return (
    <ScreenContainer>
      <PageHeader
        title="More"
        subtitle="Account and application settings"
      />

      {/* Admin console */}
      {hasAdminAccess && (
        <Pressable
          style={styles.menuItem}
          onPress={() => router.push('/admin')}
        >
          <View style={styles.menuIcon}>
            <ShieldCheck size={22} color={colors.primary} />
          </View>

          <View style={styles.menuContent}>
            <Text style={styles.menuTitle}>
              Administration
            </Text>

            <Text style={styles.menuDescription}>
              Manage staff registrations and accounts
            </Text>
          </View>

          <ChevronRight size={20} color={colors.textLight} />
        </Pressable>
      )}

      {/* Account info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Account
        </Text>

        {/* Other account options will go here */}

      </View>


      {/* Current user session */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Session
        </Text>

        <LogoutButton />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginTop: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: theme.radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  
  menuIcon: {
    width: 44,
    height: 44,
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
