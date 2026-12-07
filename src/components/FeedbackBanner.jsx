import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, font, radius, spacing } from '../constants/theme';

const TYPES = {
  success: { color: colors.success, icon: 'checkmark-circle' },
  error: { color: colors.danger, icon: 'alert-circle' },
  info: { color: colors.cloud, icon: 'information-circle' },
};

/**
 * Message after an action: "Saved!", "Deleted", or an error.
 * It floats over the top of the screen (absolute position), so it is always
 * visible, even when the user has scrolled down to the list.
 */
export default function FeedbackBanner({ feedback }) {
  if (!feedback) return null;
  const t = TYPES[feedback.type] ?? TYPES.info;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <View style={[styles.banner, { borderColor: t.color }]} accessibilityLiveRegion="polite">
        <Ionicons name={t.icon} size={20} color={t.color} />
        <Text style={styles.text}>{feedback.message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 10,
    elevation: 10,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  text: { color: colors.text, fontSize: font.small, flex: 1, lineHeight: 19 },
});
