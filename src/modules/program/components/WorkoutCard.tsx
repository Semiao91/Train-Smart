import { ChevronRight, CircleCheck } from 'lucide-react-native';
import { formatDuration, type Entry } from '@/modules/workout/services/log';
import { WorkoutCover } from './ExercisePhoto';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/theme';
import { workouts } from '../data/workouts';
import type { Session } from '../services/schedule';

type Props = { session: Session; onSelect: (session: Session) => void; entry?: Entry };

export function WorkoutCard({ session, onSelect, entry }: Props) {
  const { day, workout } = session;
  return (
    <Pressable accessibilityRole="button" onPress={() => onSelect(session)}>
      {({ pressed }) => (
        <Card style={[styles.row, pressed && styles.pressed]}>
          <WorkoutCover workout={workout} compact />
          <View style={styles.description}>
            <Text style={typography.label}>{workout}</Text>
            <Text style={typography.detail}>
              Day {day} / {workouts[workout].length} exercises
            </Text>
            {entry && (
              <Text style={typography.detail}>
                {entry.finished === null
                  ? 'In progress'
                  : `Completed / ${formatDuration(entry.finished - entry.started)}`}
              </Text>
            )}
          </View>
          {entry && entry.finished !== null ? (
            <CircleCheck size={26} fill={colors.primary} color={colors.surface} />
          ) : (
            <ChevronRight size={20} color={colors.muted} />
          )}
        </Card>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm },
  description: { flex: 1, gap: spacing.xs },
  pressed: { borderColor: colors.accent },
});
