import assert from 'node:assert/strict';
import test from 'node:test';
import { schedule, sessionAt } from '../src/modules/program/services/schedule.ts';

test('each week has three sessions and the rotation continues across weeks', () => {
  assert.equal(schedule.length, 10);
  for (const week of schedule) {
    assert.deepEqual(
      week.map((session) => session.day),
      [1, 2, 3],
    );
  }
  const names = schedule.flat().map((session) => session.workout);
  assert.deepEqual(names, [
    ...Array(7).fill(['Upper A', 'Lower A', 'Upper B', 'Lower B']).flat(),
    'Upper A',
    'Lower A',
  ]);
});

test('session 31 starts a distinct cycle at week one', () => {
  assert.deepEqual(sessionAt(29), { cycle: 1, week: 10, day: 3, workout: 'Lower A' });
  assert.deepEqual(sessionAt(30), { cycle: 2, week: 1, day: 1, workout: 'Upper A' });
  assert.deepEqual(sessionAt(60), { ...sessionAt(0), cycle: 3 });
});

test('invalid session indices cannot produce a workout', () => {
  for (const index of [-1, 1.5, NaN]) assert.throws(() => sessionAt(index), RangeError);
});
