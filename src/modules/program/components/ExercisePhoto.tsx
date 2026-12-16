import { Image, StyleSheet, Text, type ImageSourcePropType } from 'react-native';
import { colors, radius, typography } from '@/theme';
import { personalPhotos } from '../../../../assets/photos';
import type { Workout } from '../services/schedule';

const photos: Record<string, ImageSourcePropType | undefined> = {
  'Overhand Pull Up': require('../../../../assets/exercises/pull.jpg'),
  'Flat Barbell Press': require('../../../../assets/exercises/bench.jpg'),
  'Leg Extension': require('../../../../assets/exercises/extension.jpg'),
  'Pec Deck': require('../../../../assets/exercises/pec-deck.jpg'),
  'Hack Squat': require('../../../../assets/exercises/hack-squat.jpg'),
  'Lying Leg Curl': require('../../../../assets/exercises/lying-leg-curl.jpg'),
  ...personalPhotos,
};

const coverDefaults: Record<Workout, string> = {
  'Upper A': 'Overhand Pull Up',
  'Upper B': 'Flat Barbell Press',
  'Lower A': 'Hack Squat',
  'Lower B': 'Lying Leg Curl',
};

export function WorkoutCover({
  workout,
  compact = false,
}: Readonly<{
  workout: Workout;
  compact?: boolean;
}>) {
  return (
    <Image
      source={photos[workout] ?? photos[coverDefaults[workout]]}
      accessibilityLabel={`${workout} cover`}
      style={[styles.photo, compact ? styles.compact : styles.cover]}
    />
  );
}

type Props = { name: string; position?: number };

export function ExercisePhoto({ name, position }: Readonly<Props>) {
  const source = photos[name];
  if (!source) {
    return position === undefined ? null : <Text style={typography.brand}>{position}</Text>;
  }
  return (
    <Image
      source={source}
      accessibilityLabel={`${name} reference`}
      resizeMode="contain"
      style={[styles.photo, position === undefined ? styles.large : styles.thumbnail]}
    />
  );
}

const styles = StyleSheet.create({
  compact: { width: 84, height: 74 },
  cover: { width: '100%', aspectRatio: 2.1 },
  photo: { borderRadius: radius.sm, backgroundColor: colors.background },
  thumbnail: { width: 84, height: 64, alignSelf: 'center' },
  large: { width: '100%', height: 180 },
});
