import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../constants/theme';

/** Rounded surface used for lists, forms and dashboard tiles. */
export default function Card({ children, style, highlight }) {
  return <View style={[styles.card, highlight && { borderColor: highlight }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
});
