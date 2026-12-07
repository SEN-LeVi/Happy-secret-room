/**
 * Cloud Firestore data layer — the "watchlist" collection.
 *
 * This is a DIFFERENT entity from the SQLite favorites:
 *   - favorites (SQLite)  = things I already watched and loved (rating, date)
 *   - watchlist (Firestore) = things I PLAN to watch (genre, platform, priority, reason)
 * Nothing is copied or synchronised between the two stores.
 *
 * Insert -> addDoc()     (Firestore generates the document ID)
 * Update -> updateDoc()  (targets one document by its ID)
 * Delete -> deleteDoc()  (targets one document by its ID)
 * Read   -> onSnapshot() (optional in the lab; used so the list updates live)
 */
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';

export const WATCHLIST_COLLECTION = 'watchlist';

const TIMEOUT_MS = 12000;

/**
 * Firestore write promises only resolve after the server confirms the write.
 * With no internet they can wait forever, so we race them against a timer to
 * give the user clear feedback instead of an endless spinner.
 */
function withTimeout(promise) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('Firestore did not answer in time. Check your internet connection and try again.')),
      TIMEOUT_MS
    );
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function ensureDb() {
  if (!db) {
    throw new Error('Firebase is not configured yet. Add your keys to the .env file.');
  }
  return db;
}

/** CREATE — adds a new watchlist document and returns its generated ID. */
export async function addWatchItem(item) {
  const ref = await withTimeout(
    addDoc(collection(ensureDb(), WATCHLIST_COLLECTION), {
      title: item.title,
      genre: item.genre,
      platform: item.platform,
      priority: item.priority,
      reason: item.reason,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  return ref.id;
}

/** UPDATE — changes the fields of one document, found by its ID. */
export async function updateWatchItem(id, item) {
  await withTimeout(
    updateDoc(doc(ensureDb(), WATCHLIST_COLLECTION, id), {
      title: item.title,
      genre: item.genre,
      platform: item.platform,
      priority: item.priority,
      reason: item.reason,
      updatedAt: serverTimestamp(),
    })
  );
}

/** DELETE — removes one document, found by its ID. */
export async function deleteWatchItem(id) {
  await withTimeout(deleteDoc(doc(ensureDb(), WATCHLIST_COLLECTION, id)));
}

/**
 * READ (live) — calls onChange with the latest list every time the
 * collection changes. Returns the unsubscribe function so the screen can
 * stop listening when it unmounts (prevents memory leaks).
 */
export function subscribeToWatchlist(onChange, onError) {
  const q = query(collection(ensureDb(), WATCHLIST_COLLECTION), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onChange(items);
    },
    (error) => onError?.(error)
  );
}

/** Turns Firebase error codes into messages a user can understand. */
export function friendlyFirestoreError(error) {
  switch (error?.code) {
    case 'permission-denied':
      return 'Firestore refused the request. Check your Firestore Security Rules.';
    case 'unavailable':
      return 'Firestore is unavailable right now. Check your internet connection.';
    case 'not-found':
      return 'This item no longer exists in the cloud.';
    default:
      return error?.message || 'Something went wrong while talking to Firestore.';
  }
}
