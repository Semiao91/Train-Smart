const rotation = ['Upper A', 'Lower A', 'Upper B', 'Lower B'] as const;
export type Workout = (typeof rotation)[number];
export type Session = ReturnType<typeof sessionAt>;
export const daysPerWeek = 3;
export const weeksPerCycle = 10;
export const sessionsPerCycle = weeksPerCycle * daysPerWeek;

export function sessionAt(index: number) {
  if (!Number.isSafeInteger(index) || index < 0) {
    throw new RangeError('Expected a non-negative session index');
  }

  const slot = index % sessionsPerCycle;
  return {
    cycle: Math.floor(index / sessionsPerCycle) + 1,
    week: Math.floor(slot / daysPerWeek) + 1,
    day: (slot % daysPerWeek) + 1,
    workout: rotation[slot % rotation.length],
  };
}

export const schedule = Array.from({ length: weeksPerCycle }, (_, week) =>
  Array.from({ length: daysPerWeek }, (_, day) => sessionAt(week * daysPerWeek + day)),
);
