import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, font, radius, spacing } from '../constants/theme';

/**
 * Labelled text input that shows its validation error underneath
 * and turns red when the value is invalid.
 */
export default function FormField({ label, error, hint, required, style, ...inputProps }) {
  return (
    <View style={[styles.wrapper, style]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        style={[styles.input, inputProps.multiline && styles.multiline, error && styles.inputError]}
        {...inputProps}
      />
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

/** Small label used above non-text controls (stars, segmented buttons). */
export function FieldLabel({ children, required }) {
  return (
    <Text style={styles.label}>
      {children}
      {required ? <Text style={styles.required}> *</Text> : null}
    </Text>
  );
}

/** Error text used under non-text controls. */
export function FieldError({ children }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: { color: colors.text, fontSize: font.small, fontWeight: '700', marginBottom: spacing.xs },
  required: { color: colors.primary },
  input: {
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    fontSize: font.body,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger, fontSize: font.tiny + 1, marginTop: spacing.xs },
  hint: { color: colors.textMuted, fontSize: font.tiny + 1, marginTop: spacing.xs },
});
