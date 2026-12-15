import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { seedBank, loadBank } from '../src/lib/bank.js';
import { sample } from '../src/lib/sample.js';
import { QUESTIONS_DIR } from '../src/config.js';

let mongod, token;
const creds = { name: 'Ada', email: 'ada@example.com', password: 'password123' };
const auth = () => ({ Authorization: `Bearer ${token}` });
const mod = (topic, n) => `/api/topics/${encodeURIComponent(topic)}/modules/${n}`;
const prog = (topic, n) => `/api/progress/${encodeURIComponent(topic)}/${n}`;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedBank(QUESTIONS_DIR);
  const r = await request(app).post('/api/auth/register').send(creds);
  token = r.body.token;
});
after(async () => { await mongoose.disconnect(); await mongod.stop(); });

test('auth: weak password rejected, duplicate email rejected, wrong login rejected', async () => {
  assert.equal((await request(app).post('/api/auth/register').send({ ...creds, email: 'x@y.com', password: 'short' })).status, 400);
  assert.equal((await request(app).post('/api/auth/register').send(creds)).status, 409);
  assert.equal((await request(app).post('/api/auth/login').send({ email: creds.email, password: 'wrong-pass' })).status, 401);
  assert.equal((await request(app).post('/api/auth/login').send({ email: creds.email, password: creds.password })).status, 200);
});

test('quiz and progress routes require a token', async () => {
  assert.equal((await request(app).get('/api/topics')).status, 401);
  assert.equal((await request(app).get('/api/progress')).status, 401);
});

test('topics list keeps seed order and module counts', async () => {
  const { body } = await request(app).get('/api/topics').set(auth());
  assert.deepEqual(body.map((t) => t.topic).sort(), ['Average', 'Percentage', 'Probability']);
  assert.deepEqual(body.find((t) => t.topic === 'Percentage').modules, [{ n: 1, count: 6 }]);
});

test('module questions come back in order; unknown module is 404', async () => {
  const { body } = await request(app).get(mod('Percentage', 1)).set(auth());
  assert.equal(body.length, 6);
  assert.deepEqual(body.map((q) => q.index), [0, 1, 2, 3, 4, 5]);
  assert.equal((await request(app).get(mod('Nope', 1)).set(auth())).status, 404);
});

test('progress: server scores from the answer key, best never drops, resume data kept', async () => {
  const qs = (await request(app).get(mod('Percentage', 1)).set(auth())).body;
  const picked = qs.map((q, k) => (k < 4 ? q.answer : null)); // 4 right, 2 unanswered
  const r1 = await request(app).put(prog('Percentage', 1)).set(auth()).send({ picked, times: [1, 2, 3, 4, 0, 0], total: 10, i: 4 });
  assert.equal(r1.status, 200);
  assert.deepEqual([r1.body.last.score, r1.body.last.done, r1.body.best], [4, 4, 4]);

  // A worse later run lowers `last` but not `best`.
  const wrong = qs.map((q) => (q.answer + 1) % q.options.length);
  const r2 = await request(app).put(prog('Percentage', 1)).set(auth()).send({ picked: wrong, times: [], total: 5, i: 0 });
  assert.deepEqual([r2.body.last.score, r2.body.best], [0, 4]);

  const all = await request(app).get('/api/progress').set(auth());
  assert.equal(all.body.length, 1);
  assert.deepEqual(all.body[0].last.picked, wrong);
});

test('progress rejects answers that do not fit the module', async () => {
  const tooMany = await request(app).put(prog('Percentage', 1)).set(auth()).send({ picked: Array(7).fill(0), times: [], total: 0, i: 0 });
  assert.equal(tooMany.status, 400);
  const badOption = await request(app).put(prog('Percentage', 1)).set(auth()).send({ picked: [9], times: [], total: 0, i: 0 });
  assert.equal(badOption.status, 400);
  assert.equal((await request(app).put(prog('Nope', 1)).set(auth()).send({ picked: [], times: [], total: 0, i: 0 })).status, 404);
});

test('retake forgets saved answers but keeps the score', async () => {
  assert.equal((await request(app).post(`${prog('Percentage', 1)}/reset`).set(auth())).status, 204);
  const row = (await request(app).get('/api/progress').set(auth())).body[0];
  assert.equal(row.best, 4);
  assert.equal(row.last.picked?.length ?? 0, 0);
  assert.equal(row.last.score, 0);
});

test('mixed test draws evenly across topics and honours the count', async () => {
  const { body } = await request(app).post('/api/mixed').set(auth()).send({ topics: ['Average', 'Probability'], count: 4 });
  assert.equal(body.length, 4);
  const per = body.reduce((m, q) => ({ ...m, [q.topic]: (m[q.topic] ?? 0) + 1 }), {});
  assert.deepEqual(per, { Average: 2, Probability: 2 });
  assert.equal((await request(app).post('/api/mixed').set(auth()).send({ topics: [], count: 4 })).status, 400);
  assert.equal((await request(app).post('/api/mixed').set(auth()).send({ topics: ['Nope'], count: 4 })).status, 404);
});

test('backup: export then import into a new user restores scores, never lowers them', async () => {
  const exp = (await request(app).get('/api/progress/export').set(auth())).body;
  assert.equal(exp.app, 'quants-quiz');
  const other = await request(app).post('/api/auth/register').send({ name: 'Bob', email: 'bob@example.com', password: 'password123' });
  const bob = { Authorization: `Bearer ${other.body.token}` };
  const first = await request(app).post('/api/progress/import').set(bob).send(exp);
  assert.equal(first.body.updated, 1);
  assert.equal((await request(app).get('/api/progress').set(bob)).body[0].best, 4);
  assert.equal((await request(app).post('/api/progress/import').set(bob).send(exp)).body.updated, 0);
});

test('backup: a damaged file writes nothing', async () => {
  const bad = { app: 'quants-quiz', progress: [{ topic: 'Average', n: 1, best: 1 }, { topic: 'Average', n: 99, best: 1 }] };
  const bob = await request(app).post('/api/auth/login').send({ email: 'bob@example.com', password: 'password123' });
  const h = { Authorization: `Bearer ${bob.body.token}` };
  const before = (await request(app).get('/api/progress').set(h)).body.length;
  assert.equal((await request(app).post('/api/progress/import').set(h).send(bad)).status, 400);
  assert.equal((await request(app).post('/api/progress/import').set(h).send({ app: 'other', progress: [] })).status, 400);
  assert.equal((await request(app).get('/api/progress').set(h)).body.length, before);
});

test('sample(): one per topic first, no repeats, stops when used up', () => {
  const picked = sample([['a1', 'a2', 'a3', 'a4'], ['b1'], ['c1']], 3).sort();
  assert.deepEqual(picked.map((x) => x[0]), ['a', 'b', 'c']);
  assert.equal(new Set(sample([['a1', 'a2', 'a3', 'a4'], ['b1']], 99)).size, 5);
});

test('loadBank rejects a module whose answer is not an option', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bank-'));
  fs.mkdirSync(path.join(dir, 'questions'));
  fs.writeFileSync(path.join(dir, 'questions/m.js'), 'addModule("T", 1, [{"q":"x","options":["a","b"],"answer":5}]);');
  assert.throws(() => loadBank(dir), /bad answer/);
});
