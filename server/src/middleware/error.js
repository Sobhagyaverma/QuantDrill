import { ZodError } from 'zod';

export const validate = (schema) => (req, _res, next) => {
  req.body = schema.parse(req.body); // ZodError is handled in errorHandler
  next();
};

// Express 4 does not catch async rejections, so route handlers are wrapped.
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Invalid input', details: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`) });
  }
  if (err.code === 11000) return res.status(409).json({ error: 'Email already registered' });
  if (err.name === 'CastError') return res.status(404).json({ error: 'Not found' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
}
