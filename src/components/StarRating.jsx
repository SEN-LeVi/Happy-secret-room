import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../constants/theme';

/**
 * 1–5 star rating.
 * - With `onChange` it is interactive (Manage tab form).
 * - Without it, it only displays a value (lists, dashboard). Half stars are
 *   supported for display so the average rating can be shown precisely.
 */
export default function StarRating({ value = 0, onChange, size = 20 }) {
  const stars = [1, 2, 3, 4, 5];

  return (
    <View style={styles.row} accessibilityLabel={`Rating ${value} out of 5`}>
      {stars.map((star) => {
        let name = 'star-outline';
        if (value >= star) name = 'star';
        else if (value >= star - 0.5) name = 'star-half';

        const icon = (
          <Ionicons name={name} size={size} color={name === 'star-outline' ? colors.starEmpty : colors.star} />
        );

        if (!onChange) return <View key={star}>{icon}</View>;

        return (
          <Pressable
            key={star}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`${star} star${star > 1 ? 's' : ''}`}
            onPress={() => onChange(star)}
            style={styles.touch}
          >
            {icon}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  touch: { paddingHorizontal: 3 },
});
