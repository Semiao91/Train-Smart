import { useState } from 'react';
import { Modal, Text, Alert, Pressable, View, StyleSheet } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '@/components/ui/ActionButton';
import {
  loadCycle,
  sessionId,
  clearWorkoutData,
  currentSessionId,
} from '@/modules/workout/services/log';
import { Settings } from 'lucide-react-native';
import { SettingsScreen } from '@/modules/settings/screens/SettingsScreen';
import { changeRest, readRest } from '@/modules/workout/services/rest';
import { useRestAlerts } from '@/modules/workout/services/restAlerts';
import { WorkoutDetails } from './WorkoutDetails';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { typography, colors } from '@/theme';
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rest, setRest] = useState(() => readRest(db));
  useRestAlerts(rest.deadline);
  const { cycle, active, entries } = progress;
  const currentId = currentSessionId(progress);
  const current = sessionAt(currentId);
  const unlocked = new Set(entries.map((entry) => sessionAt(entry.id).week - 1));
  unlocked.add(current.week - 1);
  const [selectedIndex, setSelectedIndex] = useState(current.week - 1);
  const [session, setSession] = useState<Session | null>(() =>
    active ? sessionAt(active.id) : null,
  );
  const closeDetails = () => setSession(null);
  const entryFor = (item: Session) => entries.find((entry) => entry.id === sessionId(item));
  function refresh() {
    const next = loadCycle(db);
    setRest(readRest(db));
    setProgress(next);
    if (currentSessionId(next) !== currentId) {
      setSelectedIndex(sessionAt(currentSessionId(next)).week - 1);
      closeDetails();
    }
    if (next.cycle !== cycle) {
      Alert.alert('Cycle complete', `All workouts saved. Starting cycle ${next.cycle} at week 1.`);
    }
  }

  function reloadAll() {
    const next = loadCycle(db);
    setSettingsOpen(false);
    setResetCount((count) => count + 1);
    setProgress(next);
    setRest(readRest(db));
    setSelectedIndex(sessionAt(currentSessionId(next)).week - 1);
    closeDetails();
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
              reloadAll();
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
      <View style={styles.header}>
        <Text style={typography.brand}>TRAIN SMART</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={styles.settings}
          onPress={() => setSettingsOpen(true)}
        >
          <Settings color={colors.accent} size={26} />
        </Pressable>
      </View>
      <Card>
        <Text style={typography.title}>Upper / Lower</Text>
        <Text style={typography.detail}>
          {weeksPerCycle} weeks / {daysPerWeek} days per week / {sessionsPerCycle} workouts
        </Text>
        <Text style={typography.detail}>
          Cycle {cycle} / Week {current.week} /{' '}
          {entries.filter((item) => item.finished !== null).length} completed
        </Text>
        {active && (
          <ActionButton
            label={`Resume ${sessionAt(active.id).workout}`}
            onPress={() => {
              setSelectedIndex(current.week - 1);
              setSession(current);
            }}
          />
        )}
      </Card>
      <WeekSelector
        key={cycle}
        unlocked={unlocked}
        selectedIndex={selectedIndex}
        onSelect={setSelectedIndex}
      />
      <Text accessibilityRole="header" style={typography.heading}>
        Week {selectedIndex + 1}
      </Text>
      {schedule[selectedIndex].map((item) => {
        const slot = { ...item, cycle };
        const entry = entryFor(slot);
        return (
          <WorkoutCard
            key={item.day}
            session={slot}
            current={sessionId(slot) === currentId}
            onSelect={setSession}
            entry={entry}
          />
        );
      })}
      {settingsOpen && (
        <Modal animationType="slide" onRequestClose={() => setSettingsOpen(false)}>
          <SettingsScreen
            seconds={rest.seconds}
            onDuration={adjustRest}
            onReset={confirmReset}
            onRestored={reloadAll}
            onBack={() => setSettingsOpen(false)}
          />
        </Modal>
      )}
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settings: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
