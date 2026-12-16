import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { sessionAt } from '../src/modules/program/services/schedule.ts';
import { workouts } from '../src/modules/program/data/workouts.ts';
import { changeRest, readRest, remaining, nextSet } from '../src/modules/workout/services/rest.ts';
import {
  initializeLog,
  clearWorkoutData,
  startWorkout,
  saveSet,
  finishWorkout,
  loadCycle,
  currentSessionId,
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
    withTransactionSync: (action) => {
      sqlite.exec('BEGIN');
      try {
        action();
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    execSync: (sql) => sqlite.exec(sql),
    runSync: (sql, ...params) => sqlite.prepare(sql).run(...params),
    getFirstSync: (sql, ...params) => sqlite.prepare(sql).get(...params),
    getAllSync: (sql, ...params) => sqlite.prepare(sql).all(...params),
  };
  await initializeLog(db);
  return db;
}

test('only new sets start rest; pause, adjust, resume and finish survive reload', async (t) => {
  const db = await database(t);
  startWorkout(db, 0);
  changeRest(db, 90);
  const before = Date.now();
  saveSet(db, 0, 'Overhand Pull Up', 1, '0', '5');
  const { deadline } = readRest(db);
  assert.ok(deadline >= before + 89999 && deadline <= Date.now() + 90001);
  changeRest(db, 'pause', deadline - 60000);
  saveSet(db, 0, 'Overhand Pull Up', 1, '0', '7');
  await initializeLog(db);
  assert.equal(remaining(readRest(db), deadline + 10000), 60000);
  changeRest(db, '+15');
  changeRest(db, 'resume', deadline);
  changeRest(db, '-15', deadline);
  assert.equal(remaining(readRest(db), deadline + 10000), 50000);
  assert.equal(remaining(readRest(db), deadline + 61000), 0);
  changeRest(db, 'skip');
  assert.equal(readRest(db).deadline, null);
  saveSet(db, 0, 'Overhand Pull Up', 2, '0', '6');
  assert.ok(readRest(db).deadline);
  finishWorkout(db, 0);
  assert.equal(readRest(db).deadline, null);
  assert.equal(readRest(db).seconds, 90);
});

test('reset removes previous and active logs and restores the default rest interval', async (t) => {
  const db = await database(t);
  changeRest(db, 60);
  for (const id of [0, 1]) {
    startWorkout(db, id);
    saveSet(db, id, workouts[sessionAt(id).workout][0].name, 1, '0', '5');
    if (id === 0) finishWorkout(db, id);
  }
  clearWorkoutData(db);
  await initializeLog(db);
  assert.deepEqual(loadCycle(db), { cycle: 1, entries: [], active: undefined });
  assert.deepEqual(previousSets(db, 'Overhand Pull Up'), []);
  assert.deepEqual(getSets(db, 1), []);
  assert.equal(readRest(db).seconds, 120);
  assert.equal(readRest(db).deadline, null);
  startWorkout(db, 0);
});

test('preview prefers the next unsaved set before advancing and wraps back to skipped exercises', () => {
  const exercises = workouts['Upper A'];
  const saved = [{ exercise: exercises[1].name, position: 1 }];
  assert.deepEqual(nextSet(exercises, saved, 1), { name: exercises[1].name, position: 2 });
  saved.push({ exercise: exercises[1].name, position: 2 });
  assert.equal(nextSet(exercises, saved, 1).name, exercises[2].name);
  assert.equal(nextSet(exercises.slice(0, 2), saved, 1).name, exercises[0].name);
});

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
  for (let id = 1; id < 4; id++) {
    startWorkout(db, id);
    saveSet(db, id, workouts[sessionAt(id).workout][0].name, 1, '10', '6');
    finishWorkout(db, id);
  }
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

test('legacy logs keep an active session, then fill gaps without repeating completed workouts', async (t) => {
  const db = await database(t);
  db.execSync('INSERT INTO sessions(id,started,finished) VALUES (1,10,20), (6,30,NULL)');
  assert.equal(currentSessionId(loadCycle(db)), 6);
  assert.throws(() => startWorkout(db, 0));
  saveSet(db, 6, 'Flat Barbell Press', 1, '20', '6');
  finishWorkout(db, 6);
  assert.equal(currentSessionId(loadCycle(db)), 0);
  startWorkout(db, 0);
  saveSet(db, 0, 'Overhand Pull Up', 1, '0', '7');
  finishWorkout(db, 0);
  assert.equal(currentSessionId(loadCycle(db)), 2);
  assert.throws(() => startWorkout(db, 1));
  assert.equal(getSets(db, 6)[0].kg, 20);
});

test('only sequential finishes unlock the next workout, including across cycles', async (t) => {
  const db = await database(t);
  for (let id = 0; id < 30; id++) {
    assert.equal(currentSessionId(loadCycle(db)), id);
    assert.throws(() => startWorkout(db, id + 1), /next workout/);
    const session = sessionAt(id);
    assert.equal(sessionId(session), id);
    startWorkout(db, id);
    saveSet(db, id, workouts[session.workout][0].name, 1, '10', '7');
    finishWorkout(db, id);
  }
  assert.equal(loadCycle(db).cycle, 2);
  assert.equal(loadCycle(db).entries.length, 0);
  assert.throws(() => startWorkout(db, 31));
  startWorkout(db, 30);
  assert.equal(getSets(db, 30).length, 0);
  assert.equal(getSets(db, 0)[0].reps, 7);
});
