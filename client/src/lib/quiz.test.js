import test from 'node:test';
import assert from 'node:assert/strict';
import { answered, correct, state, clock, resume, tick, matches } from './quiz.js';

const run = (picked, extra = {}) => ({
  list: [{ answer: 0 }, { answer: 1 }, { answer: 2 }], picked, times: [0, 0, 0], total: 0, i: 0, paused: false, ...extra,
});

test('answered / correct / state', () => {
  const r = run([0, 0, null]);
  assert.equal(answered(r), 2);
  assert.equal(correct(r), 1);
  assert.deepEqual([state(r, 0), state(r, 1), state(r, 2)], ['right', 'wrong', '']);
});

test('clock formats m:ss', () => {
  assert.equal(clock(0), '0:00');
  assert.equal(clock(65000), '1:05');
});

test('resume keeps gaps unanswered and starts finished or old saves fresh', () => {
  const back = resume({ done: 1, picked: [null, 2], times: [4, 5], total: 9, i: 1 }, 3);
  assert.deepEqual(back, { picked: [null, 2, null], times: [4, 5, 0], total: 9, i: 1 });
  assert.equal(resume({ done: 3, picked: [0, 1, 2] }, 3), null);
  assert.equal(resume({ score: 3, done: 3 }, 30), null);
  assert.equal(resume(null, 30), null);
});

test('tick: question clock stops on answer, module clock on completion, both stop when paused', () => {
  assert.deepEqual([tick(run([null, null, null]), 100).times[0], tick(run([null, null, null]), 100).total], [100, 100]);
  const answeredFirst = tick(run([0, null, null]), 100);
  assert.deepEqual([answeredFirst.times[0], answeredFirst.total], [0, 100]);
  const finished = run([0, 1, 2]);
  assert.equal(tick(finished, 100), finished);
  const paused = run([null, null, null], { paused: true });
  assert.equal(tick(paused, 100), paused);
});

test('topic search ignores case and punctuation', () => {
  assert.ok(matches('H.C.F. and L.C.M.', 'hcf'));
  assert.ok(matches('Profit and Loss', 'LOSS'));
  assert.ok(matches('Area', ''));
  assert.ok(!matches('Area', 'train'));
});
