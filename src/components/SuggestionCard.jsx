import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '../constants/theme';

/**
 * One suggested movie/series in the grid: poster, title, year · genre,
 * rating (series) and a quick "+ Watchlist" button.
 */
export default function SuggestionCard({ item, onPress, onAdd, inWatchlist, adding, canAdd }) {
  const isMovie = item.type === 'movie';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${isMovie ? 'movie' : 'series'}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View>
        <Image source={{ uri: item.poster }} style={styles.poster} resizeMode="cover" />
        <View style={[styles.typeBadge, { backgroundColor: isMovie ? colors.primary : colors.accent }]}>
          <Ionicons name={isMovie ? 'film' : 'tv'} size={11} color={colors.primaryText} />
          <Text style={styles.typeText}>{isMovie ? 'Movie' : 'Series'}</Text>
        </View>
        {item.rating ? (
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={11} color={colors.star} />
            <Text style={styles.ratingText}>{item.rating.toFixed(1)}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {[item.year, item.genre].filter(Boolean).join(' · ')}
        </Text>

        {canAdd ? (
          <Pressable
            onPress={onAdd}
            disabled={inWatchlist || adding}
            accessibilityRole="button"
            accessibilityLabel={inWatchlist ? 'Already in watchlist' : `Add ${item.title} to watchlist`}
            hitSlop={4}
            style={[styles.addButton, inWatchlist && styles.addButtonDone]}
          >
            {adding ? (
              <ActivityIndicator size="small" color={colors.cloud} />
            ) : (
              <>
                <Ionicons
                  name={inWatchlist ? 'checkmark-circle' : 'add-circle-outline'}
                  size={15}
                  color={inWatchlist ? colors.success : colors.cloud}
                />
                <Text style={[styles.addText, inWatchlist && { color: colors.success }]}>
                  {inWatchlist ? 'In watchlist' : 'Watchlist'}
                </Text>
              </>
            )}
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    maxWidth: '50%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pressed: { opacity: 0.8 },
  poster: { width: '100%', aspectRatio: 2 / 3, backgroundColor: colors.surfaceAlt },
  typeBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  typeText: { color: colors.primaryText, fontSize: 10, fontWeight: '800' },
  ratingBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: 'rgba(18,14,31,0.85)',
  },
  ratingText: { color: colors.text, fontSize: 11, fontWeight: '800' },
  body: { padding: spacing.sm, gap: 3, flex: 1 },
  title: { color: colors.text, fontSize: font.small + 1, fontWeight: '800', lineHeight: 18 },
  meta: { color: colors.textMuted, fontSize: font.tiny },
  addButton: {
    marginTop: 'auto',
    paddingTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 28,
  },
  addButtonDone: { opacity: 0.9 },
  addText: { color: colors.cloud, fontSize: font.tiny + 1, fontWeight: '800' },
});
