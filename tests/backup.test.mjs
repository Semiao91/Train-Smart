import assert from 'node:assert/strict';
import test from 'node:test';
import { createBackup, parseBackup, restoreBackup } from '../src/modules/backup/services/backup.ts';
import { workouts } from '../src/modules/program/data/workouts.ts';
import { sessionAt } from '../src/modules/program/services/schedule.ts';
import {
  currentSessionId,
  finishWorkout,
  getSets,
  loadCycle,
  saveSet,
  startWorkout,
} from '../src/modules/workout/services/log.ts';
import { changeRest, readRest } from '../src/modules/workout/services/rest.ts';
import { database } from './database.mjs';

const exported = new Date('2026-01-02T03:04:05Z');

function train(db, count) {
  for (let id = 0; id < count; id++) {
    startWorkout(db, id, 1000 * id);
    saveSet(db, id, workouts[sessionAt(id).workout][0].name, 1, '12,5', '7');
    if (id < count - 1) finishWorkout(db, id, 1000 * id + 500);
  }
}

test('a backup moves cycles, the active workout and preferences to another device', async (t) => {
  const source = await database(t);
  train(source, 32);
  changeRest(source, 90);
  const backup = createBackup(source, exported);

  const target = await database(t);
  train(target, 3);
  restoreBackup(target, parseBackup(JSON.stringify(backup)));

  assert.deepEqual(createBackup(target, exported), backup);
  assert.equal(loadCycle(target).cycle, 2);
  assert.equal(currentSessionId(loadCycle(target)), 31);
  assert.equal(getSets(target, 0)[0].kg, 12.5);
  // Inserted sets fire the rest trigger; a restore must not leave a countdown running.
  assert.deepEqual({ ...readRest(target) }, { seconds: 90, deadline: null, paused: null });
  finishWorkout(target, 31);
  startWorkout(target, 32);
});

test('an empty history and out-of-order legacy workouts round-trip', async (t) => {
  const db = await database(t);
  const empty = createBackup(db, exported);
  assert.deepEqual(parseBackup(JSON.stringify(empty)), empty);
  db.execSync('INSERT INTO sessions(id,started,finished) VALUES (1,10,20), (6,30,NULL)');
  const legacy = createBackup(db, exported);
  assert.deepEqual(parseBackup(JSON.stringify(legacy)), legacy);
});

test('a failed restore keeps the existing data', async (t) => {
  const db = await database(t);
  train(db, 3);
  const before = createBackup(db, exported);
  const broken = structuredClone(before);
  broken.sessions[2].sets[0].reps = 0;
  assert.throws(() => restoreBackup(db, broken));
  assert.deepEqual(createBackup(db, exported), before);
});

test('damaged, foreign and inconsistent files are rejected', async (t) => {
  const db = await database(t);
  train(db, 32);
  const valid = createBackup(db, exported);
  const text = JSON.stringify(valid);
  assert.throws(() => parseBackup(text.slice(0, -20)), /damaged/);
  for (const other of ['null', '[]', '{}']) assert.throws(() => parseBackup(other), /Invalid/);

  const cases = {
    'other app': [(b) => (b.app = 'other'), /not a Train Smart/],
    'newer version': [(b) => (b.version = 2), /newer version/],
    'bad date': [(b) => (b.exportedAt = 'soon'), /export date/],
    'no workouts': [(b) => delete b.sessions, /workouts are missing/],
    'bad rest': [(b) => (b.restSeconds = 0), /rest duration/],
    'bad id': [(b) => (b.sessions[0].id = -1), /workout number/],
    'duplicate workout': [(b) => b.sessions.push(b.sessions[0]), /duplicated/],
    'two active': [(b) => (b.sessions[30].finished = null), /more than one/],
    'ends before start': [(b) => (b.sessions[5].finished = 1), /end of workout 5/],
    'finish omitted': [(b) => delete b.sessions[5].finished, /end of workout 5/],
    'no sets': [(b) => delete b.sessions[0].sets, /sets for workout 0/],
    'no exercise': [(b) => (b.sessions[0].sets[0].exercise = ' '), /without an exercise/],
    'bad weight': [(b) => (b.sessions[0].sets[0].kg = '12'), /weight/],
    'bad reps': [(b) => (b.sessions[0].sets[0].reps = 1.5), /rep count/],
    'bad position': [(b) => (b.sessions[0].sets[0].position = 0), /set number/],
    'duplicate set': [(b) => b.sessions[0].sets.push(b.sessions[0].sets[0]), /duplicate sets/],
    'gap in an earlier cycle': [(b) => (b.sessions[0].id = 32), /cycles are incomplete/],
    'future cycle': [(b) => (b.sessions[31].id = 60), /cycles are incomplete/],
  };
  for (const [name, [edit, message]] of Object.entries(cases)) {
    const backup = JSON.parse(text);
    edit(backup);
    assert.throws(() => parseBackup(JSON.stringify(backup)), message, name);
  }
});
