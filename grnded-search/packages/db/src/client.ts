import pg from "pg";

export type Pool = pg.Pool;
export type Tx = pg.PoolClient;

export function createPool(connectionString: string): Pool {
  return new pg.Pool({ connectionString, max: 10 });
}

async function inTx<T>(pool: Pool, setup: (c: Tx) => Promise<void>, fn: (c: Tx) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await setup(client);
    const out = await fn(client);
    await client.query("commit");
    return out;
  } catch (e) {
    await client.query("rollback").catch(() => undefined);
    throw e;
  } finally {
    client.release();
  }
}

/**
 * Run as an end user: role `authenticated` with the user id in the JWT claims,
 * exactly how Supabase evaluates RLS. Settings are transaction-local, so a
 * pooled connection can never carry one user's identity into another request.
 */
export function withUser<T>(pool: Pool, userId: string, fn: (c: Tx) => Promise<T>): Promise<T> {
  return inTx(
    pool,
    async (c) => {
      await c.query("set local role authenticated");
      await c.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: userId, role: "authenticated" }),
      ]);
    },
    fn,
  );
}

/**
 * Run as the service role (bypasses RLS). Only server-side workers may use it,
 * and they must authorize first: see services/worker.ts loadScopedSite().
 */
export function withService<T>(pool: Pool, fn: (c: Tx) => Promise<T>): Promise<T> {
  return inTx(pool, async (c) => void (await c.query("set local role service_role")), fn);
}
