import { randomUUID } from 'node:crypto';
import { pool } from '../config/db.js';

export async function createUser({ name, email, passwordHash }) {
  const id = randomUUID();
  const { rows } = await pool.query(
    `INSERT INTO users(id, name, email, password_hash) VALUES($1, $2, $3, $4) RETURNING *`,
    [id, name.trim(), email, passwordHash],
  );
  return rows[0];
}
export async function findUserByEmail(email) {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}
export async function findUserById(id) {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}
export async function listUsers() {
  const { rows } = await pool.query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
  return rows;
}
export async function updateUserRole(id, role) {
  const { rows } = await pool.query('UPDATE users SET role=$2, updated_at=NOW() WHERE id=$1 RETURNING *', [id, role]);
  return rows[0] || null;
}
