import { DomainError } from "@grnded/domain";
import { randomUUID } from "node:crypto";
import { sessionFromCookieHeader } from "./session";

type Handler = (ctx: { userId: string; correlationId: string }) => Promise<unknown>;

/**
 * Wrap a JSON API handler: resolve the user from the session only, attach a
 * correlation id, and map domain errors to status codes without leaking detail.
 */
export async function apiHandler(req: Request, handler: Handler): Promise<Response> {
  const correlationId = randomUUID();
  const headers = { "content-type": "application/json", "x-correlation-id": correlationId, "cache-control": "no-store" };
  const session = sessionFromCookieHeader(req.headers.get("cookie"));
  if (!session) {
    return new Response(JSON.stringify({ error: "UNAUTHENTICATED", correlationId }), { status: 401, headers });
  }
  try {
    const data = await handler({ userId: session.userId, correlationId });
    return new Response(JSON.stringify({ data, correlationId }), { status: 200, headers });
  } catch (e) {
    if (e instanceof DomainError) {
      return new Response(JSON.stringify({ error: e.code, message: e.message, correlationId }), {
        status: e.httpStatus,
        headers,
      });
    }
    console.error(`[${correlationId}] unhandled API error`, (e as Error).name);
    return new Response(JSON.stringify({ error: "INTERNAL", correlationId }), { status: 500, headers });
  }
}
