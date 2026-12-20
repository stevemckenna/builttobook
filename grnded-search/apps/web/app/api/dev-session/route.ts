import { FIXTURE_USERS } from "@grnded/db";
import { devSessionsEnabled, encodeSession, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Local-only sign-in as a synthetic fixture user. Form POST from the home page. */
export async function POST(req: Request) {
  if (!devSessionsEnabled()) return new Response("Not available", { status: 404 });
  const form = await req.formData();
  if (form.get("signout")) {
    return new Response(null, {
      status: 303,
      headers: { location: "/", "set-cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` },
    });
  }
  const userId = String(form.get("userId") ?? "");
  if (!FIXTURE_USERS.some((u) => u.id === userId)) return new Response("Unknown fixture user", { status: 400 });
  const token = encodeSession(userId, process.env.DEV_SESSION_SECRET!);
  return new Response(null, {
    status: 303,
    headers: {
      location: "/portfolio",
      "set-cookie": `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}`,
    },
  });
}
