import { ArrowLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { colors, spacing, typography } from '@/theme';
import { Badge } from '@/components/ui/Badge';
import { BackupCard } from '@/modules/backup/components/BackupCard';

type Props = {
  seconds: number;
  onDuration: (seconds: number) => void;
  onReset: () => void;
  onRestored: () => void;
  onBack: () => void;
};

export function SettingsScreen({ seconds, onDuration, onReset, onRestored, onBack }: Props) {
  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
        <ArrowLeft color={colors.accent} size={22} />
        <Text style={typography.label}>Back to program</Text>
      </Pressable>
      <Text accessibilityRole="header" style={typography.title}>
        Settings
      </Text>
      <Card>
        <Text style={typography.label}>Default rest duration</Text>
        <Text style={typography.detail}>
          Applies after each new set. Does not change a running timer.
        </Text>
        <View style={styles.controls}>
          <Pressable
            style={styles.control}
            accessibilityRole="button"
            disabled={seconds <= 15}
            onPress={() => onDuration(seconds - 15)}
          >
            <Badge label="-15s" />
          </Pressable>
          <Text style={typography.label}>{seconds}s</Text>
          <Pressable
            style={styles.control}
            accessibilityRole="button"
            onPress={() => onDuration(seconds + 15)}
          >
            <Badge label="+15s" />
          </Pressable>
        </View>
      </Card>
      <BackupCard onRestored={onRestored} />
      <Text style={typography.brand}>DANGER ZONE</Text>
      <Card>
        <Text style={typography.detail}>
          Permanently delete all sessions, sets and rest settings.
        </Text>
        <Pressable style={styles.control} accessibilityRole="button" onPress={onReset}>
          <Text style={styles.danger}>Clear workout data</Text>
        </Pressable>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 48 },
  controls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  control: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.sm },
  danger: { ...typography.label, color: colors.danger },
});
