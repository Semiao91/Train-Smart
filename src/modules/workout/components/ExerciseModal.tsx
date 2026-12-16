import { useState, type ReactNode } from 'react';
import { Alert, Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { ActionButton } from '@/components/ui/ActionButton';
import { colors, spacing, radius, typography } from '@/theme';
import { previousSets, saveSet, type LoggedSet, type Entry } from '../services/log';
import { Duration } from './Duration';
import { ExercisePhoto } from '@/modules/program/components/ExercisePhoto';

type Props = {
  entry: Entry;
  exercise: { name: string; sets: number; reps: readonly [number, number] };
  saved: LoggedSet[];
  onSaved: () => void;
  onClose: () => void;
  timer?: ReactNode;
};

export function ExerciseModal({
  entry,
  exercise,
  saved,
  onSaved,
  onClose,
  timer,
}: Readonly<Props>) {
  const db = useSQLiteContext();
  const [previous] = useState(() => previousSets(db, exercise.name));
  const [rows, setRows] = useState(() =>
    Array.from({ length: exercise.sets }, (_, index) => {
      const position = index + 1;
      const set = saved.find((item) => item.position === position);
      return {
        position,
        kg: set ? String(set.kg) : '',
        reps: set ? String(set.reps) : '',
        dirty: false,
      };
    }),
  );

  function update(
    position: number,
    patch: Partial<Pick<(typeof rows)[number], 'kg' | 'reps' | 'dirty'>>,
  ) {
    setRows((current) =>
      current.map((row) => (row.position === position ? { ...row, dirty: true, ...patch } : row)),
    );
  }
  function close() {
    if (!rows.some((row) => row.dirty)) return onClose();
    Alert.alert('Discard unsaved edits?', 'Saved sets will be kept.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard edits', style: 'destructive', onPress: onClose },
    ]);
  }
  function submit(row: (typeof rows)[number]) {
    try {
      saveSet(db, entry.id, exercise.name, row.position, row.kg, row.reps);
      update(row.position, { dirty: false });
      onSaved();
    } catch (error) {
      Alert.alert('Could not save set', String(error));
    }
  }
  return (
    <Modal animationType="slide" onRequestClose={close}>
      <Screen
        footer={
          <View style={styles.footer}>
            {timer}
            <ActionButton label="Back to workout" onPress={close} />
          </View>
        }
      >
        <Duration entry={entry} />
        <Text accessibilityRole="header" style={typography.heading}>
          {exercise.name}
        </Text>
        <ExercisePhoto name={exercise.name} />
        <Text style={typography.detail}>
          Target: {exercise.reps.join('-')} reps / Use 0 kg for bodyweight
        </Text>
        {rows.map((row) => {
          const last = previous.find((set) => set.position === row.position);
          const completed = saved.some((set) => set.position === row.position);
          return (
            <Card key={row.position}>
              <Text style={typography.label}>
                Set {row.position}
                {completed ? ' / Saved' : ''}
              </Text>
              {last && (
                <Text style={typography.detail}>
                  Previous: {last.kg} kg x {last.reps} reps
                </Text>
              )}
              <View style={styles.fields}>
                <TextInput
                  style={styles.input}
                  accessibilityLabel={`Set ${row.position} weight in kg`}
                  placeholder="kg"
                  placeholderTextColor={colors.muted}
                  keyboardType="decimal-pad"
                  value={row.kg}
                  onChangeText={(kg) => update(row.position, { kg })}
                />
                <TextInput
                  style={styles.input}
                  accessibilityLabel={`Set ${row.position} reps`}
                  placeholder="Reps"
                  placeholderTextColor={colors.muted}
                  keyboardType="number-pad"
                  value={row.reps}
                  onChangeText={(reps) => update(row.position, { reps })}
                />
              </View>
              <ActionButton
                label={completed ? 'Update set' : 'Save set'}
                disabled={!row.dirty}
                onPress={() => submit(row)}
              />
            </Card>
          );
        })}
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', gap: spacing.sm },
  input: {
    ...typography.label,
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  footer: { padding: spacing.md },
});
