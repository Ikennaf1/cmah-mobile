
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../../theme';

export default function AppHeader({
  title,
  subtitle,
  onBack,
  rightAction,
}) {
  return (
    <SafeAreaView
      edges={['top']}
      style={styles.safeArea}
    >
      <StatusBar style="light" />

      <View style={styles.header}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ChevronLeft
              size={26}
              color={colors.white}
            />
          </Pressable>
        ) : (
          <View style={styles.sidePlaceholder} />
        )}

        <View style={styles.titleContainer}>
          <Text
            style={styles.title}
            numberOfLines={1}
          >
            {title}
          </Text>

          {subtitle ? (
            <Text
              style={styles.subtitle}
              numberOfLines={2}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.rightSide}>
          {rightAction || null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.primary,
  },

  header: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },

  sidePlaceholder: {
    width: 40,
  },

  iconButton: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  titleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },

  title: {
    color: colors.white,
    fontSize: typography.xxl,
    fontWeight: typography.weights.bold,
    textAlign: 'center',
  },

  subtitle: {
    color: colors.white,
    opacity: 0.88,
    fontSize: typography.sm,
    marginTop: spacing.xs,
    textAlign: 'center',
  },

  rightSide: {
    width: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
