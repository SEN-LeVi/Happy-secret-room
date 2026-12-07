/**
 * TAB 1 — MY FAVORITES (SQLite READ)
 *
 * Main list: every favorite movie/episode stored in the local SQLite
 * database (lab requirement for Tab 1). Data is reloaded every time the tab
 * gets focus (useFocusEffect), so changes made in Manage Records appear
 * immediately. Because the data comes from the database file (not from
 * memory), the list is still there after the app is closed and reopened.
 *
 * The screen has three parts, each labelled with where its data lives:
 *   1. Watch-later snapshots      -> photo files saved by the Dashboard camera
 *      tool (services/snapshotStorage.js). NOT SQLite records, so the camera
 *      tool stays independent of both databases as the lab requires.
 *   2. Favorite movies & episodes -> SQLite (the lab's Tab 1 list)
 *   3. Cloud watchlist            -> Firestore "watchlist" collection, read
 *      live with onSnapshot. Adding/editing/deleting stays in Cloud Records.
 */
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppButton from '../../components/AppButton';
import FavoriteCard from '../../components/FavoriteCard';
import ScreenContainer from '../../components/ScreenContainer';
import SnapshotCard from '../../components/SnapshotCard';
import WatchItemCard from '../../components/WatchItemCard';
import { colors, font, radius, spacing } from '../../constants/theme';
import { DATABASE_NAME, getAllFavorites } from '../../database/sqlite';
import { isFirebaseConfigured } from '../../services/firebase';
import { SNAPSHOT_STORAGE_LABEL, deleteSnapshot, listSnapshots } from '../../services/snapshotStorage';
import { friendlyFirestoreError, subscribeToWatchlist } from '../../services/watchlistService';
import { confirmAction } from '../../utils/confirm';

/** Small heading with a chip that says where the data is stored. */
function SectionHeader({ title, source, color }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={[styles.sourceChip, { borderColor: color }]}>
        <Text style={[styles.sourceText, { color }]}>{source}</Text>
      </View>
    </View>
  );
}

export default function MyFavoritesScreen() {
  const db = useSQLiteContext();
  const router = useRouter();

  const [favorites, setFavorites] = useState([]);
  const [snapshots, setSnapshots] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [watchlistLoading, setWatchlistLoading] = useState(isFirebaseConfigured);
  const [watchlistError, setWatchlistError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      setFavorites(await getAllFavorites(db));
    } catch (e) {
      setError('Could not read your favorites from the local database.');
      console.error(e);
    }

    try {
      setSnapshots(await listSnapshots());
    } catch (e) {
      // Snapshots are optional extras: a problem here must not hide favorites
      console.error(e);
    }
    setLoading(false);
  }, [db]);

  // Part 3: live read of the Firestore watchlist (updates by itself whenever
  // an item is added, edited or deleted in Cloud Records or the console)
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    const unsubscribe = subscribeToWatchlist(
      (items) => {
        setWatchlist(items);
        setWatchlistError(null);
        setWatchlistLoading(false);
      },
      (e) => {
        setWatchlistError(friendlyFirestoreError(e));
        setWatchlistLoading(false);
      }
    );
    return unsubscribe; // stop listening when the screen is removed
  }, []);

  // Runs when the tab is opened/re-focused -> always shows fresh data
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const confirmDeleteSnapshot = (snapshot) => {
    confirmAction({
      title: 'Delete snapshot?',
      message: snapshot.description ? `"${snapshot.description}" will be removed.` : 'This photo will be removed.',
      onConfirm: async () => {
        try {
          await deleteSnapshot(snapshot.id);
          setSnapshots(await listSnapshots());
        } catch (e) {
          setError(`Could not delete the snapshot: ${e.message}`);
        }
      },
    });
  };

  const countLabel = (
    <View style={styles.counter}>
      <Text style={styles.counterValue}>{favorites.length}</Text>
      <Text style={styles.counterLabel}>saved</Text>
    </View>
  );

  const listHeader = (
    <View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* ---------- Watch-later snapshots (files, not SQLite) ---------- */}
      <SectionHeader title={`Watch-later snapshots (${snapshots.length})`} source="Phone storage" color={colors.accent} />
      {snapshots.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.snapshotRow}
          style={styles.snapshotScroller}
        >
          {snapshots.map((s) => (
            <SnapshotCard key={s.id} snapshot={s} onDelete={() => confirmDeleteSnapshot(s)} />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.snapshotHint}>
          <Ionicons name="camera-outline" size={18} color={colors.accent} />
          <Text style={styles.snapshotHintText}>
            Saw a poster or trailer you want to watch later? Snap it with the Dashboard camera tool and add a note.
          </Text>
        </View>
      )}

      {/* ---------- Favorite movies & episodes (SQLite) ---------- */}
      <SectionHeader title={`Favorite movies & episodes (${favorites.length})`} source="SQLite" color={colors.primary} />
    </View>
  );

  let cloudSection;
  if (!isFirebaseConfigured) {
    cloudSection = <Text style={styles.sectionHint}>Connect Firebase (.env) to see your cloud watchlist here.</Text>;
  } else if (watchlistLoading) {
    cloudSection = <ActivityIndicator color={colors.cloud} style={{ marginVertical: spacing.lg }} />;
  } else if (watchlistError) {
    cloudSection = <Text style={styles.error}>{watchlistError}</Text>;
  } else if (watchlist.length === 0) {
    cloudSection = (
      <View style={styles.snapshotHint}>
        <Ionicons name="cloud-outline" size={18} color={colors.cloud} />
        <Text style={styles.snapshotHintText}>Nothing in your cloud watchlist yet.</Text>
        <AppButton small variant="secondary" title="Add" onPress={() => router.navigate('/cloud')} />
      </View>
    );
  } else {
    cloudSection = (
      <>
        {watchlist.map((item) => (
          <WatchItemCard key={item.id} item={item} />
        ))}
      </>
    );
  }

  return (
    <ScreenContainer
      icon="heart"
      title="My Favorites"
      subtitle="Your secret favorites, stored on this phone"
      right={countLabel}
    >
      {loading ? (
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.primary} size="large" />
      ) : (
        <FlatList
          data={favorites}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <FavoriteCard item={item} />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ListHeaderComponent={listHeader}
          ListFooterComponent={
            <View>
              {/* ---------- Part 3: Cloud watchlist (Firestore) ---------- */}
              <SectionHeader title={`Cloud watchlist (${watchlist.length})`} source="Firestore" color={colors.cloud} />
              {cloudSection}

              {/* Where each part comes from — handy when explaining persistence */}
              <View style={styles.persistNote}>
                <Ionicons name="lock-closed" size={13} color={colors.textMuted} />
                <Text style={styles.persistText}>
                  Favorites: SQLite ({DATABASE_NAME}), kept after restart · Snapshots: {SNAPSHOT_STORAGE_LABEL} ·
                  Watchlist: Cloud Firestore
                </Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={[styles.snapshotHint, { borderColor: colors.border }]}>
              <Ionicons name="film-outline" size={18} color={colors.primary} />
              <Text style={styles.snapshotHintText}>No favorites yet. Add the movies and episodes you love.</Text>
              <AppButton small variant="secondary" title="Add" onPress={() => router.navigate('/manage')} />
            </View>
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
  counter: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  counterValue: { color: colors.primary, fontSize: font.heading, fontWeight: '900' },
  counterLabel: { color: colors.textMuted, fontSize: font.tiny },
  error: { color: colors.danger, marginBottom: spacing.md },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  sectionTitle: { color: colors.text, fontSize: font.body + 1, fontWeight: '800', flexShrink: 1 },
  sourceChip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  sourceText: { fontSize: font.tiny, fontWeight: '700' },
  snapshotScroller: { marginHorizontal: -spacing.lg, marginBottom: spacing.lg },
  snapshotRow: { gap: spacing.md, paddingHorizontal: spacing.lg },
  snapshotHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  snapshotHintText: { color: colors.textMuted, fontSize: font.small, flex: 1, lineHeight: 19 },
  sectionHint: { color: colors.textMuted, fontSize: font.small, marginBottom: spacing.lg },
  persistNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.md,
  },
  persistText: { color: colors.textMuted, fontSize: font.tiny, textAlign: 'center', flexShrink: 1 },
});
