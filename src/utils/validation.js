/**
 * Input validation for both forms.
 *
 * Each validator returns { isValid, errors, values }:
 *   - errors: one message per field, shown right under that field
 *   - values: cleaned data (trimmed text, real numbers, null for empty
 *             optional fields) that is safe to send to the database
 * Keeping validation separate from the screens makes it easy to test and
 * explain, and the screens stay focused on UI.
 */
import { FAVORITE_TYPES, LIMITS, WATCH_PLATFORMS, WATCH_PRIORITIES } from '../constants/options';
import { isValidISODate, isFutureDate } from './date';

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

function checkTitle(title, label = 'Title') {
  if (!title) return `${label} is required.`;
  if (title.length < LIMITS.titleMin) return `${label} must be at least ${LIMITS.titleMin} characters.`;
  if (title.length > LIMITS.titleMax) return `${label} must be at most ${LIMITS.titleMax} characters.`;
  return null;
}

function parseWholeNumber(text) {
  // Only digits allowed -> rejects "1.5", "-3", "abc", "" ...
  if (!/^\d+$/.test(text)) return NaN;
  return Number(text);
}

/* ------------------- SQLite: favorite movie / episode ------------------- */

export function validateFavorite(form) {
  const errors = {};

  const title = clean(form.title);
  const type = form.type;
  const showName = clean(form.showName);
  const seasonText = clean(String(form.season ?? ''));
  const episodeText = clean(String(form.episodeNumber ?? ''));
  const watchedOn = clean(form.watchedOn);
  const note = clean(form.note);
  const rating = Number(form.rating);

  const titleError = checkTitle(title, type === 'episode' ? 'Episode title' : 'Movie title');
  if (titleError) errors.title = titleError;

  if (!FAVORITE_TYPES.some((t) => t.value === type)) {
    errors.type = 'Choose Movie or Episode.';
  }

  let season = null;
  let episodeNumber = null;

  // Extra fields are required only for episodes
  if (type === 'episode') {
    const showError = checkTitle(showName, 'Series name');
    if (showError) errors.showName = showError;

    season = parseWholeNumber(seasonText);
    if (Number.isNaN(season) || season < 1 || season > LIMITS.maxSeason) {
      errors.season = `Season must be a whole number from 1 to ${LIMITS.maxSeason}.`;
    }

    episodeNumber = parseWholeNumber(episodeText);
    if (Number.isNaN(episodeNumber) || episodeNumber < 1 || episodeNumber > LIMITS.maxEpisode) {
      errors.episodeNumber = `Episode must be a whole number from 1 to ${LIMITS.maxEpisode}.`;
    }
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Tap the stars to give a rating from 1 to 5.';
  }

  if (!watchedOn) {
    errors.watchedOn = 'Watch date is required.';
  } else if (!isValidISODate(watchedOn)) {
    errors.watchedOn = 'Use the format YYYY-MM-DD with a real date (e.g. 2026-12-07).';
  } else if (isFutureDate(watchedOn)) {
    errors.watchedOn = 'The watch date cannot be in the future.';
  }

  if (note.length > LIMITS.noteMax) {
    errors.note = `Note must be at most ${LIMITS.noteMax} characters.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    values: {
      title,
      type,
      showName: type === 'episode' ? showName : null,
      season: type === 'episode' ? season : null,
      episodeNumber: type === 'episode' ? episodeNumber : null,
      rating,
      watchedOn,
      note: note || null,
    },
  };
}

/* --------------- Dashboard camera tool: snapshot description --------------- */

/** The description is optional, but it must be short. */
export function validateSnapshotDescription(text) {
  const description = clean(text);
  if (description.length > LIMITS.snapshotDescriptionMax) {
    return {
      isValid: false,
      error: `Description must be at most ${LIMITS.snapshotDescriptionMax} characters.`,
      description,
    };
  }
  return { isValid: true, error: null, description };
}

/* ---------------------- Firestore: watchlist item ---------------------- */

export function validateWatchItem(form) {
  const errors = {};

  const title = clean(form.title);
  const genre = clean(form.genre);
  const platform = form.platform;
  const priority = form.priority;
  const reason = clean(form.reason);

  const titleError = checkTitle(title);
  if (titleError) errors.title = titleError;

  if (!genre) {
    errors.genre = 'Genre is required (e.g. Comedy, Sci-Fi).';
  } else if (genre.length > LIMITS.genreMax) {
    errors.genre = `Genre must be at most ${LIMITS.genreMax} characters.`;
  } else if (!/^[A-Za-zÀ-ɏ؀-ۿ\s\-&/]+$/.test(genre)) {
    // Latin letters (incl. accents) + Arabic letters, spaces, - & /
    errors.genre = 'Genre can contain letters, spaces, "-", "&" and "/" only.';
  }

  if (!WATCH_PLATFORMS.some((p) => p.value === platform)) {
    errors.platform = 'Choose where you will watch it.';
  }

  if (!WATCH_PRIORITIES.some((p) => p.value === priority)) {
    errors.priority = 'Choose a priority.';
  }

  if (reason.length > LIMITS.noteMax) {
    errors.reason = `Reason must be at most ${LIMITS.noteMax} characters.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    values: { title, genre, platform, priority, reason },
  };
}
