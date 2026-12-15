import { Router } from 'express';
import { z } from 'zod';
import Question from '../models/Question.js';
import { requireAuth } from '../middleware/auth.js';
import { validate, wrap } from '../middleware/error.js';
import { sample } from '../lib/sample.js';

const router = Router();
router.use(requireAuth);

const fields = '-_id topic module index q img options answer why note page';

router.get('/topics', wrap(async (_req, res) => {
  const rows = await Question.aggregate([
    { $group: { _id: { topic: '$topic', module: '$module' }, count: { $sum: 1 }, order: { $min: '$topicOrder' } } },
    { $sort: { order: 1, '_id.module': 1 } },
  ]);
  const topics = [];
  for (const r of rows) {
    let t = topics.find((x) => x.topic === r._id.topic);
    if (!t) topics.push((t = { topic: r._id.topic, modules: [] }));
    t.modules.push({ n: r._id.module, count: r.count });
  }
  res.json(topics);
}));

router.get('/topics/:topic/modules/:n', wrap(async (req, res) => {
  const questions = await Question.find({ topic: req.params.topic, module: Number(req.params.n) }).sort('index').select(fields).lean();
  if (!questions.length) return res.status(404).json({ error: 'Module not found' });
  res.json(questions);
}));

// Random questions taken evenly across the chosen topics. Scores are not saved.
const mixedSchema = z.object({ topics: z.array(z.string()).min(1).max(100), count: z.number().int().min(1).max(200) });
router.post('/mixed', validate(mixedSchema), wrap(async (req, res) => {
  const all = await Question.find({ topic: { $in: req.body.topics } }).select(fields).lean();
  if (!all.length) return res.status(404).json({ error: 'No questions for those topics' });
  const piles = req.body.topics.map((t) => all.filter((q) => q.topic === t));
  res.json(sample(piles, req.body.count));
}));

export default router;
