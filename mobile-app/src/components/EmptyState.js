import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { palette, spacing } from '../theme';

const EmptyState = ({ icon = 'leaf-outline', title = 'Không có dữ liệu', subtitle }) => {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={46} color={palette.subtext} />
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: spacing.lg,
  },
  title: {
    marginTop: spacing.sm,
    fontSize: 16,
    fontWeight: '600',
    color: palette.text,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: palette.subtext,
    textAlign: 'center',
  },
});

export default EmptyState;
