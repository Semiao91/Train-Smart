import type { PropsWithChildren } from 'react';
import {
  CalendarDays,
  CalendarRange,
  CircleCheck,
  Dumbbell,
  Flag,
  Repeat,
} from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/theme';
import { daysPerWeek, sessionsPerCycle, weeksPerCycle } from '../services/schedule';

type Props = PropsWithChildren<{ cycle: number; week: number; completed: number }>;

export function ProgramSummary({ cycle, week, completed, children }: Readonly<Props>) {
  const progress = [
    { icon: Repeat, label: `Cycle ${cycle}` },
    { icon: Flag, label: `Week ${week}` },
    { icon: CircleCheck, label: `${completed} completed` },
  ];
  return (
    <Card style={styles.card}>
      <Text style={typography.title}>Upper / Lower</Text>
      <View style={styles.badges}>
        <Badge icon={CalendarRange} label={`${weeksPerCycle} weeks`} />
        <Badge icon={CalendarDays} label={`${daysPerWeek} days / week`} />
        <Badge icon={Dumbbell} label={`${sessionsPerCycle} workouts`} />
      </View>
      <View style={styles.progress}>
        {progress.map(({ icon: Icon, label }) => (
          <View key={label} style={styles.item}>
            <Icon size={18} color={colors.accent} />
            <Text style={styles.text}>{label}</Text>
          </View>
        ))}
      </View>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  progress: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.lg,
    rowGap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { color: colors.text, fontSize: 15, fontWeight: '600' },
});
