import pg from "pg";
import { seedFixtures } from "./fixtures";
import { migrate, recreateDatabase } from "./migrate";

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres@localhost:54329/grnded_test";

export default async function setup(): Promise<void> {
  await recreateDatabase(TEST_DATABASE_URL);
  await migrate(TEST_DATABASE_URL, { localShim: true });
  const c = new pg.Client({ connectionString: TEST_DATABASE_URL });
  await c.connect();
  await seedFixtures(c);
  await c.end();
}
