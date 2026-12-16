import { useEffect, useRef, type ComponentRef } from 'react';
import { Lock } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { schedule } from '../services/schedule';

type Props = {
  selectedIndex: number;
  unlocked: Set<number>;
  onSelect: (index: number) => void;
};

export function WeekSelector({ selectedIndex, unlocked, onSelect }: Readonly<Props>) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<number[]>([]);
  function reveal(index: number) {
    const x = positions.current[index];
    if (x !== undefined) scroll.current?.scrollTo({ x, animated: false });
  }
  useEffect(() => reveal(selectedIndex), [selectedIndex]);
  return (
    <ScrollView
      ref={scroll}
      onContentSizeChange={() => reveal(selectedIndex)}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {schedule.map((_, index) => {
        const locked = !unlocked.has(index);
        return (
          <Pressable
            key={index}
            onLayout={({ nativeEvent }) => {
              positions.current[index] = nativeEvent.layout.x;
              if (index === selectedIndex) reveal(index);
            }}
            accessibilityRole="button"
            disabled={locked}
            accessibilityState={{ selected: index === selectedIndex, disabled: locked }}
            onPress={() => onSelect(index)}
            style={[styles.week, locked && styles.locked, index === selectedIndex && styles.active]}
          >
            {locked && <Lock size={16} color={colors.muted} />}
            <Text style={typography.label}>Week {index + 1}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xs },
  week: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  locked: { opacity: 0.55 },
  active: { backgroundColor: colors.primary },
});
