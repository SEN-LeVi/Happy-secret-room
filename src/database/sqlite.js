/**
 * SQLite data layer — LOCAL storage for the user's FAVORITE movies & episodes.
 *
 * Why SQLite? The favorites are personal ("secret") data that must stay on the
 * phone and survive app restarts. expo-sqlite writes a real database file
 * into the app's private storage, so records are still there after the app is
 * closed and reopened (persistence requirement).
 *
 * Every function receives the `db` object that <SQLiteProvider> creates
 * (screens get it with useSQLiteContext()). All queries use "?" placeholders
 * (prepared statements) so user text is never concatenated into SQL —
 * this protects against SQL injection and quoting bugs.
 */

export const DATABASE_NAME = 'happy_secret_room.db';
const DATABASE_VERSION = 1;

/**
 * Runs once when the app opens (passed to <SQLiteProvider onInit>).
 * Uses SQLite's built-in `PRAGMA user_version` to know which schema version
 * the file on the phone already has, so the table is only created once and
 * existing data is never wiped on restart.
 */
export async function migrateDbIfNeeded(db) {
  const row = await db.getFirstAsync('PRAGMA user_version');
  let currentVersion = row?.user_version ?? 0;

  if (currentVersion >= DATABASE_VERSION) {
    return; // already up to date — keep the user's data untouched
  }

  if (currentVersion === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS favorites (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        title          TEXT    NOT NULL,
        type           TEXT    NOT NULL CHECK (type IN ('movie', 'episode')),
        show_name      TEXT,
        season         INTEGER,
        episode_number INTEGER,
        rating         INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
        watched_on     TEXT    NOT NULL,
        note           TEXT,
        created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at     TEXT    NOT NULL DEFAULT (datetime('now'))
      );
    `);
    currentVersion = 1;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}

/* ----------------------------- READ ----------------------------- */

/** Returns every favorite, newest first (used by Tab 1 and Tab 2). */
export async function getAllFavorites(db) {
  return db.getAllAsync('SELECT * FROM favorites ORDER BY id DESC');
}

/* ---------------------------- CREATE ---------------------------- */

/**
 * Inserts a new favorite. `favorite` must already be validated
 * (see validateFavorite in utils/validation.js).
 * Returns the new row id produced by AUTOINCREMENT.
 */
export async function insertFavorite(db, favorite) {
  const result = await db.runAsync(
    `INSERT INTO favorites
       (title, type, show_name, season, episode_number, rating, watched_on, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    favorite.title,
    favorite.type,
    favorite.showName,
    favorite.season,
    favorite.episodeNumber,
    favorite.rating,
    favorite.watchedOn,
    favorite.note
  );
  return result.lastInsertRowId;
}

/* ---------------------------- UPDATE ---------------------------- */

/** Updates an existing favorite by its id. Returns how many rows changed. */
export async function updateFavorite(db, id, favorite) {
  const result = await db.runAsync(
    `UPDATE favorites
        SET title = ?, type = ?, show_name = ?, season = ?, episode_number = ?,
            rating = ?, watched_on = ?, note = ?, updated_at = datetime('now')
      WHERE id = ?`,
    favorite.title,
    favorite.type,
    favorite.showName,
    favorite.season,
    favorite.episodeNumber,
    favorite.rating,
    favorite.watchedOn,
    favorite.note,
    id
  );
  return result.changes;
}

/* ---------------------------- DELETE ---------------------------- */

/** Deletes one favorite by id. Returns how many rows were removed. */
export async function deleteFavorite(db, id) {
  const result = await db.runAsync('DELETE FROM favorites WHERE id = ?', id);
  return result.changes;
}

/* -------------------------- STATISTICS -------------------------- */

/**
 * Dashboard statistics, calculated by SQLite itself with aggregate functions:
 *   1) total number of favorites  -> COUNT(*)
 *      (+ a breakdown of movies vs episodes using SUM over a condition)
 *   2) average rating             -> AVG(rating)
 * Letting the database aggregate is faster and simpler than looping in JS.
 */
export async function getFavoriteStats(db) {
  const row = await db.getFirstAsync(`
    SELECT COUNT(*)                                        AS total,
           COALESCE(SUM(CASE WHEN type = 'movie'   THEN 1 ELSE 0 END), 0) AS movies,
           COALESCE(SUM(CASE WHEN type = 'episode' THEN 1 ELSE 0 END), 0) AS episodes,
           AVG(rating)                                     AS averageRating
      FROM favorites
  `);

  return {
    total: row?.total ?? 0,
    movies: row?.movies ?? 0,
    episodes: row?.episodes ?? 0,
    // AVG() returns NULL when the table is empty -> show 0 instead
    averageRating: row?.averageRating ? Number(row.averageRating) : 0,
  };
}
