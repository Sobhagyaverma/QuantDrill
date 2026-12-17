import jwt from 'jsonwebtoken';

export const SECRET = () => process.env.JWT_SECRET || 'dev-secret-change-me';

// With ALLOWED_EMAIL set the site is private: only that account can sign up, log in or read anything.
export const allowed = (email) => {
  const only = process.env.ALLOWED_EMAIL?.trim().toLowerCase();
  return !only || email?.toLowerCase() === only;
};

const check = (read) => (req, res, next) => {
  try {
    const { sub, email } = jwt.verify(read(req), SECRET());
    if (!allowed(email)) throw new Error('not allowed');
    req.userId = sub;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
};

export const requireAuth = check((req) => (req.headers.authorization || '').replace(/^Bearer /, ''));
// <img> tags cannot send a header, so pictures are checked against a cookie holding the same token.
export const requireCookie = check((req) => /(?:^|;\s*)token=([^;]+)/.exec(req.headers.cookie || '')?.[1]);
