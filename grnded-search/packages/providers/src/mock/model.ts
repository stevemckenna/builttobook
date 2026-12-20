import { ProviderError } from "../errors";
import type { CallOptions, ModelProvider, SiteScope, StructuredRequest } from "../types";
import { MockBase, type MockOptions, seededRandom } from "./common";

/**
 * Mock model. `responses` maps task name to the raw object the "model" returns,
 * which still goes through the caller's parser, exactly like real output.
 */
export class MockModelProvider extends MockBase implements ModelProvider {
  constructor(private readonly responses: Record<string, unknown> = {}, opts: MockOptions = {}) {
    super("mock-model", opts);
  }

  async generate<T>(scope: SiteScope, request: StructuredRequest<T>, opts?: CallOptions) {
    if (!(request.task in this.responses)) {
      throw new ProviderError("not_enabled", this.name, `no mock response registered for task ${request.task}`);
    }
    const raw = this.responses[request.task];
    return this.run(
      "generate",
      { task: request.task, promptVersion: request.promptVersion, input: request.input },
      opts,
      () => {
        try {
          return request.parse(raw);
        } catch {
          throw new ProviderError("bad_response", this.name, "model output failed schema validation");
        }
      },
      undefined as T,
    ).then((r) => {
      void scope;
      return r;
    });
  }

  embed(scope: SiteScope, text: string[], opts?: CallOptions) {
    return this.run(
      "embed",
      { count: text.length, text },
      opts,
      () =>
        text.map((t) => {
          const rnd = seededRandom(`${scope.orgId}|${t}`);
          return Array.from({ length: 8 }, () => Math.round((rnd() * 2 - 1) * 1000) / 1000);
        }),
      [] as number[][],
    );
  }
}
