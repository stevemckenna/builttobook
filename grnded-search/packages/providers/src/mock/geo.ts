import { type Market, marketKey } from "@grnded/domain";
import type { CallOptions, FrozenPrompt, GeoProvider, GeoResponse, SiteScope } from "../types";
import { MockBase, type MockOptions, seededRandom } from "./common";

export class MockGeoProvider extends MockBase implements GeoProvider {
  constructor(private readonly modelId = "mock-model-2026-12", opts: MockOptions = {}) {
    super("mock-geo", opts);
  }

  sample(scope: SiteScope, prompt: FrozenPrompt, market: Market, opts?: CallOptions) {
    return this.run(
      "llm_response",
      { prompt: prompt.hash, market: marketKey(market), model: this.modelId },
      opts,
      (): GeoResponse => {
        const rnd = seededRandom(`${prompt.hash}|${this.modelId}`);
        const citationsObservable = rnd() > 0.3;
        void scope;
        return {
          surface: "api",
          modelId: this.modelId,
          toolMode: "web_search",
          answerText: `Mock answer for prompt ${prompt.id} v${prompt.version}.`,
          citations: citationsObservable ? [{ url: "https://competitor-1.example/guide", title: null }] : null,
        };
      },
      {
        surface: "api",
        modelId: this.modelId,
        toolMode: "web_search",
        answerText: "",
        citations: null,
      } as GeoResponse,
    );
  }
}
