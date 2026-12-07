/**
 * TAB 3 — CLOUD RECORDS (Firestore CREATE / UPDATE / DELETE)
 *
 * A different entity from SQLite: the WATCHLIST ("movies I plan to watch"),
 * stored in its own Firestore collection "watchlist" with its own fields:
 *   title, genre, platform, priority, reason, createdAt, updatedAt
 *
 *  - Create: addDoc()    -> Firestore generates the document ID
 *  - Update: updateDoc() -> uses the document ID of the item being edited
 *  - Delete: deleteDoc() -> uses the document ID of the tapped item
 * The list is read with onSnapshot (live), so after every change you can
 * also see the same result in the Firebase console.
 */
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AppButton from '../../components/AppButton';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import FeedbackBanner from '../../components/FeedbackBanner';
import FormField, { FieldError, FieldLabel } from '../../components/FormField';
import ScreenContainer from '../../components/ScreenContainer';
import SegmentedControl from '../../components/SegmentedControl';
import WatchItemCard from '../../components/WatchItemCard';
import { LIMITS, WATCH_PLATFORMS, WATCH_PRIORITIES } from '../../constants/options';
import { colors, font, spacing } from '../../constants/theme';
import useFeedback from '../../hooks/useFeedback';
import { isFirebaseConfigured } from '../../services/firebase';
import {
  addWatchItem,
  deleteWatchItem,
  friendlyFirestoreError,
  subscribeToWatchlist,
  updateWatchItem,
} from '../../services/watchlistService';
import { confirmAction } from '../../utils/confirm';
import { validateWatchItem } from '../../utils/validation';

const emptyForm = () => ({ title: '', genre: '', platform: '', priority: 'Medium', reason: '' });

export default function CloudRecordsScreen() {
  const scrollRef = useRef(null);
  const { feedback, show } = useFeedback(4500);

  const [items, setItems] = useState([]);
  const [listLoading, setListLoading] = useState(isFirebaseConfigured);
  const [listError, setListError] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null); // Firestore document ID
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const isEditing = editingId !== null;

  // Start listening to the collection once; stop when the screen unmounts
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;

    const unsubscribe = subscribeToWatchlist(
      (docs) => {
        setItems(docs);
        setListError(null);
        setListLoading(false);
      },
      (error) => {
        setListError(friendlyFirestoreError(error));
        setListLoading(false);
      }
    );
    return unsubscribe;
  }, []);

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const resetForm = () => {
    setForm(emptyForm());
    setErrors({});
    setEditingId(null);
  };

  /* ------------------------ INSERT / UPDATE (by ID) ------------------------ */
  const handleSubmit = async () => {
    const { isValid, errors: validationErrors, values } = validateWatchItem(form);
    setErrors(validationErrors);

    if (!isValid) {
      show('error', 'Please fix the highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      if (isEditing) {
        await updateWatchItem(editingId, values);
        show('success', `Cloud document updated (ID ${editingId}).`);
      } else {
        const newId = await addWatchItem(values);
        show('success', `"${values.title}" added to your cloud watchlist (ID ${newId}).`);
      }
      resetForm();
    } catch (e) {
      show('error', friendlyFirestoreError(e));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setErrors({});
    setForm({
      title: item.title ?? '',
      genre: item.genre ?? '',
      platform: item.platform ?? '',
      priority: item.priority ?? 'Medium',
      reason: item.reason ?? '',
    });
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  /* ------------------------------ DELETE (by ID) ------------------------------ */
  const confirmDelete = (item) => {
    confirmAction({
      title: 'Delete from cloud?',
      message: `"${item.title}" will be deleted from Firestore.`,
      onConfirm: async () => {
        setDeletingId(item.id);
        try {
          await deleteWatchItem(item.id);
          if (editingId === item.id) resetForm();
          show('success', `Cloud document ${item.id} deleted.`);
        } catch (e) {
          show('error', friendlyFirestoreError(e));
        } finally {
          setDeletingId(null);
        }
      },
    });
  };

  /* ------------------- Firebase keys missing -> setup help ------------------- */
  if (!isFirebaseConfigured) {
    return (
      <ScreenContainer icon="cloud" iconColor={colors.cloud} title="Cloud Records" subtitle="Your watchlist in Firestore">
        <ScrollView contentContainerStyle={styles.content}>
          <Card highlight={colors.warning}>
            <Text style={styles.formTitle}>Connect Firebase first</Text>
            <Text style={styles.help}>
              1. Create a Firebase project and a Cloud Firestore database.{'\n'}
              2. Copy .env.example to .env and paste your web app keys.{'\n'}
              3. Restart Expo with: npx expo start --clear
            </Text>
          </Card>
        </ScrollView>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      icon="cloud"
      iconColor={colors.cloud}
      title="Cloud Records"
      subtitle="Your watchlist, saved in Cloud Firestore"
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Card highlight={isEditing ? colors.cloud : undefined} style={styles.formCard}>
            <Text style={styles.formTitle}>{isEditing ? 'Edit watchlist item' : 'Add to watchlist'}</Text>
            {isEditing ? <Text style={styles.editingId}>Document ID: {editingId}</Text> : null}

            <FormField
              required
              label="Title"
              placeholder="e.g. Dune: Part Three"
              value={form.title}
              onChangeText={(t) => setField('title', t)}
              error={errors.title}
              maxLength={LIMITS.titleMax}
            />

            <FormField
              required
              label="Genre"
              placeholder="e.g. Sci-Fi"
              value={form.genre}
              onChangeText={(t) => setField('genre', t)}
              error={errors.genre}
              maxLength={LIMITS.genreMax}
            />

            <FieldLabel required>Where will I watch it?</FieldLabel>
            <SegmentedControl
              wrap
              accent={colors.cloud}
              options={WATCH_PLATFORMS}
              value={form.platform}
              onChange={(v) => setField('platform', v)}
              hasError={Boolean(errors.platform)}
            />
            <FieldError>{errors.platform}</FieldError>
            <View style={{ height: spacing.md }} />

            <FieldLabel required>Priority</FieldLabel>
            <SegmentedControl
              accent={colors.cloud}
              options={WATCH_PRIORITIES}
              value={form.priority}
              onChange={(v) => setField('priority', v)}
            />
            <FieldError>{errors.priority}</FieldError>
            <View style={{ height: spacing.md }} />

            <FormField
              label="Why I want to watch it (optional)"
              placeholder="A friend recommended it…"
              value={form.reason}
              onChangeText={(t) => setField('reason', t)}
              error={errors.reason}
              hint={`${form.reason.length}/${LIMITS.noteMax}`}
              multiline
              maxLength={LIMITS.noteMax}
            />

            <AppButton
              variant="cloud"
              icon={isEditing ? 'cloud-upload-outline' : 'add-circle-outline'}
              title={isEditing ? 'Update in Cloud' : 'Add to Cloud'}
              onPress={handleSubmit}
              loading={saving}
            />
            {isEditing ? (
              <AppButton variant="ghost" title="Cancel editing" onPress={resetForm} style={{ marginTop: spacing.sm }} />
            ) : null}
          </Card>

          <Text style={styles.sectionTitle}>Cloud watchlist ({items.length})</Text>

          {listError ? <Text style={styles.error}>{listError}</Text> : null}

          {listLoading ? (
            <ActivityIndicator color={colors.cloud} style={{ marginTop: spacing.lg }} />
          ) : items.length === 0 ? (
            <EmptyState
              icon="cloud-outline"
              title="Watchlist is empty"
              message="Add a movie or show you plan to watch. It is stored in Firestore, separate from your local favorites."
            />
          ) : (
            items.map((item) => (
              <WatchItemCard
                key={item.id}
                item={item}
                highlighted={item.id === editingId}
                actions={
                  <>
                    <AppButton
                      small
                      style={styles.flex}
                      variant="secondary"
                      icon="pencil"
                      title="Edit"
                      onPress={() => startEdit(item)}
                    />
                    <AppButton
                      small
                      style={styles.flex}
                      variant="danger"
                      icon="trash-outline"
                      title="Delete"
                      loading={deletingId === item.id}
                      onPress={() => confirmDelete(item)}
                    />
                  </>
                }
              />
            ))
          )}
        </ScrollView>
        {/* Floating message, always visible even when scrolled down */}
        <FeedbackBanner feedback={feedback} />
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  formCard: { marginBottom: spacing.xl },
  formTitle: { color: colors.text, fontSize: font.heading, fontWeight: '800', marginBottom: spacing.md },
  editingId: { color: colors.cloud, fontSize: font.tiny, marginTop: -spacing.sm, marginBottom: spacing.md },
  sectionTitle: { color: colors.text, fontSize: font.heading, fontWeight: '800', marginBottom: spacing.md },
  flex: { flex: 1 },
  error: { color: colors.danger, marginBottom: spacing.md },
  help: { color: colors.text, lineHeight: 22 },
});
