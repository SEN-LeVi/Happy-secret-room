import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '../constants/theme';

/**
 * A row of choice "chips". Used instead of free text for fixed values
 * (movie/episode, platform, priority) so the user cannot type an invalid value.
 */
export default function SegmentedControl({ options, value, onChange, accent = colors.primary, hasError, wrap }) {
  return (
    <View style={[styles.row, wrap && styles.wrap]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[
              styles.chip,
              !wrap && styles.flex,
              hasError && !value && styles.chipError,
              selected && { backgroundColor: accent, borderColor: accent },
            ]}
          >
            {option.icon ? (
              <Ionicons name={option.icon} size={16} color={selected ? colors.primaryText : colors.textMuted} />
            ) : null}
            <Text style={[styles.text, selected && styles.textSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  wrap: { flexWrap: 'wrap' },
  flex: { flex: 1 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  chipError: { borderColor: colors.danger },
  text: { color: colors.textMuted, fontWeight: '700', fontSize: font.small },
  textSelected: { color: colors.primaryText },
});
