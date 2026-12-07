/**
 * TAB 2 — MANAGE RECORDS (SQLite CREATE / UPDATE / DELETE)
 *
 * Works on the SAME "favorites" table that Tab 1 displays.
 *  - Create: fill the form -> "Save Favorite"  -> insertFavorite()
 *  - Update: tap "Edit" on a card -> form is filled -> "Update" -> updateFavorite()
 *  - Delete: tap "Delete" -> confirmation dialog -> deleteFavorite()
 * The form is validated (validateFavorite) before anything touches the DB,
 * and every action gives visible feedback (banner / field errors).
 */
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppButton from '../../components/AppButton';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import FavoriteCard from '../../components/FavoriteCard';
import FeedbackBanner from '../../components/FeedbackBanner';
import FormField, { FieldError, FieldLabel } from '../../components/FormField';
import ScreenContainer from '../../components/ScreenContainer';
import SegmentedControl from '../../components/SegmentedControl';
import StarRating from '../../components/StarRating';
import { FAVORITE_TYPES, LIMITS } from '../../constants/options';
import { colors, font, spacing } from '../../constants/theme';
import { deleteFavorite, getAllFavorites, insertFavorite, updateFavorite } from '../../database/sqlite';
import useFeedback from '../../hooks/useFeedback';
import { confirmAction } from '../../utils/confirm';
import { todayISO } from '../../utils/date';
import { validateFavorite } from '../../utils/validation';

const emptyForm = () => ({
  title: '',
  type: 'movie',
  showName: '',
  season: '',
  episodeNumber: '',
  rating: 0,
  watchedOn: todayISO(),
  note: '',
});

export default function ManageRecordsScreen() {
  const db = useSQLiteContext();
  const scrollRef = useRef(null);
  const { feedback, show } = useFeedback();

  const [favorites, setFavorites] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null); // null = create mode
  const [saving, setSaving] = useState(false);

  const isEditing = editingId !== null;

  const loadFavorites = useCallback(async () => {
    try {
      setFavorites(await getAllFavorites(db));
    } catch (e) {
      show('error', 'Could not load favorites from SQLite.');
      console.error(e);
    }
  }, [db, show]);

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [loadFavorites])
  );

  /** Updates one form field and clears that field's old error message. */
  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const resetForm = () => {
    setForm(emptyForm());
    setErrors({});
    setEditingId(null);
  };

  /* --------------------------- CREATE / UPDATE --------------------------- */
  const handleSubmit = async () => {
    const { isValid, errors: validationErrors, values } = validateFavorite(form);
    setErrors(validationErrors);

    if (!isValid) {
      show('error', 'Please fix the highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      if (isEditing) {
        const changed = await updateFavorite(db, editingId, values);
        if (changed === 0) throw new Error('Record not found — it may have been deleted.');
        show('success', `"${values.title}" was updated.`);
      } else {
        const newId = await insertFavorite(db, values);
        show('success', `"${values.title}" was saved to your secret room (ID #${newId}).`);
      }
      resetForm();
      await loadFavorites();
    } catch (e) {
      show('error', `Could not save: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  /* -------------------------------- EDIT -------------------------------- */
  const startEdit = (item) => {
    setEditingId(item.id);
    setErrors({});
    // Convert the DB row (snake_case, numbers) back into form values (strings)
    setForm({
      title: item.title,
      type: item.type,
      showName: item.show_name ?? '',
      season: item.season ? String(item.season) : '',
      episodeNumber: item.episode_number ? String(item.episode_number) : '',
      rating: item.rating,
      watchedOn: item.watched_on,
      note: item.note ?? '',
    });
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  /* ------------------------------- DELETE ------------------------------- */
  const confirmDelete = (item) => {
    confirmAction({
      title: 'Delete favorite?',
      message: `"${item.title}" will be removed from this device.`,
      onConfirm: async () => {
        try {
          await deleteFavorite(db, item.id);
          if (editingId === item.id) resetForm();
          show('success', `"${item.title}" was deleted.`);
          await loadFavorites();
        } catch (e) {
          show('error', `Could not delete: ${e.message}`);
        }
      },
    });
  };

  const isEpisode = form.type === 'episode';

  return (
    <ScreenContainer icon="create" title="Manage Records" subtitle="Add, edit or delete your local favorites">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* ------------------------------ FORM ------------------------------ */}
          <Card highlight={isEditing ? colors.primary : undefined} style={styles.formCard}>
            <Text style={styles.formTitle}>{isEditing ? `Editing favorite #${editingId}` : 'New favorite'}</Text>

            <FieldLabel required>Type</FieldLabel>
            <SegmentedControl options={FAVORITE_TYPES} value={form.type} onChange={(v) => setField('type', v)} />
            <FieldError>{errors.type}</FieldError>
            <View style={{ height: spacing.md }} />

            <FormField
              required
              label={isEpisode ? 'Episode title' : 'Movie title'}
              placeholder={isEpisode ? 'e.g. The Rains of Castamere' : 'e.g. Spirited Away'}
              value={form.title}
              onChangeText={(t) => setField('title', t)}
              error={errors.title}
              maxLength={LIMITS.titleMax}
            />

            {isEpisode ? (
              <>
                <FormField
                  required
                  label="Series name"
                  placeholder="e.g. Game of Thrones"
                  value={form.showName}
                  onChangeText={(t) => setField('showName', t)}
                  error={errors.showName}
                  maxLength={LIMITS.titleMax}
                />
                <View style={styles.row}>
                  <FormField
                    required
                    style={styles.flex}
                    label="Season"
                    placeholder="1"
                    keyboardType="number-pad"
                    value={form.season}
                    onChangeText={(t) => setField('season', t)}
                    error={errors.season}
                    maxLength={3}
                  />
                  <FormField
                    required
                    style={styles.flex}
                    label="Episode"
                    placeholder="9"
                    keyboardType="number-pad"
                    value={form.episodeNumber}
                    onChangeText={(t) => setField('episodeNumber', t)}
                    error={errors.episodeNumber}
                    maxLength={3}
                  />
                </View>
              </>
            ) : null}

            <FieldLabel required>My rating</FieldLabel>
            <StarRating value={form.rating} onChange={(v) => setField('rating', v)} size={32} />
            <FieldError>{errors.rating}</FieldError>
            <View style={{ height: spacing.md }} />

            <FormField
              required
              label="Watched on"
              placeholder="YYYY-MM-DD"
              value={form.watchedOn}
              onChangeText={(t) => setField('watchedOn', t)}
              error={errors.watchedOn}
              hint="Format YYYY-MM-DD — cannot be in the future"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />

            <FormField
              label="Secret note (optional)"
              placeholder="Why do you love it?"
              value={form.note}
              onChangeText={(t) => setField('note', t)}
              error={errors.note}
              hint={`${form.note.length}/${LIMITS.noteMax}`}
              multiline
              maxLength={LIMITS.noteMax}
            />

            <AppButton
              icon={isEditing ? 'save-outline' : 'add-circle-outline'}
              title={isEditing ? 'Update Favorite' : 'Save Favorite'}
              onPress={handleSubmit}
              loading={saving}
            />
            {isEditing ? (
              <AppButton variant="ghost" title="Cancel editing" onPress={resetForm} style={{ marginTop: spacing.sm }} />
            ) : null}
          </Card>

          {/* ------------------------------ LIST ------------------------------ */}
          <Text style={styles.sectionTitle}>Saved favorites ({favorites.length})</Text>

          {favorites.length === 0 ? (
            <EmptyState icon="heart-outline" title="Nothing here yet" message="Your saved favorites will appear here." />
          ) : (
            favorites.map((item) => (
              <FavoriteCard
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
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  sectionTitle: { color: colors.text, fontSize: font.heading, fontWeight: '800', marginBottom: spacing.md },
});
