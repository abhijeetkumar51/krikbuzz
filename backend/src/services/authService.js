import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validateRegistration({ name, email, password }) {
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) return 'Name must contain 2–80 characters.';
  if (typeof email !== 'string' || !EMAIL.test(email.trim())) return 'Enter a valid email address.';
  if (typeof password !== 'string' || password.length < 8) return 'Password must contain at least 8 characters.';
  return null;
}
export const normalizeEmail = (email) => email.trim().toLowerCase();
export const hashPassword = (password) => bcrypt.hash(password, 12);
export const verifyPassword = (password, hash) => bcrypt.compare(password, hash);
export function issueToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === 'replace-with-a-long-random-secret') throw new Error('JWT_SECRET is not configured');
  return jwt.sign({ sub: user.id, role: user.role }, secret, { algorithm:'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}
export const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.created_at });
