import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/theme';

type Props = {
  label: string;
  icon?: LucideIcon;
};

export function Badge({ label, icon: Icon }: Readonly<Props>) {
  return (
    <View style={styles.badge}>
      {Icon && <Icon size={14} color={colors.accent} />}
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '500',
  },
});
