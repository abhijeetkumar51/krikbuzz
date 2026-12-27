import jwt from 'jsonwebtoken';
import { findUserById } from '../repositories/userRepository.js';

export async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET,{algorithms:['HS256']});
    const user = await findUserById(payload.sub);
    if (!user) return res.status(401).json({ error: 'Account no longer exists' });
    req.user = user;
    return next();
  } catch { return res.status(401).json({ error: 'Invalid or expired token' }); }
}
export function requireRole(role) {
  return (req, res, next) => req.user?.role === role ? next() : res.status(403).json({ error: 'Insufficient permissions' });
}
