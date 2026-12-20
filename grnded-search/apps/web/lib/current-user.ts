import { FIXTURE_USERS } from "@grnded/db";
import { cookies } from "next/headers";
import { decodeSession, devSessionsEnabled, SESSION_COOKIE } from "./session";

export async function currentUser(): Promise<{ id: string; label: string } | null> {
  if (!devSessionsEnabled()) return null;
  const jar = await cookies();
  const s = decodeSession(jar.get(SESSION_COOKIE)?.value, process.env.DEV_SESSION_SECRET!);
  if (!s) return null;
  const fx = FIXTURE_USERS.find((u) => u.id === s.userId);
  return { id: s.userId, label: fx?.label ?? "Signed-in user" };
}
