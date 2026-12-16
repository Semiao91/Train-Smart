/// <reference types="jest" />
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { Duration } from '@/modules/workout/components/Duration';
import { ExerciseModal } from '@/modules/workout/components/ExerciseModal';

const mockWrite = jest.fn(() => ({ changes: 1 }));
jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => ({
    getAllSync: () => [{ position: 1, kg: 10, reps: 6 }],
    runSync: mockWrite,
  }),
}));

const entry = { id: 0, started: 1000, finished: null };

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  jest.clearAllMocks();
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
