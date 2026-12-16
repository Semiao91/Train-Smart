import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { typography } from '@/theme';
import { formatDuration, type Entry } from '../services/log';

export function Duration({ entry }: Readonly<{ entry: Entry }>) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (entry.finished !== null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [entry.finished]);
  return (
    <Text style={typography.label}>
      {entry.finished === null ? 'Elapsed' : 'Completed'} /{' '}
      {formatDuration((entry.finished ?? now) - entry.started)}
    </Text>
  );
}
