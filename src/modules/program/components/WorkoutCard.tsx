import { ChevronRight, CircleCheck, Lock } from 'lucide-react-native';
import { formatDuration, type Entry } from '@/modules/workout/services/log';
import { WorkoutCover } from './ExercisePhoto';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/theme';
import { workouts } from '../data/workouts';
import type { Session } from '../services/schedule';
import { Badge } from '@/components/ui/Badge';

type Props = {
  session: Session;
  onSelect: (session: Session) => void;
  entry?: Entry;
  current: boolean;
};

export function WorkoutCard({ session, onSelect, entry, current }: Props) {
  const { day, workout } = session;
  const locked = !entry && !current;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={locked}
      accessibilityState={{ disabled: locked }}
      onPress={() => onSelect(session)}
    >
      {({ pressed }) => (
        <Card
          style={[styles.row, locked && styles.locked, (pressed || current) && styles.highlight]}
        >
          <WorkoutCover workout={workout} compact />
          <View style={styles.description}>
            <Text style={typography.label}>{workout}</Text>
            {current && !entry && <Text style={typography.brand}>Up next</Text>}
            <View style={styles.badges}>
              <Badge label={`Day ${day}`} />
              <Badge label={`${workouts[workout].length} exercises`} />
            </View>
            {entry && (
              <Text style={typography.detail}>
                {entry.finished === null
                  ? 'In progress'
                  : `Completed / ${formatDuration(entry.finished - entry.started)}`}
              </Text>
            )}
          </View>
          {locked ? (
            <Lock size={20} color={colors.muted} />
          ) : entry && entry.finished !== null ? (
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
  highlight: { borderColor: colors.accent },
  locked: { opacity: 0.55 },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
