import type { SQLiteDatabase } from 'expo-sqlite';
import { workouts } from '../../program/data/workouts.ts';
import {
  daysPerWeek,
  sessionAt,
  sessionsPerCycle,
  type Session,
} from '../../program/services/schedule.ts';

type DB = Pick<SQLiteDatabase, 'execSync' | 'runSync' | 'getAllSync' | 'getFirstSync'>;
export type Entry = { id: number; started: number; finished: number | null };
export type LoggedSet = { exercise: string; position: number; kg: number; reps: number };

export async function initializeLog(db: DB) {
  db.execSync(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY,
      started INTEGER NOT NULL,
      finished INTEGER CHECK (finished >= started)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_active ON sessions ((1)) WHERE finished IS NULL;
    CREATE TABLE IF NOT EXISTS workout_sets (
      session INTEGER NOT NULL REFERENCES sessions(id),
      exercise TEXT NOT NULL,
      position INTEGER NOT NULL,
      kg REAL NOT NULL CHECK (kg >= 0),
      reps INTEGER NOT NULL CHECK (reps > 0),
      PRIMARY KEY (session, exercise, position)
    );
    CREATE TABLE IF NOT EXISTS rest_timer (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      seconds INTEGER NOT NULL DEFAULT 120 CHECK (seconds > 0),
      deadline INTEGER, paused INTEGER
    );
    INSERT OR IGNORE INTO rest_timer(id) VALUES (1);
    -- An upsert that edits an existing set must not restart rest.
    CREATE TRIGGER IF NOT EXISTS start_rest AFTER INSERT ON workout_sets BEGIN
      UPDATE rest_timer SET paused = NULL,
        deadline = CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER) + seconds * 1000;
    END;
    CREATE TRIGGER IF NOT EXISTS finish_rest AFTER UPDATE OF finished ON sessions BEGIN
      UPDATE rest_timer SET deadline = NULL, paused = NULL;
    END;
  `);
}

export function clearWorkoutData(db: Pick<SQLiteDatabase, 'withTransactionSync' | 'execSync'>) {
  db.withTransactionSync(() =>
    db.execSync(`
    DELETE FROM workout_sets;
    DELETE FROM sessions;
    DELETE FROM rest_timer;
    INSERT INTO rest_timer(id) VALUES (1);
  `),
  );
}

export function sessionId({ cycle, week, day }: Session) {
  return (cycle - 1) * sessionsPerCycle + (week - 1) * daysPerWeek + day - 1;
}

export function loadCycle(db: DB) {
  const count = db.getFirstSync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM sessions WHERE finished IS NOT NULL',
  );
  if (!count) throw new Error('Could not read workout progress.');
  const cycle = Math.floor(count.total / sessionsPerCycle) + 1;
  const entries = db.getAllSync<Entry>(
    'SELECT * FROM sessions WHERE id >= ?',
    (cycle - 1) * sessionsPerCycle,
  );
  return { cycle, entries, active: entries.find((entry) => entry.finished === null) };
}

export function currentSessionId({ cycle, entries, active }: ReturnType<typeof loadCycle>) {
  if (active) return active.id;
  // Older versions allowed workouts to be completed out of order.
  const completed = new Set(entries.map((entry) => entry.id));
  let id = (cycle - 1) * sessionsPerCycle;
  while (completed.has(id)) id++;
  return id;
}

export function startWorkout(db: DB, id: number, now = Date.now()) {
  const progress = loadCycle(db);
  if (progress.active) throw new Error('Finish the active workout first.');
  if (id !== currentSessionId(progress)) throw new Error('Only the next workout can be started.');
  db.runSync('INSERT INTO sessions (id, started) VALUES (?, ?)', id, now);
}

export function getSets(db: DB, id: number) {
  return db.getAllSync<LoggedSet>(
    'SELECT * FROM workout_sets WHERE session = ? ORDER BY position',
    id,
  );
}

export function previousSets(db: DB, exercise: string) {
  return db.getAllSync<LoggedSet>(
    `
    SELECT * FROM workout_sets WHERE exercise = ? AND session = (
      SELECT s.id FROM sessions s JOIN workout_sets w ON w.session = s.id
      WHERE s.finished IS NOT NULL AND w.exercise = ?
      ORDER BY s.finished DESC, s.started DESC LIMIT 1
    ) ORDER BY position`,
    exercise,
    exercise,
  );
}

export function saveSet(
  db: DB,
  id: number,
  exercise: string,
  position: number,
  weight: string,
  repetitions: string,
) {
  const target = workouts[sessionAt(id).workout].find((item) => item.name === exercise);
  if (!target || !Number.isInteger(position) || position < 1 || position > target.sets)
    throw new Error('Invalid set for this workout.');
  const kg = Number(weight.trim().replace(',', '.'));
  const reps = Number(repetitions);
  if (
    !/^\d+([.,]\d+)?$/.test(weight.trim()) ||
    !Number.isFinite(kg) ||
    !/^\d+$/.test(repetitions.trim()) ||
    !Number.isSafeInteger(reps) ||
    reps < 1
  )
    throw new Error('Enter a weight in kg (0 for bodyweight) and a positive whole number of reps.');
  const result = db.runSync(
    `
    INSERT INTO workout_sets (session, exercise, position, kg, reps)
    SELECT id, ?, ?, ?, ? FROM sessions WHERE id = ? AND finished IS NULL
    ON CONFLICT(session, exercise, position) DO UPDATE SET kg = excluded.kg, reps = excluded.reps`,
    exercise,
    position,
    kg,
    reps,
    id,
  );
  if (!result.changes) throw new Error('This workout is not active.');
}

export function finishWorkout(db: DB, id: number, now = Date.now()) {
  const result = db.runSync(
    `UPDATE sessions SET finished = ?
    WHERE id = ? AND finished IS NULL AND EXISTS (SELECT 1 FROM workout_sets WHERE session = sessions.id)`,
    now,
    id,
  );
  if (!result.changes)
    throw new Error('Finish requires an active workout with at least one saved set.');
}

export function cancelEmptyWorkout(db: DB, id: number) {
  const result = db.runSync(
    `DELETE FROM sessions WHERE id = ? AND finished IS NULL
    AND NOT EXISTS (SELECT 1 FROM workout_sets WHERE session = sessions.id)`,
    id,
  );
  if (!result.changes) throw new Error('Only an empty active workout can be cancelled.');
}

export function formatDuration(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}
