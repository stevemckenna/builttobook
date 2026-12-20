/**
 * Roles and the authorization matrix from SPEC.md section 12.
 * The database enforces read scope with RLS; this matrix gates actions in
 * the service layer. Anything not listed is denied.
 */
export const ORG_ROLES = ["owner", "strategist", "editor", "client_reviewer", "viewer"] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

export const ACTIONS = [
  "site.read_metrics",
  "site.create",
  "site.manage_consent",
  "crawl.start",
  "strategy.edit",
  "content.create",
  "content.comment",
  "content.approve_brief",
  "cms.create_draft",
  "cms.publish_live",
  "admin.manage_credentials",
  "admin.manage_users",
  "admin.manage_budget",
  "outbound.send",
] as const;
export type Action = (typeof ACTIONS)[number];

/** Grants that a site-level assignment can add for editors (e.g. "if granted"). */
export type SiteGrant = "strategy.edit" | "content.approve_brief" | "cms.create_draft" | "cms.publish_live";

const MATRIX: Record<OrgRole, readonly Action[]> = {
  owner: ACTIONS,
  strategist: [
    "site.read_metrics",
    "site.create",
    "crawl.start",
    "strategy.edit",
    "content.create",
    "content.comment",
    "content.approve_brief",
    "cms.create_draft",
  ],
  editor: ["site.read_metrics", "content.create", "content.comment"],
  client_reviewer: ["site.read_metrics", "content.comment"],
  viewer: ["site.read_metrics"],
};

/** Actions that may only be performed by a human, never by an automated job. */
export const HUMAN_ONLY_ACTIONS: readonly Action[] = ["cms.publish_live", "outbound.send", "content.approve_brief"];

export type Actor = {
  role: OrgRole;
  /** True when the actor has an explicit site_access row for the target site. */
  assignedToSite: boolean;
  siteGrants?: readonly SiteGrant[];
  isAutomated?: boolean;
};

export function can(actor: Actor, action: Action): boolean {
  if (actor.isAutomated && HUMAN_ONLY_ACTIONS.includes(action)) return false;
  // Every site action needs an assignment, owners included: access is explicit.
  if (!actor.assignedToSite && action !== "site.create" && !action.startsWith("admin.")) return false;
  if (MATRIX[actor.role].includes(action)) return true;
  if (actor.role === "editor" && actor.siteGrants?.includes(action as SiteGrant)) return true;
  return false;
}
