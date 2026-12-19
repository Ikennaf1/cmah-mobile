import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { canAccess } from '../../utils/authorization';

export default function RequireAccess({
  children,
  roles = [],
  permissions = [],
  requireAllPermissions = false,
}) {
  const user = useAuthStore((state) => state.user);
  const isInitializing = useAuthStore(
    (state) => state.isInitializing
  );

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  if (isInitializing) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#0756B9" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  const allowed = canAccess(user, {
    roles,
    permissions,
    requireAllPermissions,
  });

  if (!allowed) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Access denied</Text>
        <Text style={styles.message}>
          You do not have permission to access this section.
        </Text>
      </View>
    );
  }

  return children;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7FB',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#172B4D',
    marginBottom: 8,
  },

  message: {
    fontSize: 14,
    color: '#667085',
    textAlign: 'center',
  },
});
