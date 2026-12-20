import { FIXTURE_USERS } from "@grnded/db";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/current-user";
import { devSessionsEnabled } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (await currentUser()) redirect("/portfolio");
  if (!devSessionsEnabled()) {
    return (
      <main className="main">
        <h2>Sign-in not configured</h2>
        <p>
          Production sign-in (Supabase Auth) is not built yet. For local development set <code>APP_ENV=local</code>{" "}
          and a 32+ character <code>DEV_SESSION_SECRET</code>.
        </p>
      </main>
    );
  }
  return (
    <main className="main">
      <h2>Choose a synthetic user</h2>
      <p>Each user belongs to a fictional agency. Sign in as different users to see what each one can and cannot see.</p>
      <div className="cards">
        {FIXTURE_USERS.map((u) => (
          <div className="card" key={u.id}>
            <form method="post" action="/api/dev-session">
              <input type="hidden" name="userId" value={u.id} />
              <button type="submit">{u.label}</button>
            </form>
          </div>
        ))}
      </div>
    </main>
  );
}
