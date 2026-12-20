import pg from "pg";
import { seedFixtures } from "./fixtures.ts";
import { migrate, recreateDatabase } from "./migrate.ts";

const url = process.env.DATABASE_URL ?? "postgres://postgres@localhost:54329/grnded_dev";
const cmd = process.argv[2];
const localShim = process.env.APP_ENV !== "production" && process.env.USE_SUPABASE_AUTH !== "true";

if (cmd === "reset") {
  // Local only: recreateDatabase refuses non-local hosts and non grnded_dev/test names.
  await recreateDatabase(url);
  await migrate(url, { localShim });
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await seedFixtures(c);
  await c.end();
  console.log("reset local database: migrated and seeded synthetic fixtures");
} else if (cmd === "migrate") {
  const applied = await migrate(url, { localShim });
  console.log(applied.length ? `applied: ${applied.join(", ")}` : "no pending migrations");
} else if (cmd === "seed") {
  if (process.env.APP_ENV === "production") throw new Error("refusing to seed synthetic fixtures in production");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await seedFixtures(c);
  await c.end();
  console.log("seeded synthetic fixtures (two tenants)");
} else {
  console.error("usage: cli.ts reset|migrate|seed");
  process.exit(1);
}
