import express from 'express';
import cors from 'cors';
import path from 'node:path';
import authRoutes from './routes/auth.js';
import quizRoutes from './routes/quiz.js';
import progressRoutes from './routes/progress.js';
import { errorHandler } from './middleware/error.js';
import { QUESTIONS_DIR } from './config.js';

export const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/questions', express.static(path.join(QUESTIONS_DIR, 'questions'))); // question pictures
app.use('/api/auth', authRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api', quizRoutes);
// the built website (client/dist), so one host serves both; in dev Vite serves it instead
app.use(express.static(path.join(import.meta.dirname, '../../client/dist')));
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);
