import { createPool } from "./client";
import { TEST_DATABASE_URL } from "./test-global-setup";

export function testPool() {
  return createPool(TEST_DATABASE_URL);
}
