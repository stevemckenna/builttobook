import { listSites } from "@grnded/db";
import { apiHandler } from "@/lib/api";
import { getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return apiHandler(req, ({ userId }) => listSites(getPool(), userId));
}
