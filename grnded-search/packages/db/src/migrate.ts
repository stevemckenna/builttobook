import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const here = dirname(fileURLToPath(import.meta.url));
export const MIGRATIONS_DIR = join(here, "..", "migrations");
export const LOCAL_SHIM = join(here, "..", "local", "supabase-shim.sql");

/** Apply pending migrations in filename order, each in its own transaction. */
export async function migrate(connectionString: string, opts: { localShim?: boolean } = {}): Promise<string[]> {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    if (opts.localShim) {
      const hasAuth = await client.query("select 1 from pg_namespace where nspname = 'auth'");
      if (hasAuth.rowCount === 0) await client.query(await readFile(LOCAL_SHIM, "utf8"));
    }
    await client.query(`create schema if not exists grnded_meta;
      create table if not exists grnded_meta.schema_migrations (name text primary key, applied_at timestamptz not null default now())`);
    const done = new Set(
      (await client.query<{ name: string }>("select name from grnded_meta.schema_migrations")).rows.map((r) => r.name),
    );
    const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();
    const applied: string[] = [];
    for (const f of files) {
      if (done.has(f)) continue;
      const sql = await readFile(join(MIGRATIONS_DIR, f), "utf8");
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query("insert into grnded_meta.schema_migrations (name) values ($1)", [f]);
        await client.query("commit");
        applied.push(f);
      } catch (e) {
        await client.query("rollback");
        throw new Error(`migration ${f} failed: ${(e as Error).message}`);
      }
    }
    return applied;
  } finally {
    await client.end();
  }
}

/** Drop and recreate a database. Refuses anything that does not look like a local test/dev DB. */
export async function recreateDatabase(connectionString: string): Promise<void> {
  const url = new URL(connectionString);
  const name = url.pathname.slice(1);
  if (!/^grnded_(test|dev)[a-z0-9_]*$/.test(name)) throw new Error(`refusing to recreate database "${name}"`);
  if (!["localhost", "127.0.0.1", "postgres"].includes(url.hostname)) {
    throw new Error(`refusing to recreate a non-local database (${url.hostname})`);
  }
  url.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  try {
    await admin.query(`drop database if exists ${name} with (force)`);
    await admin.query(`create database ${name}`);
  } finally {
    await admin.end();
  }
}
