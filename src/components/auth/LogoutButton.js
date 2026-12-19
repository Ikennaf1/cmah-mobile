import { useRouter } from 'expo-router';
import { LogOut } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import colors from '../../theme/colors';

export default function LogoutButton() {
  const router = useRouter();

  const logout = useAuthStore((state) => state.logout);

  const [loading, setLoading] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      'Sign out',
      'Are you sure you want to sign out of CMAH?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);

            try {
              await logout();
              router.replace('/(auth)/login');
            } catch (error) {
              Alert.alert(
                'Sign out',
                'Your local session has been cleared, but the server could not confirm token revocation.'
              );

              router.replace('/(auth)/login');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <Pressable
      style={styles.button}
      onPress={handleLogout}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color={colors.danger} />
      ) : (
        <>
          <LogOut size={19} color={colors.danger} />

          <Text style={styles.text}>
            Sign out
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },

  text: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.danger,
  },
});
