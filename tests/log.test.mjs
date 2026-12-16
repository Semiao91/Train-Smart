import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { sessionAt } from '../src/modules/program/services/schedule.ts';
import { workouts } from '../src/modules/program/data/workouts.ts';
import {
  initializeLog,
  startWorkout,
  saveSet,
  finishWorkout,
  loadCycle,
  getSets,
  previousSets,
  cancelEmptyWorkout,
  formatDuration,
  sessionId,
} from '../src/modules/workout/services/log.ts';

async function database(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  const db = {
    execSync: (sql) => sqlite.exec(sql),
    runSync: (sql, ...params) => sqlite.prepare(sql).run(...params),
    getFirstSync: (sql, ...params) => sqlite.prepare(sql).get(...params),
    getAllSync: (sql, ...params) => sqlite.prepare(sql).all(...params),
  };
  await initializeLog(db);
  return db;
}

test('resume, edit and finish a partial session without losing previous performance', async (t) => {
  const db = await database(t);
  const name = 'Overhand Pull Up';
  startWorkout(db, 0, 1000);
  saveSet(db, 0, name, 1, '0', '5');
  await initializeLog(db);
  assert.equal(loadCycle(db).active.started, 1000);
  assert.throws(() => startWorkout(db, 1));
  assert.throws(() => cancelEmptyWorkout(db, 0));
  saveSet(db, 0, name, 1, '2,5', '6');
  assert.equal(getSets(db, 0).length, 1);
  assert.deepEqual(previousSets(db, name), []);
  finishWorkout(db, 0, 3724000);
  const entry = loadCycle(db).entries[0];
  assert.equal(formatDuration(entry.finished - entry.started), '01:02:03');
  assert.throws(() => finishWorkout(db, 0));
  assert.throws(() => saveSet(db, 0, name, 1, '10', '6'));
  startWorkout(db, 4, 4000000);
  saveSet(db, 4, name, 1, '5', '7');
  assert.equal(previousSets(db, name)[0].kg, 2.5);
  finishWorkout(db, 4, 4002000);
  assert.equal(previousSets(db, name)[0].reps, 7);
});

test('reject invalid sets and empty finishes, but allow cancelling an empty workout', async (t) => {
  const db = await database(t);
  startWorkout(db, 0);
  for (const [kg, reps] of [
    ['', '5'],
    ['-1', '5'],
    ['0', '0'],
    ['3', '1.5'],
  ]) {
    assert.throws(() => saveSet(db, 0, 'Pec Deck', 1, kg, reps));
  }
  assert.throws(() => saveSet(db, 0, 'Pec Deck', 2, '5', '5'));
  assert.throws(() => saveSet(db, 0, 'Hack Squat', 1, '5', '5'));
  assert.throws(() => finishWorkout(db, 0));
  cancelEmptyWorkout(db, 0);
  assert.equal(loadCycle(db).entries.length, 0);
});

test('completing all slots out of order starts a fresh cycle and preserves old logs', async (t) => {
  const db = await database(t);
  for (let id = 29; id >= 0; id--) {
    const session = sessionAt(id);
    assert.equal(sessionId(session), id);
    startWorkout(db, id);
    saveSet(db, id, workouts[session.workout][0].name, 1, '10', '7');
    finishWorkout(db, id);
  }
  assert.equal(loadCycle(db).cycle, 2);
  assert.equal(loadCycle(db).entries.length, 0);
  startWorkout(db, 30);
  assert.equal(getSets(db, 30).length, 0);
  assert.equal(getSets(db, 0)[0].reps, 7);
});
