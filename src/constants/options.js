/**
 * Fixed choices used by the forms. Keeping them in one place means the
 * forms and the validation functions always agree on what is allowed.
 */

// SQLite "favorites" table — the kind of thing the user loved
export const FAVORITE_TYPES = [
  { label: 'Movie', value: 'movie', icon: 'film-outline' },
  { label: 'Episode', value: 'episode', icon: 'tv-outline' },
];

// Firestore "watchlist" collection — choices for the cloud form
export const WATCH_PRIORITIES = [
  { label: 'High', value: 'High' },
  { label: 'Medium', value: 'Medium' },
  { label: 'Low', value: 'Low' },
];

export const WATCH_PLATFORMS = [
  { label: 'Netflix', value: 'Netflix' },
  { label: 'Disney+', value: 'Disney+' },
  { label: 'Prime', value: 'Prime Video' },
  { label: 'Cinema', value: 'Cinema' },
  { label: 'Other', value: 'Other' },
];

export const LIMITS = {
  titleMin: 2,
  titleMax: 80,
  noteMax: 200,
  genreMax: 30,
  maxSeason: 100,
  maxEpisode: 500,
  snapshotDescriptionMax: 150,
};
