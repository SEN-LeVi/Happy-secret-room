import { Ionicons } from '@expo/vector-icons';
import { Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, font, radius, spacing } from '../constants/theme';
import AppButton from './AppButton';

/** Bottom sheet with the full details of one suggested movie or series. */
export default function SuggestionDetails({ item, onClose, onAdd, inWatchlist, adding, canAdd }) {
  const isMovie = item?.type === 'movie';

  return (
    <Modal visible={Boolean(item)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close details" />
        {item ? (
          <SafeAreaView edges={['bottom']} style={styles.sheet}>
            <View style={styles.handle} />
            <ScrollView contentContainerStyle={styles.content}>
              <View style={styles.top}>
                <Image source={{ uri: item.posterLarge ?? item.poster }} style={styles.poster} resizeMode="cover" />
                <View style={styles.info}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.meta}>
                    {isMovie ? 'Movie' : 'Series'}
                    {item.year ? ` · ${item.year}` : ''}
                  </Text>
                  {item.rating ? (
                    <View style={styles.row}>
                      <Ionicons name="star" size={14} color={colors.star} />
                      <Text style={styles.rating}>{item.rating.toFixed(1)} / 10</Text>
                    </View>
                  ) : null}
                  {item.network ? <Text style={styles.meta}>{item.network}</Text> : null}
                  <View style={styles.genres}>
                    {item.genres.slice(0, 4).map((g) => (
                      <View key={g} style={styles.genreChip}>
                        <Text style={styles.genreText}>{g}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              <Text style={styles.summary}>{item.summary || 'No description available.'}</Text>
              <Text style={styles.source}>Source: {item.source}</Text>

              {canAdd ? (
                <AppButton
                  variant="cloud"
                  icon={inWatchlist ? 'checkmark-circle' : 'cloud-upload-outline'}
                  title={inWatchlist ? 'Already in your watchlist' : 'Add to Cloud Watchlist'}
                  onPress={onAdd}
                  loading={adding}
                  disabled={inWatchlist}
                />
              ) : null}
              <View style={styles.buttons}>
                {item.link ? (
                  <AppButton
                    style={{ flex: 1 }}
                    variant="secondary"
                    icon="open-outline"
                    title="More info"
                    onPress={() => Linking.openURL(item.link).catch(() => {})}
                  />
                ) : null}
                <AppButton style={{ flex: 1 }} variant="secondary" title="Close" onPress={onClose} />
              </View>
            </ScrollView>
          </SafeAreaView>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    maxHeight: '88%',
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg + 6,
    borderTopRightRadius: radius.lg + 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
  },
  content: { padding: spacing.lg, gap: spacing.md },
  top: { flexDirection: 'row', gap: spacing.md },
  poster: { width: 120, aspectRatio: 2 / 3, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
  info: { flex: 1, gap: 6 },
  title: { color: colors.text, fontSize: font.heading + 2, fontWeight: '900' },
  meta: { color: colors.textMuted, fontSize: font.small },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rating: { color: colors.text, fontWeight: '800', fontSize: font.small },
  genres: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  genreChip: { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  genreText: { color: colors.text, fontSize: font.tiny, fontWeight: '700' },
  summary: { color: colors.text, fontSize: font.body, lineHeight: 22, opacity: 0.9 },
  source: { color: colors.textMuted, fontSize: font.tiny },
  buttons: { flexDirection: 'row', gap: spacing.sm },
});
