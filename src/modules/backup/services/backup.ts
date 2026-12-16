import type { SQLiteDatabase } from 'expo-sqlite';
import { sessionsPerCycle } from '../../program/services/schedule.ts';
import type { Entry, LoggedSet } from '../../workout/services/log.ts';
import { readRest } from '../../workout/services/rest.ts';

const app = 'train-smart';
const version = 1;

type ReadDB = Pick<SQLiteDatabase, 'getAllSync' | 'getFirstSync' | 'runSync'>;
type WriteDB = Pick<SQLiteDatabase, 'withTransactionSync' | 'execSync' | 'runSync'>;
export type Backup = {
  app: typeof app;
  version: typeof version;
  exportedAt: string;
  restSeconds: number;
  sessions: (Entry & { sets: LoggedSet[] })[];
};

export function createBackup(db: ReadDB, now = new Date()): Backup {
  const sets = new Map<number, LoggedSet[]>();
  for (const { session, ...set } of db.getAllSync<LoggedSet & { session: number }>(
    'SELECT session, exercise, position, kg, reps FROM workout_sets ORDER BY session, exercise, position',
  )) {
    sets.set(session, [...(sets.get(session) ?? []), set]);
  }
  return {
    app,
    version,
    exportedAt: now.toISOString(),
    restSeconds: readRest(db).seconds,
    sessions: db
      .getAllSync<Entry>('SELECT id, started, finished FROM sessions ORDER BY id')
      .map((entry) => ({ ...entry, sets: sets.get(entry.id) ?? [] })),
  };
}

function check(valid: boolean, problem: string): asserts valid {
  if (!valid) throw new Error(`Invalid backup: ${problem}.`);
}

function record(value: unknown, name: string) {
  check(
    typeof value === 'object' && value !== null && !Array.isArray(value),
    `${name} is malformed`,
  );
  return value as Record<string, unknown>;
}

function list(value: unknown, name: string): unknown[] {
  check(Array.isArray(value), `${name} are missing`);
  return value;
}

function integer(value: unknown, min: number, name: string) {
  check(
    typeof value === 'number' && Number.isSafeInteger(value) && value >= min,
    `${name} is not valid`,
  );
  return value;
}

function parseSets(value: unknown, id: number): LoggedSet[] {
  const seen = new Set<string>();
  return list(value, `sets for workout ${id}`).map((item) => {
    const { exercise, position, kg, reps } = record(item, `a set in workout ${id}`);
    // Exercise names are not matched to templates, so old backups survive template changes.
    check(
      typeof exercise === 'string' && exercise.trim() !== '',
      `workout ${id} has a set without an exercise`,
    );
    check(
      typeof kg === 'number' && Number.isFinite(kg) && kg >= 0,
      `a weight in workout ${id} is not valid`,
    );
    const set = {
      exercise,
      position: integer(position, 1, `a set number in workout ${id}`),
      kg,
      reps: integer(reps, 1, `a rep count in workout ${id}`),
    };
    const key = JSON.stringify([exercise, set.position]);
    check(!seen.has(key), `workout ${id} has duplicate sets`);
    seen.add(key);
    return set;
  });
}

/** Validates everything up front, so a bad file never reaches the database. */
export function parseBackup(text: string): Backup {
  let json: unknown;
  try {
    json = JSON.parse(text.replace(/^﻿/, ''));
  } catch {
    throw new Error('Invalid backup: the file is damaged or is not JSON.');
  }
  const data = record(json, 'the file');
  check(data.app === app, 'this is not a Train Smart file');
  if (integer(data.version, 1, 'the version') > version)
    throw new Error(
      'This backup was made by a newer version of Train Smart. Update the app first.',
    );
  check(
    typeof data.exportedAt === 'string' && !Number.isNaN(Date.parse(data.exportedAt)),
    'the export date is not valid',
  );

  const sessions = list(data.sessions, 'workouts').map((item) => {
    const entry = record(item, 'a workout');
    const id = integer(entry.id, 0, 'a workout number');
    const started = integer(entry.started, 0, `the start of workout ${id}`);
    const finished =
      entry.finished === null ? null : integer(entry.finished, started, `the end of workout ${id}`);
    return { id, started, finished, sets: parseSets(entry.sets, id) };
  });
  check(new Set(sessions.map(({ id }) => id)).size === sessions.length, 'workouts are duplicated');
  const finished = sessions.filter((entry) => entry.finished !== null);
  check(sessions.length - finished.length <= 1, 'more than one workout is active');

  // loadCycle derives the cycle from the finished count, so a gap in an earlier
  // cycle or a workout in a later one would corrupt progress.
  const cycleStart = Math.floor(finished.length / sessionsPerCycle) * sessionsPerCycle;
  check(
    finished.filter(({ id }) => id < cycleStart).length === cycleStart &&
      sessions.every(
        (entry) =>
          entry.id < cycleStart + sessionsPerCycle &&
          (entry.finished !== null || entry.id >= cycleStart),
      ),
    'training cycles are incomplete',
  );

  return {
    app,
    version,
    exportedAt: data.exportedAt,
    restSeconds: integer(data.restSeconds, 1, 'the rest duration'),
    sessions,
  };
}

export function restoreBackup(db: WriteDB, { sessions, restSeconds }: Backup) {
  db.withTransactionSync(() => {
    db.execSync('DELETE FROM workout_sets; DELETE FROM sessions;');
    for (const { id, started, finished, sets } of sessions) {
      db.runSync(
        'INSERT INTO sessions (id, started, finished) VALUES (?, ?, ?)',
        id,
        started,
        finished,
      );
      for (const { exercise, position, kg, reps } of sets) {
        db.runSync(
          'INSERT INTO workout_sets (session, exercise, position, kg, reps) VALUES (?, ?, ?, ?, ?)',
          id,
          exercise,
          position,
          kg,
          reps,
        );
      }
    }
    // Last, because inserting sets fires the start_rest trigger.
    db.runSync('UPDATE rest_timer SET seconds = ?, deadline = NULL, paused = NULL', restSeconds);
  });
}
