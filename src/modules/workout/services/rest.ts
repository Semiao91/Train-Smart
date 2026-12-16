import type { SQLiteDatabase } from 'expo-sqlite';
import type { LoggedSet } from './log';

type DB = Pick<SQLiteDatabase, 'getFirstSync' | 'runSync'>;
export type Rest = { seconds: number; deadline: number | null; paused: number | null };
export type RestAction = 'pause' | 'resume' | 'skip' | '+15' | '-15';

export function readRest(db: DB) {
  const rest = db.getFirstSync<Rest>(
    'SELECT seconds, deadline, paused FROM rest_timer WHERE id = 1',
  );
  if (!rest) throw new Error('Rest settings are missing.');
  return rest;
}

export function remaining(rest: Rest, now: number) {
  return rest.paused ?? Math.max(0, (rest.deadline ?? 0) - now);
}

export function changeRest(db: DB, action: RestAction | number, now = Date.now()) {
  if (typeof action === 'number') {
    if (!Number.isSafeInteger(action) || action <= 0) throw new Error('Invalid rest duration.');
    db.runSync('UPDATE rest_timer SET seconds = ?', action);
    return;
  }
  const rest = readRest(db);
  let left = remaining(rest, now);
  if (action === 'skip') left = 0;
  if (left > 0 && (action === '+15' || action === '-15'))
    left = Math.max(0, left + Number(action) * 1000);
  const paused = action === 'pause' || (rest.paused !== null && action !== 'resume');
  db.runSync(
    'UPDATE rest_timer SET deadline = ?, paused = ?',
    left && !paused ? now + left : null,
    left && paused ? left : null,
  );
}

export function nextSet(
  exercises: readonly { name: string; sets: number }[],
  saved: LoggedSet[],
  current = 0,
) {
  for (let offset = 0; offset < exercises.length; offset++) {
    const exercise = exercises[(current + offset) % exercises.length];
    for (let position = 1; position <= exercise.sets; position++) {
      if (!saved.some((set) => set.exercise === exercise.name && set.position === position))
        return { name: exercise.name, position };
    }
  }
  return null;
}
