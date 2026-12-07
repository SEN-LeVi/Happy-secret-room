import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, font, radius, spacing } from '../constants/theme';

const VARIANTS = {
  primary: { bg: colors.primary, fg: colors.primaryText, border: colors.primary },
  cloud: { bg: colors.cloud, fg: '#06202B', border: colors.cloud },
  secondary: { bg: colors.surfaceAlt, fg: colors.text, border: colors.border },
  danger: { bg: 'transparent', fg: colors.danger, border: colors.danger },
  ghost: { bg: 'transparent', fg: colors.textMuted, border: 'transparent' },
};

/**
 * One button component for the whole app.
 * `loading` shows a spinner and blocks double taps while a database call runs.
 */
export default function AppButton({ title, onPress, variant = 'primary', icon, loading, disabled, small, style }) {
  const v = VARIANTS[variant] ?? VARIANTS.primary;
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        small && styles.small,
        { backgroundColor: v.bg, borderColor: v.border },
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} size="small" />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={small ? 15 : 18} color={v.fg} /> : null}
          <Text style={[styles.text, small && styles.smallText, { color: v.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  small: { minHeight: 36, paddingHorizontal: spacing.md, borderRadius: radius.sm },
  text: { fontSize: font.body, fontWeight: '700' },
  smallText: { fontSize: font.small },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
});
