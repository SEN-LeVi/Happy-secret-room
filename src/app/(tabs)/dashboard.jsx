/**
 * TAB 4 — DASHBOARD
 *
 * Part 1: two statistics calculated from the SQLite favorites table
 *   1) Total favorites   = COUNT(*)      (+ movies / episodes breakdown)
 *   2) Average rating    = AVG(rating)   (sum of ratings ÷ number of favorites)
 *   They are recalculated every time the tab gets focus.
 *
 * Part 2: "Secret Snapshot" — a standalone CAMERA tool that asks for the
 *   camera permission. The user snaps a poster/trailer, adds a short
 *   description and saves it to phone storage (files) to watch later. It
 *   never touches SQLite or Firestore (see components/SecretSnapshot.jsx).
 */
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import SecretSnapshot from '../../components/SecretSnapshot';
import StarRating from '../../components/StarRating';
import StatCard from '../../components/StatCard';
import { colors, font, spacing } from '../../constants/theme';
import { getFavoriteStats } from '../../database/sqlite';

export default function DashboardScreen() {
  const db = useSQLiteContext();
  const [stats, setStats] = useState({ total: 0, movies: 0, episodes: 0, averageRating: 0 });
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      setError(null);
      setStats(await getFavoriteStats(db));
    } catch (e) {
      setError('Could not calculate statistics.');
      console.error(e);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  // Round to 1 decimal for display, e.g. 4.333 -> "4.3"
  const average = stats.total > 0 ? stats.averageRating.toFixed(1) : '–';
  // Round to the nearest half star for the star display
  const averageStars = Math.round(stats.averageRating * 2) / 2;

  return (
    <ScreenContainer icon="stats-chart" title="Dashboard" subtitle="Your secret room at a glance">
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <Text style={styles.sectionTitle}>Statistics</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.statsRow}>
          <StatCard
            icon="heart"
            color={colors.primary}
            value={String(stats.total)}
            label="Total favorites"
            detail={`${stats.movies} movie${stats.movies === 1 ? '' : 's'} · ${stats.episodes} episode${
              stats.episodes === 1 ? '' : 's'
            }`}
          />
          <StatCard
            icon="star"
            color={colors.star}
            value={average}
            label="Average rating"
            detail={stats.total > 0 ? 'Sum of ratings ÷ number of favorites' : 'Add a favorite to see it'}
          >
            <StarRating value={averageStars} size={14} />
          </StatCard>
        </View>

        <Text style={styles.sectionTitle}>Movie-night tool</Text>
        <SecretSnapshot />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  sectionTitle: {
    color: colors.text,
    fontSize: font.heading,
    fontWeight: '800',
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  statsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl },
  error: { color: colors.danger, marginBottom: spacing.md },
});
