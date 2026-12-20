import { listSites } from "@grnded/db";
import { redirect } from "next/navigation";
import { WorkspaceShell } from "../workspace-shell";
import { currentUser } from "@/lib/current-user";
import { getPool } from "@/lib/db";
import { nextAction } from "./next-action";

export const dynamic = "force-dynamic";

export default async function Portfolio() {
  const user = await currentUser();
  if (!user) redirect("/");
  const sites = await listSites(getPool(), user.id);
  return (
    <WorkspaceShell active="Portfolio" title="Portfolio" user={user.label}>
      {sites.length === 0 ? (
        <p>No sites are assigned to you. Access is always explicit: an owner has to assign you to a site.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Site</th>
              <th>Client</th>
              <th>Agency</th>
              <th>Your role</th>
              <th>Next action</th>
            </tr>
          </thead>
          <tbody>
            {sites.map((s) => {
              const a = nextAction(s);
              return (
                <tr key={s.id}>
                  <td>
                    <a href={`/sites/${s.id}`}>{s.domain}</a>
                  </td>
                  <td>{s.clientName}</td>
                  <td>{s.orgName}</td>
                  <td>{s.myRole.replace("_", " ")}</td>
                  <td>
                    <span className={`tag ${a.tone}`}>{a.label}</span>
                    <div style={{ fontSize: 13, marginTop: 4 }}>{a.detail}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </WorkspaceShell>
  );
}
