import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '../constants/theme';
import { episodeCode, formatDisplayDate } from '../utils/date';
import Card from './Card';
import StarRating from './StarRating';

/**
 * Displays one SQLite favorite row.
 * `actions` is optional: the Manage tab passes Edit/Delete buttons,
 * the My Favorites tab shows the card read-only.
 */
export default function FavoriteCard({ item, actions, highlighted }) {
  const isEpisode = item.type === 'episode';

  return (
    <Card style={styles.card} highlight={highlighted ? colors.primary : undefined}>
      <View style={styles.top}>
        <View style={[styles.typeIcon, isEpisode && styles.typeIconEpisode]}>
          <Ionicons name={isEpisode ? 'tv' : 'film'} size={20} color={isEpisode ? colors.accent : colors.primary} />
        </View>

        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          {isEpisode ? (
            <Text style={styles.sub} numberOfLines={1}>
              {item.show_name} · {episodeCode(item.season, item.episode_number)}
            </Text>
          ) : (
            <Text style={styles.sub}>Movie</Text>
          )}
        </View>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>#{item.id}</Text>
        </View>
      </View>

      <View style={styles.meta}>
        <StarRating value={item.rating} size={16} />
        <View style={styles.date}>
          <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
          <Text style={styles.dateText}>{formatDisplayDate(item.watched_on)}</Text>
        </View>
      </View>

      {item.note ? <Text style={styles.note}>“{item.note}”</Text> : null}

      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  typeIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: 'rgba(245,185,66,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeIconEpisode: { backgroundColor: 'rgba(155,123,255,0.15)' },
  info: { flex: 1 },
  title: { color: colors.text, fontSize: font.body + 1, fontWeight: '800' },
  sub: { color: colors.textMuted, fontSize: font.small, marginTop: 2 },
  badge: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  badgeText: { color: colors.textMuted, fontSize: font.tiny, fontWeight: '700' },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  date: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dateText: { color: colors.textMuted, fontSize: font.small },
  note: { color: colors.text, opacity: 0.85, fontStyle: 'italic', marginTop: spacing.sm, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
});
