import { useState } from 'react';
import { Text } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { typography } from '@/theme';
import { WeekSelector } from '../components/WeekSelector';
import { WorkoutCard } from '../components/WorkoutCard';
import { daysPerWeek, schedule, sessionsPerCycle, weeksPerCycle } from '../services/schedule';

export function ProgramScreen() {
  const [selectedIndex, setSelectedIndex] = useState(0);

  return (
    <Screen>
      <Text style={typography.brand}>TRAIN SMART</Text>
      <Card>
        <Text style={typography.title}>Upper / Lower</Text>
        <Text style={typography.detail}>
          {weeksPerCycle} weeks / {daysPerWeek} days per week / {sessionsPerCycle} workouts
        </Text>
      </Card>
      <WeekSelector selectedIndex={selectedIndex} onSelect={setSelectedIndex} />
      <Text accessibilityRole="header" style={typography.heading}>
        Week {selectedIndex + 1}
      </Text>
      {schedule[selectedIndex].map(({ day, workout }) => (
        <WorkoutCard key={day} day={day} workout={workout} />
      ))}
    </Screen>
  );
}
