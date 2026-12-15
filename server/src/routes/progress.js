import { Router } from 'express';
import { z } from 'zod';
import Question from '../models/Question.js';
import Progress from '../models/Progress.js';
import { requireAuth } from '../middleware/auth.js';
import { validate, wrap } from '../middleware/error.js';

const router = Router();
router.use(requireAuth);

const whole = z.number().int().min(0);
const saveSchema = z.object({
  picked: z.array(z.number().int().min(0).nullable()).max(30),
  times: z.array(z.number().min(0)).max(30),
  total: z.number().min(0),
  i: whole,
});
const importSchema = z.object({
  app: z.literal('quants-quiz'),
  progress: z.array(z.object({
    topic: z.string(), n: whole, best: whole, last: z.object({ score: whole, done: whole }).optional(),
  })).max(1000),
});

const view = (p) => ({ topic: p.topic, n: p.module, best: p.best, last: p.last });
const moduleKey = (req) => ({ user: req.userId, topic: req.params.topic, module: Number(req.params.n) });

router.get('/', wrap(async (req, res) => {
  res.json((await Progress.find({ user: req.userId }).lean()).map(view));
}));

// The score is worked out here from the answer key, never taken from the client.
router.put('/:topic/:n', validate(saveSchema), wrap(async (req, res) => {
  const key = moduleKey(req);
  const qs = await Question.find({ topic: key.topic, module: key.module }).sort('index').select('answer options').lean();
  if (!qs.length) return res.status(404).json({ error: 'Module not found' });
  const { picked, times, total, i } = req.body;
  if (picked.length > qs.length || picked.some((p, k) => p !== null && p >= qs[k].options.length) || i >= qs.length) {
    return res.status(400).json({ error: 'Answers do not fit this module' });
  }
  const score = picked.filter((p, k) => p === qs[k].answer).length;
  const done = picked.filter((p) => p !== null).length;
  const prev = await Progress.findOne(key).select('best');
  const doc = await Progress.findOneAndUpdate(
    key,
    { $set: { last: { score, done, picked, times, total, i }, best: Math.max(prev?.best ?? 0, score) } },
    { upsert: true, returnDocument: 'after' },
  );
  res.json(view(doc));
}));

// "Retake": forget the saved answers but keep the score until the user answers again.
router.post('/:topic/:n/reset', wrap(async (req, res) => {
  await Progress.updateOne(moduleKey(req), { $unset: { 'last.picked': '', 'last.times': '', 'last.total': '', 'last.i': '' } });
  res.status(204).end();
}));

router.get('/export', wrap(async (req, res) => {
  const rows = await Progress.find({ user: req.userId }).lean();
  res.json({ app: 'quants-quiz', progress: rows.map((p) => ({ topic: p.topic, n: p.module, best: p.best, last: p.last && { score: p.last.score, done: p.last.done } })) });
}));

// Never lowers a score that is already there. A bad file is rejected before anything is written.
router.post('/import', validate(importSchema), wrap(async (req, res) => {
  const counts = new Map((await Question.aggregate([{ $group: { _id: { t: '$topic', m: '$module' }, c: { $sum: 1 } } }])).map((r) => [`${r._id.t}:${r._id.m}`, r.c]));
  for (const r of req.body.progress) {
    const c = counts.get(`${r.topic}:${r.n}`);
    if (c === undefined || r.best > c || (r.last && (r.last.score > c || r.last.done > c))) {
      return res.status(400).json({ error: 'That backup file is damaged, so nothing was imported.' });
    }
  }
  let updated = 0;
  for (const r of req.body.progress) {
    const key = { user: req.userId, topic: r.topic, module: r.n };
    const old = await Progress.findOne(key);
    const best = Math.max(old?.best ?? 0, r.best);
    const takeLast = r.last && (r.last.done > (old?.last?.done ?? -1));
    if (old && best === old.best && !takeLast) continue;
    await Progress.updateOne(key, { $set: { best, ...(takeLast && { last: r.last }) } }, { upsert: true });
    updated++;
  }
  res.json({ updated });
}));

export default router;
