import { ProviderError } from "../errors";
import { sha256 } from "../hash";
import type { ApprovedDraft, CmsCapabilities, CmsProvider, RemotePost, SiteScope } from "../types";
import { FIXED_EPOCH } from "./common";

export type MockCmsOptions = {
  /** Simulate a network timeout after the remote write succeeded. */
  timeoutAfterWrite?: boolean;
  /** Live publishing is off unless a test explicitly enables it. */
  allowPublish?: boolean;
};

/** In-memory CMS used to test idempotency and reconciliation without any real site. */
export class MockCmsProvider implements CmsProvider {
  readonly name = "mock-cms";
  private readonly posts = new Map<string, RemotePost & { siteId: string }>();
  private readonly byKey = new Map<string, string>();
  private seq = 0;

  constructor(private readonly opts: MockCmsOptions = {}) {}

  async capabilities(): Promise<CmsCapabilities> {
    return { drafts: true, publish: Boolean(this.opts.allowPublish), customMeta: [], idempotencyLookup: true };
  }

  async getPost(scope: SiteScope, remoteId: string): Promise<RemotePost> {
    const p = this.posts.get(remoteId);
    if (!p || p.siteId !== scope.siteId) throw new ProviderError("bad_response", this.name, "post not found");
    const { siteId: _s, ...post } = p;
    return post;
  }

  /** Lookup used for reconciliation after an unknown write outcome. */
  async findByIdempotencyKey(scope: SiteScope, key: string): Promise<RemotePost | null> {
    const id = this.byKey.get(`${scope.siteId}|${key}`);
    return id ? this.getPost(scope, id) : null;
  }

  async upsertDraft(scope: SiteScope, input: ApprovedDraft, idempotencyKey: string) {
    const mapKey = `${scope.siteId}|${idempotencyKey}`;
    let remoteId = this.byKey.get(mapKey);
    if (!remoteId) {
      const slugTaken = [...this.posts.values()].some((p) => p.siteId === scope.siteId && p.slug === input.slug);
      if (slugTaken) throw new ProviderError("bad_response", this.name, `slug collision: ${input.slug}`);
      remoteId = `mock-${++this.seq}`;
      this.byKey.set(mapKey, remoteId);
    }
    const post = {
      siteId: scope.siteId,
      remoteId,
      status: "draft" as const,
      slug: input.slug,
      url: null,
      contentHash: sha256(input.html),
    };
    this.posts.set(remoteId, post);
    if (this.opts.timeoutAfterWrite) {
      throw new ProviderError("write_outcome_unknown", this.name, "timeout after request was sent");
    }
    const { siteId: _s, ...data } = post;
    return {
      data,
      provenance: {
        provider: this.name,
        endpoint: "upsert_draft",
        fetchedAt: FIXED_EPOCH.toISOString(),
        requestHash: sha256(idempotencyKey),
        mock: true,
      },
      warnings: [],
    };
  }

  async publish(scope: SiteScope, remoteId: string, approvalId: string): Promise<never> {
    void scope;
    void remoteId;
    void approvalId;
    throw new ProviderError("not_enabled", this.name, "live publishing is disabled in this phase");
  }
}
