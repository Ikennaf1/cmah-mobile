import { Redirect, Stack } from 'expo-router';
import React from 'react';
import { useAuth } from '../../../src/hooks/useAuth';


export default function AdminLayout() {
  const {
    user,
    isAuthenticated,
    isInitializing,
  } = useAuth();

  // Wait until the authentication state has been restored.
  if (isInitializing) {
    return null;
  }

  // Unauthenticated users must sign in first.
  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  const roles = user?.roles ?? [];

  const hasAdminAccess =
    roles.includes('admin') ||
    roles.includes('super-admin');

  // Keep ordinary staff outside the admin area.
  if (!hasAdminAccess) {
    return <Redirect href="/(app)/(tabs)/more" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    />
  );
}
