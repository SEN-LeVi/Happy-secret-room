/**
 * Suggestions API — free public APIs, no key needed.
 *
 *   SERIES -> TVmaze API (https://www.tvmaze.com/api)
 *     GET https://api.tvmaze.com/shows?page=N        (~240 shows per page)
 *     GET https://api.tvmaze.com/search/shows?q=...  (search by name)
 *   MOVIES -> Apple iTunes top-movie charts
 *     GET https://itunes.apple.com/us/rss/topmovies/limit=100[/genre=ID]/json
 *
 * Both answers are converted ("normalized") into ONE simple shape, so the
 * screen does not care where an item came from:
 *   { key, type, title, year, genres[], genre, rating, poster, posterLarge,
 *     summary, link, platform, source }
 *
 * This is read-only data from the internet; it is not stored in SQLite.
 */

const TVMAZE = 'https://api.tvmaze.com';
const ITUNES_TOP = 'https://itunes.apple.com/us/rss/topmovies/limit=100';
const TIMEOUT_MS = 12000;

/** Movie genre chips -> iTunes genre IDs (null = all genres). */
export const MOVIE_GENRES = [
  { label: 'Top 100', value: null },
  { label: 'Action', value: '4401' },
  { label: 'Comedy', value: '4404' },
  { label: 'Drama', value: '4406' },
  { label: 'Sci-Fi', value: '4413' },
  { label: 'Horror', value: '4408' },
  { label: 'Thriller', value: '4416' },
  { label: 'Romance', value: '4412' },
  { label: 'Family', value: '4410' },
  { label: 'Anime', value: '4402' },
  { label: 'Documentary', value: '4405' },
];

/** Series genre chips -> TVmaze genre names (filtered on the phone). */
export const SERIES_GENRES = [
  { label: 'Popular', value: null },
  { label: 'Drama', value: 'Drama' },
  { label: 'Comedy', value: 'Comedy' },
  { label: 'Crime', value: 'Crime' },
  { label: 'Action', value: 'Action' },
  { label: 'Sci-Fi', value: 'Science-Fiction' },
  { label: 'Thriller', value: 'Thriller' },
  { label: 'Horror', value: 'Horror' },
  { label: 'Romance', value: 'Romance' },
  { label: 'Fantasy', value: 'Fantasy' },
  { label: 'Anime', value: 'Anime' },
];

// Platforms our Firestore watchlist accepts (see constants/options.js)
const KNOWN_PLATFORMS = ['Netflix', 'Disney+', 'Prime Video'];

/** fetch() with a timeout, so a slow network shows an error instead of spinning forever. */
async function getJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      const err = new Error(`Server answered ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('The server took too long to answer. Check your internet connection.');
    if (e.status) throw e;
    throw new Error('Could not reach the server. Check your internet connection.');
  } finally {
    clearTimeout(timer);
  }
}

/** TVmaze summaries contain HTML like <p><b>…</b></p> — keep plain text only. */
function stripHtml(html) {
  return (html ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/* -------------------------------- SERIES -------------------------------- */

function normalizeShow(show) {
  const platformName = show.webChannel?.name ?? show.network?.name ?? '';
  return {
    key: `series-${show.id}`,
    type: 'series',
    title: show.name,
    year: show.premiered ? show.premiered.slice(0, 4) : '',
    genres: show.genres ?? [],
    genre: show.genres?.[0] ?? 'TV Series',
    rating: show.rating?.average ?? null,
    poster: show.image?.medium ?? null,
    posterLarge: show.image?.original ?? show.image?.medium ?? null,
    summary: stripHtml(show.summary),
    link: show.url,
    network: platformName,
    platform: KNOWN_PLATFORMS.includes(platformName) ? platformName : 'Other',
    weight: show.weight ?? 0,
    source: 'TVmaze',
  };
}

/**
 * One page of shows, most popular first. TVmaze pages are ordered by ID, so
 * we sort each page by TVmaze's popularity "weight", then by rating.
 * Returns { items, hasMore } — hasMore is false after the last page (404).
 */
export async function fetchPopularSeries(page = 0) {
  try {
    const shows = await getJson(`${TVMAZE}/shows?page=${page}`);
    const items = shows
      .filter((s) => s.image && s.language === 'English')
      .map(normalizeShow)
      .sort((a, b) => b.weight - a.weight || (b.rating ?? 0) - (a.rating ?? 0));
    return { items, hasMore: shows.length > 0 };
  } catch (e) {
    if (e.status === 404) return { items: [], hasMore: false };
    throw e;
  }
}

/** Search series by name (TVmaze does the matching). */
export async function searchSeries(query) {
  const results = await getJson(`${TVMAZE}/search/shows?q=${encodeURIComponent(query)}`);
  return results.map((r) => normalizeShow(r.show));
}

/* -------------------------------- MOVIES -------------------------------- */

function normalizeMovie(entry) {
  const images = entry['im:image'] ?? [];
  const small = images[images.length - 1]?.label ?? null;
  const date = entry['im:releaseDate']?.label ?? '';
  const genre = entry.category?.attributes?.label ?? 'Movie';
  return {
    key: `movie-${entry.id?.attributes?.['im:id'] ?? entry['im:name']?.label}`,
    type: 'movie',
    title: entry['im:name']?.label ?? 'Untitled',
    year: date.slice(0, 4),
    genres: [genre],
    genre,
    rating: null,
    // Apple image URLs end with the size, e.g. ".../115x170bb.png".
    // Asking for a bigger size gives a sharper poster.
    poster: small ? small.replace(/\/\d+x\d+bb\.(png|jpg)$/, '/300x450bb.jpg') : null,
    posterLarge: small ? small.replace(/\/\d+x\d+bb\.(png|jpg)$/, '/600x900bb.jpg') : null,
    summary: entry.summary?.label ?? '',
    link: entry.id?.label ?? null,
    network: entry['im:artist']?.label ?? '',
    platform: 'Other',
    source: 'iTunes charts',
  };
}

/** Top 100 movies right now, optionally for one genre. */
export async function fetchTopMovies(genreId = null) {
  const url = genreId ? `${ITUNES_TOP}/genre=${genreId}/json` : `${ITUNES_TOP}/json`;
  const data = await getJson(url);
  const raw = data?.feed?.entry ?? [];
  const entries = Array.isArray(raw) ? raw : [raw]; // a single result is not wrapped in an array
  return entries.map(normalizeMovie).filter((m) => m.poster);
}
