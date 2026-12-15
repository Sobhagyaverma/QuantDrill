import jwt from 'jsonwebtoken';

export const SECRET = () => process.env.JWT_SECRET || 'dev-secret-change-me';

export function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  try {
    req.userId = jwt.verify(token, SECRET()).sub;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}
