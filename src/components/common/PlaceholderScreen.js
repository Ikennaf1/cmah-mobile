import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import theme from '../../theme';
import ScreenContainer from './ScreenContainer';

export default function PlaceholderScreen({
  title,
  description,
}) {
  return (
    <ScreenContainer>
      <View style={styles.container}>

        <Text style={styles.title}>
          {title}
        </Text>

        <Text style={styles.description}>
          {description}
        </Text>

      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  title: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.text,
  },

  description: {
    marginTop: 8,
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});
