import { StyleSheet, Text, View } from 'react-native';
import LogoutButton from '../../../src/components/auth/LogoutButton';
import PageHeader from '../../../src/components/common/PageHeader';
import ScreenContainer from '../../../src/components/common/ScreenContainer';
import colors from '../../../src/theme/colors';

export default function MoreScreen() {
  return (
    <ScreenContainer>
      <PageHeader
        title="More"
        subtitle="Account and application settings"
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Account
        </Text>

        {/* Other account options will go here */}

      </View>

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
});
