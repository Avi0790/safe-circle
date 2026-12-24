import { useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text } from 'react-native';
import { tap } from '@/lib/haptics';
import { colors, spacing, themed } from '@/lib/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  // what happens, for VoiceOver, when the title alone doesn't say
  accessibilityHint?: string;
}

export function Button({ title, onPress, loading, disabled, variant = 'primary', accessibilityHint }: ButtonProps) {
  const isSecondary = variant === 'secondary';
  // springs down a little under your finger and back up, with a light tick
  const scale = useRef(new Animated.Value(1)).current;
  const spring = (to: number) => Animated.spring(scale, { toValue: to, speed: 40, bounciness: to === 1 ? 8 : 0, useNativeDriver: true }).start();
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      onPressIn={() => spring(0.97)}
      onPressOut={() => spring(1)}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        isSecondary ? styles.secondary : styles.primary,
        (disabled || loading) && styles.disabled,
        pressed && !disabled && !loading && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isSecondary ? colors.accent : '#fff'} />
      ) : (
        <Text style={isSecondary ? styles.secondaryText : styles.primaryText}>{title}</Text>
      )}
    </Pressable>
    </Animated.View>
  );
}

const styles = themed(() => StyleSheet.create({
  base: {
    borderRadius: 12,
    paddingVertical: spacing.md - 1,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.accentFill,
  },
  secondary: {
    backgroundColor: colors.chip,
  },
  pressed: {
    opacity: 0.92,
  },
  disabled: {
    opacity: 0.5,
  },
  primaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryText: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '700',
  },
}));
