import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { palette, radius, spacing, shadow } from '../theme';

const SurfaceCard = ({ children, style, onPress, disabled }) => {
  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.card, style, disabled && styles.disabled]}
        activeOpacity={0.8}
        onPress={onPress}
        disabled={disabled}
      >
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.card,
  },
  disabled: {
    opacity: 0.6,
  },
});

export default SurfaceCard;
