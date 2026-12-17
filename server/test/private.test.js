import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { seedImages } from '../src/lib/images.js';

let mongod;
const me = { name: 'Me', email: 'me@example.com', password: 'password123' };

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pics-'));
  fs.mkdirSync(path.join(dir, 'questions/t/img'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'questions/t/img/a.png'), 'png-bytes');
  await seedImages(dir);
});
after(async () => { delete process.env.ALLOWED_EMAIL; await mongoose.disconnect(); await mongod.stop(); });

test('private site: only the allowed email gets in, pictures need its cookie', async () => {
  const outsider = await request(app).post('/api/auth/register').send({ ...me, email: 'other@example.com' });
  process.env.ALLOWED_EMAIL = me.email;
  assert.equal((await request(app).post('/api/auth/register').send({ ...me, email: 'third@example.com' })).status, 403);
  assert.equal((await request(app).get('/api/topics').set('Authorization', `Bearer ${outsider.body.token}`)).status, 401);
  const { body } = await request(app).post('/api/auth/register').send(me);
  assert.equal((await request(app).get('/questions/t/img/a.png')).status, 401);
  assert.equal((await request(app).get('/questions/t/img/a.png').set('Cookie', `token=${outsider.body.token}`)).status, 401);
  const pic = await request(app).get('/questions/t/img/a.png').set('Cookie', `token=${body.token}`);
  assert.equal(pic.status, 200);
  assert.equal(pic.body.toString(), 'png-bytes');
});
