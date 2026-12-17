import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/theme';
import { createBackup, restoreBackup, type Backup } from '../services/backup';
import { pickBackup, shareBackup } from '../services/backupFiles';

type Props = { onRestored: () => void };

export function BackupCard({ onRestored }: Readonly<Props>) {
  const db = useSQLiteContext();
  const [busy, setBusy] = useState(false);

  async function run(title: string, action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      Alert.alert(title, error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  function restore(backup: Backup) {
    try {
      restoreBackup(db, backup);
    } catch (error) {
      Alert.alert('Could not restore backup', `Your current data was kept. ${String(error)}`);
      return;
    }
    onRestored();
    Alert.alert('Backup restored');
  }

  function confirmRestore(backup: Backup) {
    const completed = backup.sessions.filter((entry) => entry.finished !== null).length;
    const sets = backup.sessions.reduce((total, entry) => total + entry.sets.length, 0);
    const active = completed < backup.sessions.length ? ', including one active workout' : '';
    Alert.alert(
      'Replace all workout data?',
      `Backup from ${new Date(backup.exportedAt).toLocaleString()}: ${completed} completed workouts and ${sets} sets${active}. It replaces every workout and setting on this device. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Replace data', style: 'destructive', onPress: () => restore(backup) },
      ],
    );
  }

  return (
    <Card>
      <Text style={typography.label}>Backup</Text>
      <Text style={typography.detail}>
        Save all workouts and settings to a file outside this app, or restore them here or on
        another device.
      </Text>
      <Pressable
        style={styles.control}
        accessibilityRole="button"
        disabled={busy}
        onPress={() => run('Could not export backup', () => shareBackup(createBackup(db)))}
      >
        <Text style={[styles.action, busy && styles.dim]}>Export backup</Text>
      </Pressable>
      <Pressable
        style={styles.control}
        accessibilityRole="button"
        disabled={busy}
        onPress={() =>
          run('Could not read backup', async () => {
            const backup = await pickBackup();
            if (backup) confirmRestore(backup);
          })
        }
      >
        <Text style={[styles.action, busy && styles.dim]}>Restore backup</Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  control: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.sm },
  action: { ...typography.label, color: colors.accent },
  dim: { opacity: 0.55 },
});
