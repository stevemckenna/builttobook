import { getSite } from "@grnded/db";
import { DomainError } from "@grnded/domain";
import { notFound, redirect } from "next/navigation";
import { WorkspaceShell } from "../../workspace-shell";
import { currentUser } from "@/lib/current-user";
import { getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SitePage({ params }: { params: Promise<{ siteId: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  const { siteId } = await params;
  const site = await getSite(getPool(), user.id, siteId).catch((e) => {
    if (e instanceof DomainError && e.code === "NOT_FOUND") notFound();
    throw e;
  });
  return (
    <WorkspaceShell active="Portfolio" title={site.domain} user={user.label}>
      <dl>
        <dt>Client</dt>
        <dd>{site.clientName}</dd>
        <dt>Agency</dt>
        <dd>{site.orgName}</dd>
        <dt>Market</dt>
        <dd>
          {site.country} / {site.locale}
        </dd>
        <dt>Crawl consent</dt>
        <dd>
          {site.crawlConsent
            ? `Current, expires ${new Date(site.consentExpiresAt!).toISOString().slice(0, 10)}`
            : "None recorded. No crawl can start."}
        </dd>
        <dt>Your role</dt>
        <dd>{site.myRole.replace("_", " ")}</dd>
      </dl>
      <p>
        <a href="/portfolio">Back to portfolio</a>
      </p>
    </WorkspaceShell>
  );
}
