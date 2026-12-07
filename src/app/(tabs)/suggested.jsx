/**
 * EXTRA TAB — SUGGESTED (movies & series from free online APIs)
 *
 * Not one of the four required lab tabs; it is an extra feature.
 *  - Movies: Apple iTunes top-100 charts, one chart per genre chip
 *  - Series: TVmaze, loads ~240 shows per page, more pages while scrolling
 *  - Search: series are searched on TVmaze; movies are filtered locally
 *  - Tap a poster for details; "+ Watchlist" adds it to the Firestore
 *    watchlist (the same collection as the Cloud Records tab), using the
 *    same validation and addWatchItem() function as that tab.
 * The suggestions are read-only internet data; nothing is saved to SQLite.
 */
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AppButton from '../../components/AppButton';
import EmptyState from '../../components/EmptyState';
import FeedbackBanner from '../../components/FeedbackBanner';
import ScreenContainer from '../../components/ScreenContainer';
import SegmentedControl from '../../components/SegmentedControl';
import SuggestionCard from '../../components/SuggestionCard';
import SuggestionDetails from '../../components/SuggestionDetails';
import { colors, font, radius, spacing } from '../../constants/theme';
import useFeedback from '../../hooks/useFeedback';
import { isFirebaseConfigured } from '../../services/firebase';
import {
  MOVIE_GENRES,
  SERIES_GENRES,
  fetchPopularSeries,
  fetchTopMovies,
  searchSeries,
} from '../../services/suggestionsApi';
import { addWatchItem, friendlyFirestoreError, subscribeToWatchlist } from '../../services/watchlistService';
import { validateWatchItem } from '../../utils/validation';

const MODES = [
  { label: 'Movies', value: 'movie', icon: 'film-outline' },
  { label: 'Series', value: 'series', icon: 'tv-outline' },
];

/** Turns a suggestion into a valid watchlist form (same rules as Cloud Records). */
function toWatchForm(item) {
  const genre = (item.genre || (item.type === 'movie' ? 'Movie' : 'Series'))
    .replace(/[^A-Za-zÀ-ɏ؀-ۿ\s\-&/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 30);
  return {
    title: item.title.slice(0, 80),
    genre: genre || 'Movie',
    platform: item.platform,
    priority: 'Medium',
    reason: `Suggested ${item.type === 'movie' ? 'movie' : 'series'}${item.year ? ` (${item.year})` : ''} from ${item.source}`,
  };
}

export default function SuggestedScreen() {
  const { feedback, show } = useFeedback(3500);

  const [mode, setMode] = useState('movie');
  const [movieGenre, setMovieGenre] = useState(null);
  const [seriesGenre, setSeriesGenre] = useState(null);
  const [query, setQuery] = useState('');

  const [movies, setMovies] = useState([]);
  const [series, setSeries] = useState([]);
  const [seriesPage, setSeriesPage] = useState(0);
  const [seriesHasMore, setSeriesHasMore] = useState(true);
  // Last finished series search: { query, results }. Whether a search is
  // running or shown is DERIVED from this + the current query (no extra state).
  const [lastSearch, setLastSearch] = useState({ query: '', results: [] });

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [selected, setSelected] = useState(null);
  const [watchTitles, setWatchTitles] = useState(new Set());
  const [addingKey, setAddingKey] = useState(null);

  const movieCache = useRef({}); // genreId -> list, so switching chips back is instant

  // Search status, derived from the query and the last finished search
  const trimmedQuery = query.trim();
  const isSeriesSearch = mode === 'series' && trimmedQuery.length >= 2;
  const searchDone = isSeriesSearch && lastSearch.query === trimmedQuery;
  const searching = isSeriesSearch && !searchDone;
  const searchResults = searchDone ? lastSearch.results : null;

  /* --------------------------- loading movies --------------------------- */
  const loadMovies = useCallback(async (genreId, { force = false } = {}) => {
    const cacheKey = genreId ?? 'all';
    if (!force && movieCache.current[cacheKey]) {
      setMovies(movieCache.current[cacheKey]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchTopMovies(genreId);
      movieCache.current[cacheKey] = list;
      setMovies(list);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  /* --------------------------- loading series --------------------------- */
  const loadFirstSeriesPages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Two pages at start (~400 shows) so every genre chip has plenty
      const [p0, p1] = await Promise.all([fetchPopularSeries(0), fetchPopularSeries(1)]);
      setSeries([...p0.items, ...p1.items]);
      setSeriesPage(1);
      setSeriesHasMore(p1.hasMore);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMoreSeries = useCallback(async () => {
    if (mode !== 'series' || loadingMore || !seriesHasMore || searchResults || loading) return;
    setLoadingMore(true);
    try {
      const next = seriesPage + 1;
      const { items, hasMore } = await fetchPopularSeries(next);
      setSeries((prev) => {
        const known = new Set(prev.map((s) => s.key));
        return [...prev, ...items.filter((s) => !known.has(s.key))];
      });
      setSeriesPage(next);
      setSeriesHasMore(hasMore);
    } catch (e) {
      show('error', e.message);
    } finally {
      setLoadingMore(false);
    }
  }, [mode, loadingMore, seriesHasMore, searchResults, loading, seriesPage, show]);

  // First load when the tab opens: top 100 movies (state is only set after
  // the network answers, inside the promise callbacks)
  useEffect(() => {
    let active = true;
    fetchTopMovies(null)
      .then((list) => {
        if (!active) return;
        movieCache.current.all = list;
        setMovies(list);
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  /** Movies / Series switch (event handler, so it can load directly). */
  const changeMode = (nextMode) => {
    setMode(nextMode);
    setQuery('');
    setError(null);
    if (nextMode === 'movie') loadMovies(movieGenre);
    else if (series.length === 0) loadFirstSeriesPages();
  };

  /** Genre chip tap. Movies load that genre's chart; series filter locally. */
  const changeGenre = (value) => {
    if (mode === 'movie') {
      setMovieGenre(value);
      loadMovies(value);
    } else {
      setSeriesGenre(value);
    }
  };

  /* ------------------------------- search ------------------------------- */

  // Series: ask TVmaze, 450 ms after typing stops (not one request per key)
  useEffect(() => {
    if (!isSeriesSearch) return undefined;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const results = await searchSeries(trimmedQuery);
        if (active) setLastSearch({ query: trimmedQuery, results: results.filter((r) => r.poster) });
      } catch (e) {
        if (active) {
          setLastSearch({ query: trimmedQuery, results: [] });
          show('error', e.message);
        }
      }
    }, 450);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isSeriesSearch, trimmedQuery, show]);

  /* ----------------- which titles are already in the watchlist ----------------- */
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    return subscribeToWatchlist(
      (items) => setWatchTitles(new Set(items.map((i) => (i.title ?? '').trim().toLowerCase()))),
      () => {} // the Cloud Records tab already reports Firestore errors
    );
  }, []);

  const isInWatchlist = (item) => watchTitles.has(toWatchForm(item).title.trim().toLowerCase());

  /* -------------------------- add to watchlist -------------------------- */
  const addToWatchlist = async (item) => {
    if (!isFirebaseConfigured) {
      show('error', 'Connect Firebase (.env) first to use the cloud watchlist.');
      return;
    }
    const { isValid, errors, values } = validateWatchItem(toWatchForm(item));
    if (!isValid) {
      show('error', `Cannot add this title: ${Object.values(errors)[0]}`);
      return;
    }
    setAddingKey(item.key);
    try {
      await addWatchItem(values);
      show('success', `"${values.title}" added to your cloud watchlist.`);
    } catch (e) {
      show('error', friendlyFirestoreError(e));
    } finally {
      setAddingKey(null);
    }
  };

  /* --------------------------- what to display --------------------------- */
  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (mode === 'movie') {
      return q ? movies.filter((m) => m.title.toLowerCase().includes(q)) : movies;
    }
    if (searchResults) return searchResults;
    return seriesGenre ? series.filter((s) => s.genres.includes(seriesGenre)) : series;
  }, [mode, movies, series, seriesGenre, searchResults, query]);

  const onRefresh = async () => {
    setRefreshing(true);
    if (mode === 'movie') await loadMovies(movieGenre, { force: true });
    else await loadFirstSeriesPages();
    setRefreshing(false);
  };

  const genreChips = mode === 'movie' ? MOVIE_GENRES : SERIES_GENRES;
  const activeGenre = mode === 'movie' ? movieGenre : seriesGenre;

  const header = (
    <View style={styles.headerArea}>
      <SegmentedControl
        options={MODES}
        value={mode}
        onChange={changeMode}
      />

      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={mode === 'movie' ? 'Filter these movies…' : 'Search any series…'}
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
        />
        {searching ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        {query && !searching ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {!searchResults ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {genreChips.map((g) => {
            const selectedChip = g.value === activeGenre;
            return (
              <Pressable
                key={g.label}
                onPress={() => changeGenre(g.value)}
                style={[styles.chip, selectedChip && styles.chipSelected]}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedChip }}
              >
                <Text style={[styles.chipText, selectedChip && styles.chipTextSelected]}>{g.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <Text style={styles.countText}>
        {searchResults
          ? `${visibleItems.length} result${visibleItems.length === 1 ? '' : 's'} for "${query.trim()}"`
          : `${visibleItems.length} ${mode === 'movie' ? 'movies' : 'series'} · ${
              mode === 'movie' ? 'iTunes top charts' : 'TVmaze, most popular first'
            }`}
      </Text>
    </View>
  );

  return (
    <ScreenContainer icon="sparkles" title="Suggested" subtitle="Movies & series to discover tonight">
      <FlatList
        data={loading || error ? [] : visibleItems}
        keyExtractor={(item) => item.key}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.list}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <SuggestionCard
            item={item}
            canAdd={isFirebaseConfigured}
            inWatchlist={isInWatchlist(item)}
            adding={addingKey === item.key}
            onPress={() => setSelected(item)}
            onAdd={() => addToWatchlist(item)}
          />
        )}
        onEndReached={loadMoreSeries}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={{ marginTop: spacing.xxl }} size="large" color={colors.primary} />
          ) : error ? (
            <EmptyState icon="cloud-offline-outline" title="Could not load suggestions" message={error}>
              <AppButton
                icon="refresh"
                title="Try again"
                onPress={() => (mode === 'movie' ? loadMovies(movieGenre, { force: true }) : loadFirstSeriesPages())}
                style={{ marginTop: spacing.md }}
              />
            </EmptyState>
          ) : (
            <EmptyState icon="search-outline" title="Nothing found" message="Try another search or genre." />
          )
        }
        ListFooterComponent={
          loadingMore ? <ActivityIndicator style={{ marginVertical: spacing.lg }} color={colors.accent} /> : null
        }
      />

      <SuggestionDetails
        item={selected}
        onClose={() => setSelected(null)}
        canAdd={isFirebaseConfigured}
        inWatchlist={selected ? isInWatchlist(selected) : false}
        adding={selected ? addingKey === selected.key : false}
        onAdd={() => selected && addToWatchlist(selected)}
      />

      <FeedbackBanner feedback={feedback} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
  column: { gap: spacing.md, marginBottom: spacing.md },
  headerArea: { gap: spacing.md, marginBottom: spacing.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: font.body, paddingVertical: 11 },
  chips: { gap: spacing.sm, paddingRight: spacing.lg },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.textMuted, fontWeight: '700', fontSize: font.small },
  chipTextSelected: { color: colors.primaryText },
  countText: { color: colors.textMuted, fontSize: font.tiny },
});
