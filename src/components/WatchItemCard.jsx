import { Ionicons } from '@expo/vector-icons';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '../constants/theme';
import Card from './Card';

const PRIORITY_COLORS = {
  High: colors.danger,
  Medium: colors.warning,
  Low: colors.success,
};

/** Displays one Firestore watchlist document with Edit/Delete actions. */
export default function WatchItemCard({ item, actions, highlighted }) {
  const priorityColor = PRIORITY_COLORS[item.priority] ?? colors.textMuted;

  return (
    <Card style={styles.card} highlight={highlighted ? colors.cloud : undefined}>
      <View style={styles.top}>
        <View style={styles.icon}>
          <Ionicons name="bookmark" size={18} color={colors.cloud} />
        </View>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.sub}>
            {item.genre} · {item.platform}
          </Text>
        </View>
        <View style={[styles.priority, { borderColor: priorityColor }]}>
          <Text style={[styles.priorityText, { color: priorityColor }]}>{item.priority}</Text>
        </View>
      </View>

      {item.reason ? <Text style={styles.reason}>{item.reason}</Text> : null}

      <Text style={styles.docId} numberOfLines={1}>
        Doc ID: {item.id}
      </Text>

      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: 'rgba(79,195,247,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  title: { color: colors.text, fontSize: font.body + 1, fontWeight: '800' },
  sub: { color: colors.textMuted, fontSize: font.small, marginTop: 2 },
  priority: { borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  priorityText: { fontSize: font.tiny, fontWeight: '800' },
  reason: { color: colors.text, opacity: 0.85, marginTop: spacing.sm, lineHeight: 20 },
  docId: { color: colors.textMuted, fontSize: font.tiny, marginTop: spacing.sm, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
});
