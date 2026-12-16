import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { parseBackup, type Backup } from './backup';

const maxBytes = 20 * 1024 * 1024;

export async function shareBackup(backup: Backup) {
  const stamp = backup.exportedAt.slice(0, 19).replace(/[T:]/g, '-');
  const file = new File(Paths.cache, `train-smart-${stamp}.json`);
  file.create({ overwrite: true });
  await file.write(JSON.stringify(backup, null, 2));
  await shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save backup' });
}

/** Returns null when the picker is dismissed. */
export async function pickBackup() {
  // Some file providers do not label JSON correctly, so validate the content instead.
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (picked.canceled) return null;
  if (picked.result.size > maxBytes) throw new Error('This file is too large to be a backup.');
  return parseBackup(await picked.result.text());
}
