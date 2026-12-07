import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '../constants/theme';

/** One "watch later" snapshot: photo, description, date and a delete button. */
export default function SnapshotCard({ snapshot, onDelete }) {
  const date = new Date(snapshot.createdAt);
  const dateLabel = Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <View style={styles.card}>
      <Image source={{ uri: snapshot.uri }} style={styles.photo} resizeMode="cover" accessibilityLabel="Saved snapshot" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete snapshot"
        hitSlop={8}
        onPress={onDelete}
        style={styles.deleteButton}
      >
        <Ionicons name="trash" size={15} color={colors.danger} />
      </Pressable>
      <View style={styles.body}>
        <Text style={[styles.description, !snapshot.description && styles.noDescription]} numberOfLines={3}>
          {snapshot.description || 'No description'}
        </Text>
        <Text style={styles.date}>{dateLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 150,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  photo: { width: '100%', aspectRatio: 3 / 4, backgroundColor: '#000' },
  deleteButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(18,14,31,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: spacing.sm, gap: 4 },
  description: { color: colors.text, fontSize: font.small, lineHeight: 18 },
  noDescription: { color: colors.textMuted, fontStyle: 'italic' },
  date: { color: colors.textMuted, fontSize: font.tiny },
});
