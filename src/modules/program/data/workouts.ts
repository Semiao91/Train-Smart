import type { Workout } from '../services/schedule';

type Exercise = {
  name: string;
  sets: number;
  reps: readonly [min: number, max: number];
};

export const workouts = {
  'Upper A': [
    { name: 'Overhand Pull Up', sets: 2, reps: [5, 7] },
    { name: 'Incline Smith Machine Press', sets: 2, reps: [5, 7] },
    { name: 'Machine Kelso Shrug', sets: 2, reps: [7, 9] },
    { name: 'Pec Deck', sets: 1, reps: [7, 9] },
    { name: 'Seated Overhead Dumbbell Press', sets: 2, reps: [5, 7] },
    { name: 'Cross Body Pushdown', sets: 2, reps: [7, 9] },
    { name: 'Machine Preacher Curl', sets: 2, reps: [7, 9] },
  ],
  'Lower A': [
    { name: 'Hack Squat', sets: 2, reps: [5, 7] },
    { name: 'Seated Leg Curl', sets: 2, reps: [7, 9] },
    { name: 'Leg Extension', sets: 2, reps: [7, 9] },
    { name: 'Dumbbell Hyperextension', sets: 2, reps: [7, 9] },
    { name: 'Single Leg Press (Glute Focused)', sets: 1, reps: [5, 7] },
    { name: 'Leg Press Calf Raise', sets: 2, reps: [5, 7] },
  ],
  'Upper B': [
    { name: 'Flat Barbell Press', sets: 2, reps: [5, 7] },
    { name: 'Incline Bench Dumbbell Row', sets: 2, reps: [5, 7] },
    { name: 'Incline Dumbbell Fly', sets: 1, reps: [7, 9] },
    { name: 'Close Grip Machine Pulldown', sets: 2, reps: [5, 7] },
    { name: 'Cable Lateral Raise', sets: 2, reps: [7, 9] },
    { name: 'Close Grip Dumbbell Press', sets: 2, reps: [5, 7] },
    { name: 'Dumbbell Hammer Curl', sets: 2, reps: [7, 9] },
  ],
  'Lower B': [
    { name: 'Romanian Dumbbell Deadlift', sets: 2, reps: [5, 7] },
    { name: 'Leg Press (Quad Focused)', sets: 2, reps: [5, 7] },
    { name: 'Lying Leg Curl', sets: 2, reps: [7, 9] },
    { name: 'Leg Extension', sets: 2, reps: [7, 9] },
    { name: 'Machine Hip Thrust', sets: 2, reps: [7, 9] },
    { name: 'Leg Press Calf Raise', sets: 2, reps: [5, 7] },
  ],
} as const satisfies Record<Workout, readonly Exercise[]>;
