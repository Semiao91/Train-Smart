import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ExercisePhoto } from '@/modules/program/components/ExercisePhoto';
import { colors, spacing, typography } from '@/theme';
import { remaining, type Rest, type RestAction, type nextSet } from '../services/rest';

type Props = {
  rest: Rest;
  adjustRest: (action: RestAction) => void;
  next: ReturnType<typeof nextSet>;
};

export function RestTimer({ rest, adjustRest, next }: Readonly<Props>) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!rest.deadline) return;
    const deadline = rest.deadline;
    if (deadline <= Date.now()) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= deadline) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [rest.deadline]);

  const seconds = Math.ceil(remaining(rest, now) / 1000);
  if (!seconds) return null;
  const controls: RestAction[] = ['-15', rest.paused ? 'resume' : 'pause', '+15', 'skip'];
  return (
    <View>
      <View style={styles.row}>
        {next && <ExercisePhoto name={next.name} position={next.position} />}
        <View style={styles.description}>
          <Text style={typography.label}>
            Rest {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
            {rest.paused ? ' (paused)' : ''}
          </Text>
          <Text style={typography.detail}>
            {next ? `Next: ${next.name} / Set ${next.position}` : 'All sets logged'}
          </Text>
        </View>
      </View>
      <View style={styles.controls}>
        {controls.map((action) => (
          <Pressable
            key={action}
            accessibilityRole="button"
            style={styles.button}
            onPress={() => adjustRest(action)}
          >
            <Text style={styles.action}>
              {action === '+15' || action === '-15' ? `${action}s` : action}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  description: { flex: 1 },
  controls: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
  button: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.xs },
  action: { ...typography.label, color: colors.accent, textTransform: 'capitalize' },
});
