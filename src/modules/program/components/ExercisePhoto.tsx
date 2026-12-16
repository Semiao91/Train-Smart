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
}: {
  workout: Workout;
  compact?: boolean;
}) {
  return (
    <Image
      source={photos[workout] ?? photos[coverDefaults[workout]]}
      accessibilityLabel={`${workout} cover`}
      style={[styles.photo, compact ? styles.compact : styles.cover]}
    />
  );
}

export const photoCredits = [
  'Wikimedia Commons, resized JPEGs:',
  'Overhand Pull Up: Sgt. Dylan Bowyer (public domain)',
  'Flat Barbell Press: Staff Sgt. Alexander Henninger (public domain)',
  'LegExtensionMachineExercise.JPG and LyingLegCurlMachineExercise.JPG: GeorgeStepanek, CC BY-SA 3.0\nhttps://commons.wikimedia.org/?curid=42921\nhttps://commons.wikimedia.org/?curid=42923\nhttps://creativecommons.org/licenses/by-sa/3.0/',
  'Kadir Gırdoğlu: Siyahgiyen, CC BY-SA 4.0\nhttps://commons.wikimedia.org/?curid=53279973\nhttps://creativecommons.org/licenses/by-sa/4.0/',
  'David Jobson & Ziggy Chima; machine hack squat: brett jordan, CC BY 2.0\nhttps://commons.wikimedia.org/?curid=92280384\nhttps://creativecommons.org/licenses/by/2.0/',
].join('\n\n');

type Props = { name: string; position?: number };

export function ExercisePhoto({ name, position }: Props) {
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
