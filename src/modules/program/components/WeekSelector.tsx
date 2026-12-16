import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { schedule } from '../services/schedule';

type Props = {
  selectedIndex: number;
  onSelect: (index: number) => void;
};

export function WeekSelector({ selectedIndex, onSelect }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {schedule.map((_, index) => (
        <Pressable
          key={index}
          accessibilityRole="button"
          accessibilityState={{ selected: index === selectedIndex }}
          onPress={() => onSelect(index)}
          style={[styles.week, index === selectedIndex && styles.active]}
        >
          <Text style={typography.label}>Week {index + 1}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xs },
  week: { padding: spacing.md, borderRadius: radius.sm, backgroundColor: colors.surface },
  active: { backgroundColor: colors.primary },
});
