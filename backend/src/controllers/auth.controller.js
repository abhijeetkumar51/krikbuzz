import { createUser, findUserByEmail, listUsers } from '../repositories/userRepository.js';
import { hashPassword, issueToken, normalizeEmail, publicUser, validateRegistration, verifyPassword } from '../services/authService.js';

export async function register(req, res, next) {
  try {
    const error = validateRegistration(req.body);
    if (error) return res.status(400).json({ error });
    const email = normalizeEmail(req.body.email);
    if (await findUserByEmail(email)) return res.status(409).json({ error: 'An account with this email already exists.' });
    const user = await createUser({ name: req.body.name, email, passwordHash: await hashPassword(req.body.password) });
    return res.status(201).json({ user: publicUser(user), token: issueToken(user) });
  } catch (error) { return next(error); }
}
export async function login(req, res, next) {
  try {
    const email = typeof req.body.email === 'string' ? normalizeEmail(req.body.email) : '';
    const user = await findUserByEmail(email);
    if (!user || !(await verifyPassword(req.body.password || '', user.password_hash))) return res.status(401).json({ error: 'Invalid email or password.' });
    return res.json({ user: publicUser(user), token: issueToken(user) });
  } catch (error) { return next(error); }
}
export function me(req, res) { return res.json({ user: publicUser(req.user) }); }
export async function users(_req, res, next) {
  try { return res.json({ users: (await listUsers()).map(publicUser) }); } catch (error) { return next(error); }
}
