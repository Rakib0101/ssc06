// Applies supabase/schema.sql to the database in POSTGRES_URL_NON_POOLING (or POSTGRES_URL).
// Usage: vercel env pull .env.local && npm run db:migrate
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config({ path: '.env.local' });
dotenv.config();

const url = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
if (!url) {
  console.error('Missing POSTGRES_URL_NON_POOLING / POSTGRES_URL. Run `vercel env pull .env.local` first.');
  process.exit(1);
}

const dir = path.dirname(fileURLToPath(import.meta.url));
const sql = readFileSync(path.join(dir, '..', 'supabase', 'schema.sql'), 'utf8');
const client = new pg.Client({
  connectionString: url.replace(/[?&]sslmode=[^&]*/, ''),
  ssl: { rejectUnauthorized: false },
});
await client.connect();
await client.query(sql);
const { rows } = await client.query(
  "select table_name from information_schema.tables where table_schema='public' order by 1"
);
console.log('Schema applied. Tables:', rows.map((r) => r.table_name).join(', '));
await client.end();
