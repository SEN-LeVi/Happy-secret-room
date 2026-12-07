/**
 * Snapshot storage — "watch later" photos from the Dashboard camera tool.
 *
 * IMPORTANT (lab rule): the permission-based tool must work independently of
 * BOTH databases and must not create or modify their records. So snapshots
 * are NOT stored in SQLite or Firestore. They are stored as plain files in
 * the app's private documents folder using expo-file-system:
 *
 *   <documents>/snapshots/snap-<id>.jpg   <- the photo itself
 *   <documents>/snapshots/index.json      <- list of { id, uri, description, createdAt }
 *
 * The camera returns a photo in a temporary cache folder that the phone can
 * clean at any time, so we COPY it into the documents folder to keep it.
 *
 * On web there is no app documents folder, so snapshots are only kept in
 * memory for the current browser session.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

const IS_WEB = Platform.OS === 'web';
const FOLDER_NAME = 'snapshots';
const INDEX_FILE = 'index.json';

/** Human-readable place, shown in the UI and explained in the demo. */
export const SNAPSHOT_STORAGE_LABEL = IS_WEB ? 'browser memory (this session)' : 'phone storage (files)';

let webSnapshots = []; // used on web only

/** The snapshots folder, created the first time it is needed. */
function getFolder() {
  const folder = new Directory(Paths.document, FOLDER_NAME);
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
  return folder;
}

async function readIndex() {
  const indexFile = new File(getFolder(), INDEX_FILE);
  if (!indexFile.exists) return [];
  try {
    const parsed = JSON.parse(await indexFile.text());
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return []; // damaged index -> start fresh instead of crashing
  }
}

async function writeIndex(list) {
  const indexFile = new File(getFolder(), INDEX_FILE);
  await indexFile.write(JSON.stringify(list)); // wait until the file is really written
}

/** READ — all saved snapshots, newest first (skips photos that were removed). */
export async function listSnapshots() {
  if (IS_WEB) return [...webSnapshots];
  const list = await readIndex();
  return list.filter((s) => new File(s.uri).exists).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * SAVE — copies the camera photo into the snapshots folder and records its
 * description. `photoUri` is the temporary URI returned by the camera.
 */
export async function saveSnapshot({ photoUri, description }) {
  const id = String(Date.now());
  const createdAt = new Date().toISOString();

  if (IS_WEB) {
    const entry = { id, uri: photoUri, description, createdAt };
    webSnapshots = [entry, ...webSnapshots];
    return entry;
  }

  const destination = new File(getFolder(), `snap-${id}.jpg`);
  await new File(photoUri).copy(destination);

  const entry = { id, uri: destination.uri, description, createdAt };
  const list = await readIndex();
  await writeIndex([entry, ...list]);
  return entry;
}

/** DELETE — removes the photo file and its entry from the index. */
export async function deleteSnapshot(id) {
  if (IS_WEB) {
    webSnapshots = webSnapshots.filter((s) => s.id !== id);
    return;
  }

  const list = await readIndex();
  const target = list.find((s) => s.id === id);
  if (target) {
    const photo = new File(target.uri);
    if (photo.exists) photo.delete();
  }
  await writeIndex(list.filter((s) => s.id !== id));
}
