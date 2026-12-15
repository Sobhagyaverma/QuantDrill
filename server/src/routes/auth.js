import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import { SECRET, requireAuth } from '../middleware/auth.js';
import { validate, wrap } from '../middleware/error.js';

const router = Router();
const sign = (u) => ({
  token: jwt.sign({ sub: u.id }, SECRET(), { expiresIn: '7d' }),
  user: { id: u.id, name: u.name, email: u.email },
});

const registerSchema = z.object({
  name: z.string().trim().min(1).max(40),
  email: z.string().trim().email(),
  password: z.string().min(8).max(100),
});

router.post('/register', validate(registerSchema), wrap(async (req, res) => {
  const { name, email, password } = req.body;
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json(sign(user));
}));

router.post('/login', validate(z.object({ email: z.string().email(), password: z.string().min(1) })), wrap(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  res.json(sign(user));
}));

router.get('/me', requireAuth, wrap(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: 'Please log in' });
  res.json({ user: { id: user.id, name: user.name, email: user.email } });
}));

export default router;
