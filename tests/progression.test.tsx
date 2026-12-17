/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { ProgramScreen } from '@/modules/program/screens/ProgramScreen';

const mockEntries: { id: number; started: number; finished: number }[] = [];
const mockTransaction = jest.fn();
jest.mock('lucide-react-native', () => ({
  Settings: () => null,
  Lock: () => null,
  CircleCheck: () => null,
  ChevronRight: () => null,
  ArrowLeft: () => null,
  CalendarDays: () => null,
  CalendarRange: () => null,
  Dumbbell: () => null,
  Flag: () => null,
  Repeat: () => null,
}));
jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => ({
    getAllSync: () => mockEntries,
    getFirstSync: () => ({ total: mockEntries.length, seconds: 120, deadline: null, paused: null }),
    withTransactionSync: mockTransaction,
  }),
}));
jest.mock('@/modules/workout/services/restAlerts', () => ({ useRestAlerts: jest.fn() }));

afterEach(() => {
  mockEntries.length = 0;
  jest.restoreAllMocks();
});

test('future days and weeks cannot open; destructive controls are behind Settings and confirmation', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await render(<ProgramScreen />);
  expect(screen.getByText('Up next')).toBeOnTheScreen();
  for (const label of ['10 weeks', '3 days / week', '30 workouts', 'Cycle 1', '0 completed'])
    expect(screen.getByText(label)).toBeOnTheScreen();
  const locked = screen.getByRole('button', { name: /Lower A/ });
  expect(locked).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Week 2' })).toBeDisabled();
  await fireEvent.press(locked);
  expect(screen.queryByText('Start Workout')).toBeNull();
  expect(screen.queryByText('Clear workout data')).toBeNull();
  expect(screen.queryByText('Default rest duration')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Settings'));
  expect(screen.getByText('Default rest duration')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Clear workout data'));
  expect(alert).toHaveBeenCalledWith(
    'Clear all workout data?',
    expect.any(String),
    expect.any(Array),
  );
  expect(mockTransaction).not.toHaveBeenCalled();
});

test('opens the next week automatically and allows completed workouts to be reviewed', async () => {
  for (let id = 0; id < 3; id++) mockEntries.push({ id, started: 0, finished: 1000 });
  await render(<ProgramScreen />);
  expect(screen.getByRole('header', { name: 'Week 2' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /Lower B/ })).toBeEnabled();
  expect(screen.getByRole('button', { name: /Upper A/ })).toBeDisabled();
  await fireEvent.press(screen.getByText('Week 1'));
  expect(screen.getByRole('button', { name: /Upper A/ })).toBeEnabled();
  expect(screen.getAllByText('Completed / 00:00:01')).toHaveLength(3);
});
