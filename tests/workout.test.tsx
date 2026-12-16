/// <reference types="jest" />
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { Duration } from '@/modules/workout/components/Duration';
import { RestTimer } from '@/modules/workout/components/RestTimer';
import { ExerciseModal } from '@/modules/workout/components/ExerciseModal';
import { ExercisePhoto, WorkoutCover } from '@/modules/program/components/ExercisePhoto';

const mockWrite = jest.fn(() => ({ changes: 1 }));
jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => ({
    getAllSync: () => [{ position: 1, kg: 10, reps: 6 }],
    runSync: mockWrite,
  }),
}));

const entry = { id: 0, started: 1000, finished: null };

test('rest preview shows the next set and disappears at its deadline', async () => {
  jest.useFakeTimers({ now: 1000 });
  const adjustRest = jest.fn();
  await render(
    <RestTimer
      rest={{ seconds: 120, deadline: 3000, paused: null }}
      next={{ name: 'Pec Deck', position: 1 }}
      adjustRest={adjustRest}
    />,
  );
  expect(screen.getByText('Rest 0:02')).toBeOnTheScreen();
  expect(screen.getByText('Next: Pec Deck / Set 1')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('+15s'));
  expect(adjustRest).toHaveBeenCalledWith('+15');
  await act(async () => {
    jest.advanceTimersByTime(2000);
  });
  expect(screen.queryByText(/Next: Pec Deck/)).toBeNull();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test('shows a reference for matched movements and keeps unmatched rows numbered', async () => {
  await render(<ExercisePhoto name="Leg Extension" position={3} />);
  expect(screen.getByLabelText('Leg Extension reference')).toBeOnTheScreen();
  await screen.rerender(<ExercisePhoto name="Unknown exercise" position={2} />);
  expect(screen.queryByLabelText('Leg Extension reference')).toBeNull();
  expect(screen.getByText('2')).toBeOnTheScreen();
});

test('workout previews show the selected cover in compact and full layouts', async () => {
  await render(<WorkoutCover workout="Upper A" compact />);
  expect(screen.getByLabelText('Upper A cover')).toBeOnTheScreen();
  await screen.rerender(<WorkoutCover workout="Lower B" />);
  expect(screen.getByLabelText('Lower B cover')).toBeOnTheScreen();
});

test('resumes elapsed time from the start and freezes at the finish timestamp', async () => {
  jest.useFakeTimers({ now: 60000 });
  await render(<Duration entry={entry} />);
  expect(screen.getByText('Elapsed / 00:00:59')).toBeOnTheScreen();
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(screen.getByText('Elapsed / 00:01:00')).toBeOnTheScreen();

  await screen.rerender(<Duration entry={{ ...entry, finished: 61000 }} />);
  await act(async () => {
    jest.advanceTimersByTime(5000);
  });
  expect(screen.getByText('Completed / 00:01:00')).toBeOnTheScreen();
});

test('shows previous performance, rejects missing reps and saves a corrected set once', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const onSaved = jest.fn();
  await render(
    <ExerciseModal
      entry={entry}
      exercise={{ name: 'Pec Deck', sets: 1, reps: [7, 9] }}
      saved={[]}
      onSaved={onSaved}
      onClose={jest.fn()}
    />,
  );
  expect(screen.getByText('Previous: 10 kg x 6 reps')).toBeOnTheScreen();
  const save = () => screen.getByRole('button', { name: 'Save set' });
  expect(save()).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Set 1 weight in kg'), '12,5');
  await fireEvent.press(save());
  expect(alert).toHaveBeenCalledWith('Could not save set', expect.stringContaining('reps'));
  expect(mockWrite).not.toHaveBeenCalled();
  expect(onSaved).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText('Set 1 reps'), '8');
  await fireEvent.press(save());
  expect(mockWrite).toHaveBeenCalledTimes(1);
  expect(onSaved).toHaveBeenCalledTimes(1);
  expect(save()).toBeDisabled();
});
