import { useState } from 'react';
import { Modal, Text, Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { ActionButton } from '@/components/ui/ActionButton';
import { loadCycle, sessionId, formatDuration } from '@/modules/workout/services/log';
import { WorkoutDetails } from './WorkoutDetails';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { typography } from '@/theme';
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
    setProgress(next);
    if (next.cycle !== cycle) {
      closeDetails();
      setSelectedIndex(0);
      Alert.alert('Cycle complete', `All workouts saved. Starting cycle ${next.cycle} at week 1.`);
    }
  }

  return (
    <Screen>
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
      <WeekSelector selectedIndex={selectedIndex} onSelect={setSelectedIndex} />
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
            onSelect={setSession}
            status={
              entry &&
              (entry.finished === null
                ? 'In progress'
                : `Completed / ${formatDuration(entry.finished - entry.started)}`)
            }
          />
        );
      })}
      {session && (
        <Modal animationType="slide" onRequestClose={closeDetails}>
          <WorkoutDetails
            session={session}
            entry={entryFor(session)}
            busy={!!active}
            onChange={refresh}
            onBack={closeDetails}
          />
        </Modal>
      )}
    </Screen>
  );
}
