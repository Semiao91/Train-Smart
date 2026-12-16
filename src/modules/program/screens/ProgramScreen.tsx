import { useState } from 'react';
import { Modal, Text, Alert, Pressable, View, StyleSheet } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '@/components/ui/ActionButton';
import { loadCycle, sessionId, clearWorkoutData } from '@/modules/workout/services/log';
import { changeRest, readRest } from '@/modules/workout/services/rest';
import { useRestAlerts } from '@/modules/workout/services/restAlerts';
import { WorkoutDetails } from './WorkoutDetails';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { typography, spacing } from '@/theme';
import { WeekSelector } from '../components/WeekSelector';
import { WorkoutCard } from '../components/WorkoutCard';
import {
  daysPerWeek,
  schedule,
  sessionsPerCycle,
  weeksPerCycle,
  sessionAt,
  type Session,
} from '../services/schedule';

export function ProgramScreen() {
  const db = useSQLiteContext();
  const [progress, setProgress] = useState(() => loadCycle(db));
  const [resetCount, setResetCount] = useState(0);
  const [rest, setRest] = useState(() => readRest(db));
  useRestAlerts(rest.deadline);
  const { cycle, active, entries } = progress;
  const [selectedIndex, setSelectedIndex] = useState(() =>
    active ? sessionAt(active.id).week - 1 : 0,
  );
  const [session, setSession] = useState<Session | null>(() =>
    active ? sessionAt(active.id) : null,
  );
  const closeDetails = () => setSession(null);
  const entryFor = (item: Session) => entries.find((entry) => entry.id === sessionId(item));
  function refresh() {
    const next = loadCycle(db);
    setRest(readRest(db));
    setProgress(next);
    if (next.cycle !== cycle) {
      closeDetails();
      setSelectedIndex(0);
      Alert.alert('Cycle complete', `All workouts saved. Starting cycle ${next.cycle} at week 1.`);
    }
  }

  function confirmReset() {
    Alert.alert(
      'Clear all workout data?',
      'This permanently deletes every saved set, all cycles, any active workout and rest settings. Photos and templates stay on this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete all logs',
          style: 'destructive',
          onPress: () => {
            try {
              clearWorkoutData(db);
              setResetCount((count) => count + 1);
              setProgress(loadCycle(db));
              setRest(readRest(db));
              setSelectedIndex(0);
              closeDetails();
              Alert.alert('Workout data cleared');
            } catch (error) {
              Alert.alert('Could not reset workout data', String(error));
            }
          },
        },
      ],
    );
  }

  function adjustRest(action: Parameters<typeof changeRest>[1]) {
    try {
      changeRest(db, action);
      setRest(readRest(db));
    } catch (error) {
      Alert.alert('Could not update rest timer', String(error));
    }
  }

  return (
    <Screen key={resetCount}>
      <Text style={typography.brand}>TRAIN SMART</Text>
      <Card>
        <Text style={typography.title}>Upper / Lower</Text>
        <Text style={typography.detail}>
          {weeksPerCycle} weeks / {daysPerWeek} days per week / {sessionsPerCycle} workouts
        </Text>
        <Text style={typography.detail}>
          Cycle {cycle} / {entries.filter((item) => item.finished !== null).length} completed
        </Text>
        {active && (
          <ActionButton
            label={`Resume ${sessionAt(active.id).workout}`}
            onPress={() => {
              const current = sessionAt(active.id);
              setSelectedIndex(current.week - 1);
              setSession(current);
            }}
          />
        )}
      </Card>
      <WeekSelector key={cycle} selectedIndex={selectedIndex} onSelect={setSelectedIndex} />
      <Text accessibilityRole="header" style={typography.heading}>
        Week {selectedIndex + 1}
      </Text>
      {schedule[selectedIndex].map((item) => {
        const slot = { ...item, cycle };
        const entry = entryFor(slot);
        return <WorkoutCard key={item.day} session={slot} onSelect={setSession} entry={entry} />;
      })}
      <Card>
        <Text style={typography.label}>Rest after each new set</Text>
        <View style={styles.controls}>
          <Pressable
            style={styles.control}
            accessibilityRole="button"
            disabled={rest.seconds <= 15}
            onPress={() => adjustRest(rest.seconds - 15)}
          >
            <Text style={typography.label}>-15s</Text>
          </Pressable>
          <Text style={typography.label}>{rest.seconds}s</Text>
          <Pressable
            style={styles.control}
            accessibilityRole="button"
            onPress={() => adjustRest(rest.seconds + 15)}
          >
            <Text style={typography.label}>+15s</Text>
          </Pressable>
        </View>
      </Card>
      <Pressable style={styles.control} accessibilityRole="button" onPress={confirmReset}>
        <Text style={typography.detail}>Clear workout data</Text>
      </Pressable>
      {session && (
        <Modal animationType="slide" onRequestClose={closeDetails}>
          <WorkoutDetails
            session={session}
            entry={entryFor(session)}
            busy={!!active}
            rest={rest}
            adjustRest={adjustRest}
            onChange={refresh}
            onBack={closeDetails}
          />
        </Modal>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  control: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.sm },
});
