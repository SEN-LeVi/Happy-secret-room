/**
 * "Secret Snapshot" — the permission-based Dashboard tool (CAMERA).
 *
 * Idea: see a poster, trailer or ticket for a movie/series you want to watch
 * later? Snap it, write a short description, and save it. Saved snapshots
 * appear in the My Favorites tab under "Watch-later snapshots".
 *
 * Independence from the databases (lab requirement):
 *   - it does NOT import or use SQLite or Firestore code
 *   - it does NOT create or change any favorite or watchlist record
 *   - photos + descriptions are saved as FILES in the app's private storage
 *     (services/snapshotStorage.js), a separate place from both databases
 *
 * Permission flow:
 *   1. Check current permission (getCameraPermissionsAsync) — no popup.
 *   2. If not granted, ask (requestCameraPermissionsAsync) — system popup.
 *   3. If denied, show a clear message + "Open Settings" button instead of
 *      crashing. If the OS will not show the popup again (canAskAgain=false),
 *      the only way is the phone settings, so we offer Linking.openSettings().
 */
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { LIMITS } from '../constants/options';
import { colors, font, radius, spacing } from '../constants/theme';
import { SNAPSHOT_STORAGE_LABEL, saveSnapshot } from '../services/snapshotStorage';
import { showMessage } from '../utils/confirm';
import { validateSnapshotDescription } from '../utils/validation';
import AppButton from './AppButton';
import Card from './Card';
import FormField from './FormField';

const STATUS_INFO = {
  undetermined: { label: 'Not asked yet', color: colors.textMuted, icon: 'help-circle-outline' },
  granted: { label: 'Camera allowed', color: colors.success, icon: 'checkmark-circle' },
  denied: { label: 'Camera denied', color: colors.danger, icon: 'close-circle' },
  checking: { label: 'Checking…', color: colors.textMuted, icon: 'time-outline' },
};

// Phones have an app settings screen; a web browser does not.
const CAN_OPEN_SETTINGS = Platform.OS !== 'web';

function openPhoneSettings() {
  Linking.openSettings().catch(() => {
    // Rare, but never crash if the settings screen cannot be opened
  });
}

export default function SecretSnapshot() {
  const router = useRouter();

  const [status, setStatus] = useState('checking');
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [photo, setPhoto] = useState(null); // temporary URI from the camera
  const [description, setDescription] = useState('');
  const [descriptionError, setDescriptionError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [savedMessage, setSavedMessage] = useState(null);

  // Read the current permission without showing a popup when the tool appears
  useEffect(() => {
    let active = true;
    ImagePicker.getCameraPermissionsAsync()
      .then((res) => {
        if (!active) return;
        setStatus(res.status);
        setCanAskAgain(res.canAskAgain);
      })
      .catch(() => active && setStatus('undetermined'));
    return () => {
      active = false;
    };
  }, []);

  /** Returns true if we are allowed to use the camera (asks if needed). */
  const ensurePermission = useCallback(async () => {
    const current = await ImagePicker.getCameraPermissionsAsync();
    if (current.granted) {
      setStatus('granted');
      return true;
    }

    const asked = await ImagePicker.requestCameraPermissionsAsync();
    setStatus(asked.status);
    setCanAskAgain(asked.canAskAgain);

    if (!asked.granted) {
      // Denial is handled gracefully: explain, offer settings, never crash.
      showMessage(
        'Camera permission needed',
        'Secret Snapshot needs the camera to photograph a poster or ticket. ' +
          'You can still use every other part of the app without it.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: openPhoneSettings },
        ]
      );
      return false;
    }
    return true;
  }, []);

  const takeSnapshot = useCallback(async () => {
    setError(null);
    setSavedMessage(null);
    setBusy(true);
    try {
      const allowed = await ensurePermission();
      if (!allowed) return;

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.6, // smaller file; it is a quick visual reminder
      });

      if (result.canceled) return; // user closed the camera — nothing to do

      setPhoto(result.assets[0].uri);
    } catch (e) {
      // e.g. emulator / simulator without a camera
      setError(e?.message ?? 'The camera could not be opened on this device.');
    } finally {
      setBusy(false);
    }
  }, [ensurePermission]);

  const resetTool = () => {
    setPhoto(null);
    setDescription('');
    setDescriptionError(null);
  };

  /** Validates the description, then saves photo + description to phone storage. */
  const handleSave = async () => {
    const check = validateSnapshotDescription(description);
    if (!check.isValid) {
      setDescriptionError(check.error);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await saveSnapshot({ photoUri: photo, description: check.description });
      resetTool();
      setSavedMessage('Saved! You can find it in My Favorites → Watch-later snapshots.');
    } catch (e) {
      setError(`Could not save the snapshot: ${e?.message ?? 'unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  const info = STATUS_INFO[status] ?? STATUS_INFO.undetermined;
  const isDenied = status === 'denied';

  return (
    <Card highlight={colors.accent}>
      <View style={styles.header}>
        <View style={styles.iconBubble}>
          <Ionicons name="camera" size={20} color={colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Secret Snapshot</Text>
          <Text style={styles.subtitle}>Snap a poster or trailer, add a note, and watch it later</Text>
        </View>
      </View>

      <View style={[styles.statusChip, { borderColor: info.color }]}>
        <Ionicons name={info.icon} size={14} color={info.color} />
        <Text style={[styles.statusText, { color: info.color }]}>{info.label}</Text>
      </View>

      {photo ? (
        <>
          <View style={styles.frame}>
            <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" accessibilityLabel="Your snapshot" />
          </View>

          <FormField
            style={{ marginTop: spacing.md }}
            label="Short description (optional)"
            placeholder="e.g. Dune 3 poster — watch it with friends"
            value={description}
            onChangeText={(t) => {
              setDescription(t);
              if (descriptionError) setDescriptionError(null);
            }}
            error={descriptionError}
            hint={`${description.length}/${LIMITS.snapshotDescriptionMax}`}
            maxLength={LIMITS.snapshotDescriptionMax}
            multiline
          />

          <AppButton
            icon="heart"
            title="Save to My Favorites"
            onPress={handleSave}
            loading={saving}
          />
          <View style={[styles.actions, { marginTop: spacing.sm }]}>
            <AppButton style={{ flex: 1 }} small variant="secondary" icon="refresh" title="Retake" onPress={takeSnapshot} />
            <AppButton style={{ flex: 1 }} small variant="danger" icon="close" title="Discard" onPress={resetTool} />
          </View>
        </>
      ) : (
        <>
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={40} color={colors.starEmpty} />
            <Text style={styles.placeholderText}>No snapshot yet</Text>
          </View>
          <View style={styles.actions}>
            <AppButton style={{ flex: 1 }} icon="camera-outline" title="Take Snapshot" onPress={takeSnapshot} loading={busy} />
          </View>
        </>
      )}

      {savedMessage ? (
        <View style={styles.savedBox}>
          <Ionicons name="checkmark-circle" size={18} color={colors.success} />
          <Text style={styles.savedText}>{savedMessage}</Text>
          <AppButton small variant="secondary" title="Open" onPress={() => router.navigate('/')} />
        </View>
      ) : null}

      {isDenied ? (
        <View style={styles.deniedBox}>
          <Text style={styles.deniedText}>
            Camera access is turned off.{' '}
            {canAskAgain
              ? 'Tap "Take Snapshot" to be asked again.'
              : CAN_OPEN_SETTINGS
                ? 'Enable it from your phone settings to use this tool.'
                : 'Allow the camera in your browser site settings to use this tool.'}
          </Text>
          {!canAskAgain && CAN_OPEN_SETTINGS ? (
            <AppButton
              small
              variant="secondary"
              icon="settings-outline"
              title="Open Settings"
              onPress={openPhoneSettings}
            />
          ) : null}
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.note}>
        Snapshots are saved in {SNAPSHOT_STORAGE_LABEL}, separate from SQLite and Firestore. This tool never creates or
        changes a favorite or watchlist record.
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: 'rgba(155,123,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.text, fontSize: font.heading, fontWeight: '800' },
  subtitle: { color: colors.textMuted, fontSize: font.small, marginTop: 2 },
  statusChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    marginTop: spacing.md,
  },
  statusText: { fontSize: font.tiny, fontWeight: '700' },
  frame: {
    marginTop: spacing.md,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: '#000',
  },
  photo: { width: '100%', aspectRatio: 3 / 4 },
  placeholder: {
    marginTop: spacing.md,
    height: 150,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  placeholderText: { color: colors.textMuted, fontSize: font.small },
  savedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: 'rgba(74,222,128,0.1)',
  },
  savedText: { color: colors.text, fontSize: font.small, flex: 1, lineHeight: 19 },
  deniedBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,107,129,0.1)',
    gap: spacing.sm,
  },
  deniedText: { color: colors.text, fontSize: font.small, lineHeight: 19 },
  error: { color: colors.danger, fontSize: font.small, marginTop: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  note: { color: colors.textMuted, fontSize: font.tiny, marginTop: spacing.md, lineHeight: 15 },
});
