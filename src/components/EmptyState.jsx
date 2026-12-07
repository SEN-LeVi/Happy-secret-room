import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font, spacing } from '../constants/theme';

/** Friendly placeholder shown when a list has no records yet. */
export default function EmptyState({ icon = 'sparkles-outline', title, message, children }) {
  return (
    <View style={styles.wrapper}>
      <Ionicons name={icon} size={46} color={colors.accent} />
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.xl, gap: spacing.sm },
  title: { color: colors.text, fontSize: font.heading, fontWeight: '800', textAlign: 'center' },
  message: { color: colors.textMuted, fontSize: font.body, textAlign: 'center', lineHeight: 21 },
});
