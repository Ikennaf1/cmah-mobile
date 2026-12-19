import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import theme from '../../theme';



export default function ScreenContainer({
  children,
  scrollable = false,
  backgroundColor = theme.colors.background,
  padding = theme.spacing.lg,
}) {
  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor },
      ]}
      edges={['top', 'left', 'right']}
    >
      {scrollable ? (
        <ScrollView
          contentContainerStyle={{ padding }}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, padding }}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
