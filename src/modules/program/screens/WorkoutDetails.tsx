import { ArrowLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/theme';
import { workouts } from '../data/workouts';
import type { Session } from '../services/schedule';

type Props = { session: Session; onBack: () => void };

export function WorkoutDetails({ session: { week, day, workout }, onBack }: Props) {
  const exercises = workouts[workout];
  const totalSets = exercises.reduce((total, exercise) => total + exercise.sets, 0);

  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
        <ArrowLeft color={colors.accent} size={22} />
        <Text style={typography.label}>Back to week {week}</Text>
      </Pressable>
      <Text style={typography.brand}>
        WEEK {week} / DAY {day}
      </Text>
      <Text accessibilityRole="header" style={typography.title}>
        {workout}
      </Text>
      <Text style={typography.detail}>
        {exercises.length} exercises / {totalSets} sets
      </Text>
      {exercises.map(({ name, sets, reps: [min, max] }, index) => (
        <Card key={name} style={styles.row} accessible>
          <Text style={typography.brand}>{index + 1}</Text>
          <View style={styles.description}>
            <Text style={typography.label}>{name}</Text>
            <Text style={typography.detail}>
              {sets} {sets === 1 ? 'set' : 'sets'}: {min}-{max} reps
            </Text>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 48 },
  row: { flexDirection: 'row', gap: spacing.md },
  description: { flex: 1, gap: spacing.xs },
});
