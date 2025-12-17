import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { palette, radius, spacing } from '../theme';

const colors = {
  primary: palette.primary,
  success: palette.success,
  warning: palette.warning,
  danger: palette.danger,
  info: palette.info,
  neutral: palette.subtext,
};

const Badge = ({ label, tone = 'primary' }) => {
  const bg = colors[tone] || colors.primary;
  return (
    <View style={[styles.container, { backgroundColor: bg }]}> 
      <Text style={styles.text}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.lg,
  },
  text: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default Badge;
