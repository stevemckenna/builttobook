import { type TransitionTable, assertTransition } from "./state-machine";

/** Content workflow from SPEC.md section 8.5. */
export const CONTENT_STATES = [
  "Idea",
  "Researching",
  "NeedsEvidence",
  "BriefReady",
  "BriefApproved",
  "Drafting",
  "DraftReady",
  "Checking",
  "NeedsRevision",
  "QAReady",
  "EditorApproved",
  "CMSDraft",
  "PublishApproved",
  "Publishing",
  "ReconcileRequired",
  "Published",
  "Monitoring",
] as const;
export type ContentState = (typeof CONTENT_STATES)[number];

export const CONTENT_TRANSITIONS: TransitionTable<ContentState> = {
  Idea: ["Researching"],
  Researching: ["BriefReady", "NeedsEvidence"],
  NeedsEvidence: ["Researching"],
  BriefReady: ["BriefApproved"],
  BriefApproved: ["Drafting"],
  Drafting: ["DraftReady"],
  DraftReady: ["Checking"],
  Checking: ["NeedsRevision", "QAReady"],
  NeedsRevision: ["Drafting"],
  QAReady: ["EditorApproved"],
  EditorApproved: ["CMSDraft"],
  CMSDraft: ["PublishApproved"],
  PublishApproved: ["Publishing"],
  Publishing: ["Published", "ReconcileRequired"],
  ReconcileRequired: ["Published", "CMSDraft"],
  Published: ["Monitoring"],
  Monitoring: ["Idea"],
};

/** States that require a human approval record bound to an exact revision hash. */
export const APPROVAL_GATED: Partial<Record<ContentState, "brief" | "editor" | "publish">> = {
  BriefApproved: "brief",
  EditorApproved: "editor",
  PublishApproved: "publish",
};

export function assertContentTransition(from: ContentState, to: ContentState): void {
  assertTransition(CONTENT_TRANSITIONS, from, to, "content");
}
