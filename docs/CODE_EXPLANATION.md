# Code Explanation: Happy Secret Room

This guide explains what each part of the code does and **why** each method was chosen. Use it to prepare for the presentation, since the lab asks you to explain the code you provide.

---

## 1. Navigation: Expo Router (file-based routing)

**Files:** `src/app/_layout.jsx`, `src/app/(tabs)/_layout.jsx`

- Expo Router turns **files into screens**. Every file inside `src/app/` is a route, and `_layout.jsx` files decide how those screens are arranged.
- `(tabs)` is a **route group**. The brackets group the four tab screens without adding `/tabs` to the URL.
- `Tabs` (from `expo-router/js-tabs`) creates the bottom tab bar. Each `<Tabs.Screen name="...">` matches a file name:
  `index` → My Favorites, `manage` → Manage Records, `cloud` → Cloud Records, `dashboard` → Dashboard (the lab calls Tab 1 "My Records"; it is named "My Favorites" here to fit the app idea).
- `tabBarIcon` receives `{ focused, color, size }`, so the active tab shows a filled icon and inactive tabs show an outline icon.

**Why:** the lab requires Expo Router. File-based routing keeps navigation simple, because adding a screen is just adding a file.

---

## 2. SQLite: local storage for favorites

**Files:** `src/app/_layout.jsx`, `src/database/sqlite.js`

### Opening the database once: `<SQLiteProvider>`

```jsx
<Suspense fallback={<LoadingRoom />}>
  <SQLiteProvider databaseName="happy_secret_room.db" onInit={migrateDbIfNeeded} useSuspense>
```

- `SQLiteProvider` opens the database file **once** for the whole app.
- `onInit={migrateDbIfNeeded}` runs before any screen appears and creates the table if needed.
- `useSuspense` together with `<Suspense fallback>` shows a loading screen until the database is ready, so no screen can query a database that is not open yet.
- Screens get the same connection with `useSQLiteContext()`. They never open the file again.

### Creating the table safely: `migrateDbIfNeeded`

- Reads `PRAGMA user_version`, a number SQLite stores inside the file.
- If it is `0` (new install), it runs `CREATE TABLE favorites (...)` and then sets `user_version = 1`.
- On every later app start the version is already `1`, so nothing is recreated. **The data stays.** This is what makes persistence work.
- `PRAGMA journal_mode = WAL` lets reads and writes happen at the same time without blocking, which makes the database faster.
- `CHECK` constraints (`type IN ('movie','episode')`, `rating BETWEEN 1 AND 5`) are a second safety layer. Even if bad data got past the form, the database itself rejects it.

### CRUD methods

| Operation | Function | expo-sqlite method | Why this method |
|---|---|---|---|
| **Read** | `getAllFavorites` | `db.getAllAsync(sql)` | Returns **all rows** as an array of objects, ready to give to a list |
| **Create** | `insertFavorite` | `db.runAsync(INSERT ..., values)` | `runAsync` is for statements that **change data**. It returns `lastInsertRowId` (the new ID) |
| **Update** | `updateFavorite` | `db.runAsync(UPDATE ... WHERE id = ?)` | Returns `changes`. If it is `0`, the record no longer exists, and the app shows an error |
| **Delete** | `deleteFavorite` | `db.runAsync(DELETE ... WHERE id = ?)` | Deletes exactly one row by its primary key |
| **Stats** | `getFavoriteStats` | `db.getFirstAsync(SELECT COUNT, AVG ...)` | The query returns **one row**, so `getFirstAsync` is the right method |

**Why `?` placeholders?** Values are passed separately from the SQL text (prepared statements). User input is therefore never glued into the SQL string, which prevents **SQL injection** and breakage from quotes such as `Ocean's Eleven`.

**Why `async`/`await`?** Database work is slow compared with drawing the UI. Asynchronous calls keep the app smooth, and the screen waits for the result before updating.

### Persistence after restart

The data is written to a real file in the app's private storage. When the app is closed and reopened:
1. `SQLiteProvider` opens the **same file**.
2. `migrateDbIfNeeded` sees `user_version = 1` and does nothing.
3. Tab 1 runs `SELECT * FROM favorites`, and the old records appear.

Under the list, My Favorites shows "Favorites loaded from SQLite (happy_secret_room.db), kept after restart", so you can point to it during the demo.

---

## 3. Keeping screens up to date: `useFocusEffect`

**Files:** `index.jsx`, `manage.jsx`, `dashboard.jsx`

Tabs stay mounted in memory, so `useEffect` would only run the first time. `useFocusEffect(useCallback(() => load(), [load]))` runs **every time the tab becomes visible**. When you add a favorite in Manage and switch to My Favorites or Dashboard, the new data is already there.

`useCallback` keeps the same function between renders so the effect does not re-run endlessly.

---

## 4. Cloud Firestore: the watchlist collection

**Files:** `src/services/firebase.js`, `src/services/watchlistService.js`, `src/app/(tabs)/cloud.jsx`

### Initialization

- Keys are read from `.env` variables starting with `EXPO_PUBLIC_`. Expo inserts them when the app is built, so the keys are **not written in the source code** that goes to GitHub.
- `getApps().length ? getApp() : initializeApp(config)` prevents an "app already exists" error when the code reloads during development.
- `initializeFirestore(app, { experimentalForceLongPolling: true })`: React Native does not fully support Firestore's default streaming connection, and long polling is the reliable way on phones.

### CRUD by document ID

| Operation | Function | Firestore method | What it does |
|---|---|---|---|
| **Insert** | `addWatchItem` | `addDoc(collection(db,'watchlist'), data)` | Creates a document. **Firestore generates the ID** and returns it |
| **Update** | `updateWatchItem` | `updateDoc(doc(db,'watchlist',id), data)` | `doc(...)` points to **one document by its ID**. `updateDoc` changes only the given fields |
| **Delete** | `deleteWatchItem` | `deleteDoc(doc(db,'watchlist',id))` | Deletes that one document by ID |
| **Read (optional)** | `subscribeToWatchlist` | `onSnapshot(query(...orderBy('createdAt','desc')))` | Live listener: the list updates automatically after every change. It returns an **unsubscribe** function that runs when the screen unmounts, to avoid memory leaks |

- `serverTimestamp()` uses Google's server clock, so times are correct even if the phone's clock is wrong.
- `withTimeout(...)`: a Firestore write only finishes when the server confirms it. Without internet it would wait forever. `Promise.race` with a 12-second timer shows a clear error instead of an endless spinner.
- `friendlyFirestoreError` turns codes such as `permission-denied` into readable messages.

### Why a separate, different entity?

The lab forbids copying SQLite data to the cloud. **Favorites** (already watched: rating, date) and the **Watchlist** (plans to watch: genre, platform, priority, reason) are different things with different fields, in different storage. Nothing is synchronized between them.

### Security rules (`firestore.rules`)

Only the `watchlist` collection is accessible. Every create or update must contain valid fields (title length, allowed platform and priority values). All other collections are denied. The validation runs on the **server** too, not only in the app.

---

## 5. Dashboard statistics

```sql
SELECT COUNT(*) AS total,
       SUM(CASE WHEN type='movie' THEN 1 ELSE 0 END)   AS movies,
       SUM(CASE WHEN type='episode' THEN 1 ELSE 0 END) AS episodes,
       AVG(rating) AS averageRating
FROM favorites
```

1. **Total favorites:** `COUNT(*)` counts all rows. The `SUM(CASE ...)` parts split the total into movies and episodes.
2. **Average rating:** `AVG(rating)` = sum of all ratings ÷ number of favorites. It is shown with 1 decimal place (`toFixed(1)`) and rounded to the nearest half star for the star display.

**Why calculate in SQL?** The database is built for this. One query returns the answer, with no need to load every row into JavaScript and loop over it. When the table is empty, `AVG` returns `NULL`, so the code shows `–` instead of crashing.

---

## 6. Permission-based tool: Secret Snapshot (camera)

**File:** `src/components/SecretSnapshot.jsx`

| Step | Method | Why |
|---|---|---|
| Check status silently | `ImagePicker.getCameraPermissionsAsync()` | Shows the current status chip **without** a popup |
| Ask the user | `ImagePicker.requestCameraPermissionsAsync()` | Shows the system permission dialog. The result has `granted`, `status` and `canAskAgain` |
| Use the camera | `ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [3,4], quality: 0.6 })` | Opens the camera and returns `{ canceled, assets }`. The picture's `uri` is shown with `<Image>` |
| Save for later | `saveSnapshot({ photoUri, description })` in `services/snapshotStorage.js` | Copies the photo into the app's documents folder and records the description in a small `index.json` file |
| Denied | `showMessage(...)` + `Linking.openSettings()` | Explains why the camera is needed and offers the phone's settings. **No crash** (on web there is no settings screen, so the button is hidden) |

- If the user denies the permission twice, Android stops showing the popup (`canAskAgain = false`). The only fix is the settings screen, so the tool then shows an **Open Settings** button.
- `try/catch` around the camera handles devices without a camera, such as emulators.
- If the user closes the camera without taking a photo, `result.canceled` is `true` and the app does nothing.
- **Description:** after taking the photo you can type a short description (optional). `validateSnapshotDescription` trims it and rejects anything over 150 characters.
- **Independence:** this component imports nothing from SQLite or Firestore and never creates or changes a favorite or watchlist record. Snapshots are stored as **files** with `expo-file-system`, a separate place from both databases:
  - `new Directory(Paths.document, 'snapshots')` is the app's private, permanent folder.
  - `await new File(cameraUri).copy(destination)` copies the photo there. The camera's own file sits in a temporary cache folder that the phone may clean at any time, so copying is what keeps it.
  - `index.json` (read with `file.text()`, written with `await file.write(...)`) stores `{ id, uri, description, createdAt }` for each snapshot.
  - `deleteSnapshot(id)` deletes the photo file and removes its entry from the index.
- My Favorites reads the snapshots with `listSnapshots()` and shows them in a horizontal row with a **Phone storage** label, next to the favorites list labelled **SQLite**. This makes it clear that they come from two different places.
- On web there is no app documents folder, so snapshots are kept in memory for that browser session only.
- `app.json` sets the permission message (`cameraPermission`) and turns off microphone and photo-library permissions, because the tool does not need them (least privilege).

---

## 7. Validation and error handling

**File:** `src/utils/validation.js`

- `validateFavorite(form)` and `validateWatchItem(form)` return `{ isValid, errors, values }`.
  - `errors` holds one message per field, shown in red under that field.
  - `values` holds **cleaned data**: trimmed text, real numbers, and `null` for empty optional fields.
- Rules include: required fields, min/max length, whole numbers only for season and episode (`/^\d+$/` rejects `1.5` and `-3`), a real calendar date (`2026-02-30` is rejected), no future watch dates, ratings 1–5, and genre letters only.
- Fixed choices (movie/episode, platform, priority) use **chips instead of free text**, so invalid values cannot be typed.
- Typing in a field clears that field's old error (`setField`).
- Every database call is wrapped in `try/catch/finally`:
  - `catch` shows a red feedback banner.
  - `finally` always turns the loading spinner off.
- Buttons show a spinner and are disabled while saving (`loading` prop), which prevents double inserts.
- Deleting always asks for confirmation through `confirmAction` (`src/utils/confirm.js`). On phones it uses `Alert.alert` with a red "Delete" button. On web it uses the browser's `window.confirm`, because React Native's multi-button `Alert` does nothing in a browser.
- Feedback messages (`FeedbackBanner`) float over the top of the screen with absolute positioning, so the result of an action is visible even when you are scrolled down to the list.

---

## 8. Code organization

- **Screens** (`src/app`) only handle UI and user actions.
- **Data layers** (`src/database`, `src/services`) hold all SQL and Firestore code, so the screens never write SQL directly.
- **Reusable components** (`src/components`) give every screen the same look: `Card`, `AppButton`, `FormField`, `SegmentedControl`, `StarRating`, `FeedbackBanner`, `EmptyState`.
- **One theme file** (`src/constants/theme.js`) holds all colors and sizes, which keeps the UI consistent.
- **One options file** (`src/constants/options.js`) makes the forms and the validation use the same allowed values.

---

## 9. Extra tab: Suggested (online APIs)

**Files:** `src/app/(tabs)/suggested.jsx`, `src/services/suggestionsApi.js`, `src/components/SuggestionCard.jsx`, `src/components/SuggestionDetails.jsx`

This tab is an extra feature, not one of the four graded tabs. It uses two free APIs that need no key:

| What | Function | Request | Why this API |
|---|---|---|---|
| Popular series | `fetchPopularSeries(page)` | `GET api.tvmaze.com/shows?page=N` | About 240 shows per page. Each page is sorted by TVmaze's popularity `weight`, and the next page loads when you scroll near the end (`onEndReached`) |
| Search series | `searchSeries(q)` | `GET api.tvmaze.com/search/shows?q=…` | Runs 450 ms after you stop typing (debounce), so there isn't a request for every key press |
| Top movies | `fetchTopMovies(genreId)` | `GET itunes.apple.com/us/rss/topmovies/limit=100/genre=ID/json` | Apple's top-100 chart for each genre chip |

- **Normalizing:** each API returns a different JSON shape. `normalizeShow` and `normalizeMovie` convert both into one shape (`title, year, genres, rating, poster, summary, link, platform`), so one card component can show movies and series.
- `stripHtml` removes the HTML tags TVmaze puts in summaries.
- Apple poster URLs end with a size (`115x170bb.png`). The code requests `300x450bb.jpg` for sharper posters.
- `getJson` wraps `fetch` with an `AbortController` timeout (12 s) and returns readable error messages. The screen then shows "Could not load suggestions" with a **Try again** button.
- Movie results are cached per genre in a `useRef`, so switching back to a genre chip is instant.
- **+ Watchlist** converts the suggestion with `toWatchForm`, checks it with the same `validateWatchItem` as Cloud Records, then calls the same `addWatchItem()`. A live `onSnapshot` listener knows which titles are already in the watchlist and shows **In watchlist ✓** instead.
- Nothing from this tab is saved to SQLite.

## Likely questions and short answers

- **Where is the data stored?** Favorites are in a SQLite file on the phone. The watchlist is in the Firestore `watchlist` collection in Google's cloud.
- **How do you prove persistence?** Close the app completely, reopen it, and the records are still in My Favorites, because they are read from the database file, not from memory.
- **How does update know which record?** SQLite uses `WHERE id = ?` with the row's primary key. Firestore uses `doc(db, 'watchlist', id)` with the document ID.
- **What happens if I deny the camera?** A clear message appears with an Open Settings option, and the rest of the app keeps working.
- **Does the camera tool touch the databases?** No. It does not import SQLite or Firestore. The photo and its description are saved as files in the app's private storage, and the Dashboard statistics and the watchlist do not change when you save a snapshot.
- **Why save snapshots as files and not in SQLite?** The lab says the permission tool must not create or modify database records. Files keep the feature useful (you can come back and watch it later) while staying independent.
- **Why is the idea original?** It is a personal "secret room" for favorite movies and episodes, combined with a cloud watchlist and a movie-night snapshot tool, rather than one of the three suggested ideas.
