import { Dumbbell } from 'lucide-react-native';
import { StyleSheet, Text } from 'react-native';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/theme';
import type { sessionAt } from '../services/schedule';

type Props = Pick<ReturnType<typeof sessionAt>, 'day' | 'workout'>;

export function WorkoutCard({ day, workout }: Props) {
  return (
    <Card style={styles.row} accessible>
      <Dumbbell size={22} color={colors.accent} />
      <Text style={typography.detail}>Day {day}</Text>
      <Text style={typography.label}>{workout}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' },
});
