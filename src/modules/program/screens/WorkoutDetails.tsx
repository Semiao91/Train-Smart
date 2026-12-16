import { ArrowLeft } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '@/components/ui/ActionButton';
import { Duration } from '@/modules/workout/components/Duration';
import { ExerciseModal } from '@/modules/workout/components/ExerciseModal';
import {
  cancelEmptyWorkout,
  finishWorkout,
  getSets,
  sessionId,
  startWorkout,
  type Entry,
} from '@/modules/workout/services/log';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/theme';
import { workouts } from '../data/workouts';
import { ExercisePhoto, photoCredits, WorkoutCover } from '../components/ExercisePhoto';
import type { Session } from '../services/schedule';

type Props = {
  session: Session;
  entry?: Entry;
  busy: boolean;
  onChange: () => void;
  onBack: () => void;
};

export function WorkoutDetails({ session, entry, busy, onChange, onBack }: Props) {
  const db = useSQLiteContext();
  const { week, day, workout } = session;
  const id = sessionId(session);
  const active = entry?.finished === null;
  const [saved, setSaved] = useState(() => getSets(db, id));
  const [selected, setSelected] = useState<number | null>(null);
  const exercises = workouts[workout];
  const totalSets = exercises.reduce((total, exercise) => total + exercise.sets, 0);

  function change(action: () => void) {
    try {
      action();
      onChange();
    } catch (error) {
      Alert.alert('Workout could not be updated', String(error));
    }
  }
  function finish() {
    const message =
      saved.length < totalSets
        ? `Only ${saved.length} of ${totalSets} sets saved. Finish without the remaining sets?`
        : `Save all ${totalSets} sets and stop the timer?`;
    Alert.alert('Finish workout?', message, [
      { text: 'Keep training', style: 'cancel' },
      { text: 'Finish', onPress: () => change(() => finishWorkout(db, id)) },
    ]);
  }
  const footer = (
    <View style={styles.footer}>
      {entry && <Duration entry={entry} />}
      {!entry && (
        <ActionButton
          label={busy ? 'Another workout is active' : 'Start Workout'}
          disabled={busy}
          onPress={() => change(() => startWorkout(db, id))}
        />
      )}
      {active && (
        <>
          {saved.length === 0 && (
            <Pressable
              accessibilityRole="button"
              style={styles.back}
              onPress={() => change(() => cancelEmptyWorkout(db, id))}
            >
              <Text style={typography.detail}>Cancel empty workout</Text>
            </Pressable>
          )}
          <ActionButton
            label={`Finish Workout (${saved.length}/${totalSets})`}
            disabled={!saved.length}
            onPress={finish}
          />
        </>
      )}
      {entry && !active && <ActionButton label="Back to program" onPress={onBack} />}
    </View>
  );

  return (
    <Screen footer={footer}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
        <ArrowLeft color={colors.accent} size={22} />
        <Text style={typography.label}>Back to week {week}</Text>
      </Pressable>
      <WorkoutCover workout={workout} />
      <Text style={typography.brand}>
        WEEK {week} / DAY {day}
      </Text>
      <Text accessibilityRole="header" style={typography.title}>
        {workout}
      </Text>
      <Text style={typography.detail}>
        {exercises.length} exercises / {totalSets} sets
      </Text>
      {active && <Text style={typography.detail}>Tap an exercise to log sets.</Text>}
      {exercises.map(({ name, sets, reps: [min, max] }, index) => {
        const logged = saved.filter((set) => set.exercise === name);
        const card = (
          <Card key={name} style={styles.row} accessible>
            <ExercisePhoto name={name} position={index + 1} />
            <View style={styles.description}>
              <Text style={typography.label}>{name}</Text>
              <Text style={typography.detail}>
                {sets} {sets === 1 ? 'set' : 'sets'}: {min}-{max} reps
              </Text>
              {logged.map((set) => (
                <Text key={set.position} style={typography.label}>
                  Set {set.position}: {set.kg} kg x {set.reps} reps
                </Text>
              ))}
            </View>
          </Card>
        );
        return active ? (
          <Pressable key={name} accessibilityRole="button" onPress={() => setSelected(index)}>
            {card}
          </Pressable>
        ) : (
          card
        );
      })}
      <Pressable
        accessibilityRole="button"
        style={styles.back}
        onPress={() => Alert.alert('Photo credits', photoCredits)}
      >
        <Text style={typography.detail}>Photo credits</Text>
      </Pressable>
      {entry && active && selected !== null && (
        <ExerciseModal
          entry={entry}
          exercise={exercises[selected]}
          saved={saved.filter((set) => set.exercise === exercises[selected].name)}
          onSaved={() => setSaved(getSets(db, id))}
          onClose={() => setSelected(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { padding: spacing.md, gap: spacing.xs },
  back: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 48 },
  row: { flexDirection: 'row', gap: spacing.md },
  description: { flex: 1, gap: spacing.xs },
});
