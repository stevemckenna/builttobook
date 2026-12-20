import { createPool, type Pool } from "@grnded/db";

const globalForPool = globalThis as unknown as { grndedPool?: Pool };

export function getPool(): Pool {
  if (!globalForPool.grndedPool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    globalForPool.grndedPool = createPool(url);
  }
  return globalForPool.grndedPool;
}
