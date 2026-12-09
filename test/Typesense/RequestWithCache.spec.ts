import { describe, it, expect } from "vitest";
import type { HttpClient } from "../../src/Typesense/ApiCall";
import RequestWithCache from "../../src/Typesense/RequestWithCache";

describe("RequestWithCache.clearCache", function () {
  it.each([false, true])(
    "does not cache a search that completes after being cleared (refreshed first: %s)",
    async function (refreshFirst) {
      const cache = new RequestWithCache();
      let finishEarlier!: (value: string) => void;
      const earlierResponse = new Promise<string>((resolve) => {
        finishEarlier = resolve;
      });
      let requests = 0;
      const client = {
        get() {
          requests += 1;
          return requests === 1 ? earlierResponse : Promise.resolve("fresh");
        },
      } as unknown as HttpClient;

      const params = {
        path: "/collections/books/documents/search",
        queryParams: { q: "books", query_by: "title" },
        isStreamingRequest: false,
      };
      const search = () => cache.perform(client, "get", params, {});

      const earlier = search();
      cache.clearCache();
      if (refreshFirst) {
        expect(await search()).toBe("fresh");
      }

      finishEarlier("stale");
      expect(await earlier).toBe("stale");
      expect(await search()).toBe("fresh");
      expect(requests).toBe(2);
    },
  );
});
