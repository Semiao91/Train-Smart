import { ChevronRight, Dumbbell } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/theme';
import { workouts } from '../data/workouts';
import type { Session } from '../services/schedule';

type Props = { session: Session; onSelect: (session: Session) => void; status?: string };

export function WorkoutCard({ session, onSelect, status }: Props) {
  const { day, workout } = session;
  return (
    <Pressable accessibilityRole="button" onPress={() => onSelect(session)}>
      {({ pressed }) => (
        <Card style={[styles.row, pressed && styles.pressed]}>
          <Dumbbell size={22} color={colors.accent} />
          <View style={styles.description}>
            <Text style={typography.label}>{workout}</Text>
            <Text style={typography.detail}>
              Day {day} / {workouts[workout].length} exercises
            </Text>
            {status && <Text style={typography.detail}>{status}</Text>}
          </View>
          <ChevronRight size={20} color={colors.muted} />
        </Card>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  description: { flex: 1, gap: spacing.xs },
  pressed: { borderColor: colors.accent },
});
