/// <reference types="jest" />
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { BackupCard } from '@/modules/backup/components/BackupCard';
import { pickBackup, shareBackup } from '@/modules/backup/services/backupFiles';

const mockTransaction = jest.fn();
jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => ({
    getAllSync: () => [],
    getFirstSync: () => ({ seconds: 120, deadline: null, paused: null }),
    withTransactionSync: mockTransaction,
  }),
}));
jest.mock('@/modules/backup/services/backupFiles', () => ({
  pickBackup: jest.fn(),
  shareBackup: jest.fn(),
}));

const backup = {
  app: 'train-smart' as const,
  version: 1 as const,
  exportedAt: '2026-01-02T03:04:05.000Z',
  restSeconds: 90,
  sessions: [{ id: 0, started: 0, finished: 1000, sets: [] }],
};

let alert: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

test('restoring replaces data only after confirmation', async () => {
  const onRestored = jest.fn();
  jest.mocked(pickBackup).mockResolvedValue(backup);
  await render(<BackupCard onRestored={onRestored} />);
  await fireEvent.press(screen.getByText('Restore backup'));
  expect(alert).toHaveBeenCalledWith(
    'Replace all workout data?',
    expect.stringContaining('1 completed workouts and 0 sets'),
    expect.any(Array),
  );
  expect(mockTransaction).not.toHaveBeenCalled();
  await act(async () => alert.mock.calls[0][2][1].onPress());
  expect(mockTransaction).toHaveBeenCalledTimes(1);
  expect(onRestored).toHaveBeenCalledTimes(1);
});

test('a failed restore reports the error and does not reload', async () => {
  const onRestored = jest.fn();
  jest.mocked(pickBackup).mockResolvedValue(backup);
  mockTransaction.mockImplementationOnce(() => {
    throw new Error('disk full');
  });
  await render(<BackupCard onRestored={onRestored} />);
  await fireEvent.press(screen.getByText('Restore backup'));
  await act(async () => alert.mock.calls[0][2][1].onPress());
  expect(alert).toHaveBeenLastCalledWith(
    'Could not restore backup',
    expect.stringContaining('disk full'),
  );
  expect(onRestored).not.toHaveBeenCalled();
});

test('cancelled picks do nothing; unreadable files and failed exports are reported', async () => {
  await render(<BackupCard onRestored={jest.fn()} />);
  jest.mocked(pickBackup).mockResolvedValueOnce(null);
  await fireEvent.press(screen.getByText('Restore backup'));
  expect(alert).not.toHaveBeenCalled();

  jest.mocked(pickBackup).mockRejectedValueOnce(new Error('Invalid backup'));
  await fireEvent.press(screen.getByText('Restore backup'));
  expect(alert).toHaveBeenLastCalledWith('Could not read backup', 'Invalid backup');

  jest.mocked(shareBackup).mockRejectedValueOnce(new Error('No space'));
  await fireEvent.press(screen.getByText('Export backup'));
  expect(shareBackup).toHaveBeenCalledWith(expect.objectContaining({ restSeconds: 120 }));
  expect(alert).toHaveBeenLastCalledWith('Could not export backup', 'No space');
});
