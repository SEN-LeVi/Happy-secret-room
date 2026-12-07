import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '../constants/theme';
import Card from './Card';

/** Dashboard tile: big number + label + small explanation of how it is calculated. */
export default function StatCard({ icon, color = colors.primary, value, label, detail, children }) {
  return (
    <Card style={styles.card}>
      <View style={[styles.icon, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.value, { color }]} adjustsFontSizeToFit numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.label}>{label}</Text>
      {children}
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, padding: spacing.md },
  icon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  value: { fontSize: 34, fontWeight: '900' },
  label: { color: colors.text, fontSize: font.small, fontWeight: '700', marginBottom: spacing.xs },
  detail: { color: colors.textMuted, fontSize: font.tiny, marginTop: spacing.xs, lineHeight: 15 },
});
