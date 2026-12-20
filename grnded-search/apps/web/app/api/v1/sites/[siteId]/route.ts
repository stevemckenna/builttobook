import { getSite } from "@grnded/db";
import { apiHandler } from "@/lib/api";
import { getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await ctx.params;
  return apiHandler(req, ({ userId }) => getSite(getPool(), userId, siteId));
}
