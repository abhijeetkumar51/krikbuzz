import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/db.js';

const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../database/migrations');
const files = (await fs.readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
const lock=await pool.connect();
await lock.query("SELECT pg_advisory_lock(837223)");
if(!process.argv.includes("--status"))await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
const exists=(await pool.query("SELECT to_regclass('schema_migrations') AS id")).rows[0].id;
for (const file of files) {
  const applied = exists && await pool.query('SELECT 1 FROM schema_migrations WHERE name = $1', [file]);
  if(process.argv.includes('--status')) { console.log(file, applied?.rowCount?'applied':'pending'); continue; }
  if (applied.rowCount) continue;
  const sql = await fs.readFile(path.join(directory, file), 'utf8');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations(name) VALUES($1)', [file]);
    await client.query('COMMIT');
    console.log(`Applied ${file}`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}
lock.release(true);
await pool.end();
