import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Client, SearchClient } from "../../src/Typesense";
import ApiCall from "../../src/Typesense/ApiCall";
import Collection from "../../src/Typesense/Collection";
import { SearchOnlyCollection } from "../../src/Typesense/SearchOnlyCollection";
import Alias from "../../src/Typesense/Alias";
import Key from "../../src/Typesense/Key";
import Preset from "../../src/Typesense/Preset";
import Stopword from "../../src/Typesense/Stopword";
import Conversation from "../../src/Typesense/Conversation";
import ConversationModel from "../../src/Typesense/ConversationModel";
import NLSearchModel from "../../src/Typesense/NLSearchModel";
import SynonymSet from "../../src/Typesense/SynonymSet";
import SynonymSetItem from "../../src/Typesense/SynonymSetItem";
import CurationSet from "../../src/Typesense/CurationSet";
import CurationSetItem from "../../src/Typesense/CurationSetItem";
import { Document } from "../../src/Typesense/Document";
import Override from "../../src/Typesense/Override";
import Synonym from "../../src/Typesense/Synonym";
import AnalyticsRule from "../../src/Typesense/AnalyticsRule";
import AnalyticsRuleV1 from "../../src/Typesense/AnalyticsRuleV1";
import StemmingDictionary from "../../src/Typesense/StemmingDictionary";

const prototypeNames = [
  "constructor",
  "toString",
  "hasOwnProperty",
  "__proto__",
];

const clientFactories = [
  [
    "collections",
    (client: Client, id: string) => client.collections(id),
    Collection,
  ],
  ["aliases", (client: Client, id: string) => client.aliases(id), Alias],
  ["presets", (client: Client, id: string) => client.presets(id), Preset],
  ["stopwords", (client: Client, id: string) => client.stopwords(id), Stopword],
  [
    "conversations",
    (client: Client, id: string) => client.conversations(id),
    Conversation,
  ],
  [
    "nlSearchModels",
    (client: Client, id: string) => client.nlSearchModels(id),
    NLSearchModel,
  ],
  [
    "synonymSets",
    (client: Client, id: string) => client.synonymSets(id),
    SynonymSet,
  ],
  [
    "curationSets",
    (client: Client, id: string) => client.curationSets(id),
    CurationSet,
  ],
  [
    "documents",
    (client: Client, id: string) => client.collections("parent").documents(id),
    Document,
  ],
  [
    "overrides",
    (client: Client, id: string) => client.collections("parent").overrides(id),
    Override,
  ],
  [
    "synonyms",
    (client: Client, id: string) => client.collections("parent").synonyms(id),
    Synonym,
  ],
  [
    "analytics rules",
    (client: Client, id: string) => client.analytics.rules(id),
    AnalyticsRule,
  ],
  [
    "legacy analytics rules",
    (client: Client, id: string) => client.analyticsV1.rules(id),
    AnalyticsRuleV1,
  ],
  [
    "conversation models",
    (client: Client, id: string) => client.conversations().models(id),
    ConversationModel,
  ],
  [
    "stemming dictionaries",
    (client: Client, id: string) => client.stemming.dictionaries(id),
    StemmingDictionary,
  ],
  [
    "synonym set items",
    (client: Client, id: string) => client.synonymSets("parent").items(id),
    SynonymSetItem,
  ],
  [
    "curation set items",
    (client: Client, id: string) => client.curationSets("parent").items(id),
    CurationSetItem,
  ],
] as const;

function configuration() {
  return {
    nodes: [{ host: "node0", port: 8108, protocol: "http" }],
    apiKey: "xyz",
    randomizeNodes: false,
  };
}

describe("Named resource caches", () => {
  let client: Client;
  let searchClient: SearchClient;

  beforeEach(() => {
    // Resource factories are local. Reject any unexpected transport operation.
    vi.spyOn(ApiCall.prototype, "performRequest").mockRejectedValue(
      new Error("Resource factories must not make requests"),
    );
    client = new Client(configuration());
    searchClient = new SearchClient(configuration());
  });

  afterEach(() => {
    expect(ApiCall.prototype.performRequest).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  for (const [name, factory, resourceType] of clientFactories) {
    it(`returns cached ${name} handles for prototype-named identifiers`, () => {
      for (const id of prototypeNames) {
        const resource = factory(client, id);
        if (name === "collections") {
          expect(() => client.collections(id).documents()).not.toThrow();
        }
        expect(resource).toBeInstanceOf(resourceType);
        expect(factory(client, id)).toBe(resource);
      }
    });
  }

  it("returns cached SearchClient collections for prototype-named identifiers", () => {
    for (const id of prototypeNames) {
      const collection = searchClient.collections(id);
      expect(() => collection.documents()).not.toThrow();
      expect(collection).toBeInstanceOf(SearchOnlyCollection);
      expect(searchClient.collections(id)).toBe(collection);
    }
    expect(() => searchClient.clearCache()).not.toThrow();
  });

  it("memoizes ordinary identifiers without merging different names", () => {
    for (const [, factory, resourceType] of clientFactories) {
      const resource = factory(client, "ordinary");
      expect(resource).toBeInstanceOf(resourceType);
      expect(factory(client, "ordinary")).toBe(resource);
      expect(factory(client, "other")).not.toBe(resource);
    }
    const collection = searchClient.collections("ordinary");
    expect(searchClient.collections("ordinary")).toBe(collection);
    expect(searchClient.collections("other")).not.toBe(collection);
  });

  it("retains singleton handles for no-argument resource accessors", () => {
    const accessors = [
      () => client.collections(),
      () => client.aliases(),
      () => client.presets(),
      () => client.stopwords(),
      () => client.conversations(),
      () => client.nlSearchModels(),
      () => client.synonymSets(),
      () => client.curationSets(),
      () => client.keys(),
      () => client.collections("parent").documents(),
      () => client.collections("parent").overrides(),
      () => client.collections("parent").synonyms(),
      () => client.analytics.rules(),
      () => client.analyticsV1.rules(),
      () => client.conversations().models(),
      () => client.stemming.dictionaries(),
      () => client.synonymSets("parent").items(),
      () => client.curationSets("parent").items(),
    ];
    for (const accessor of accessors) {
      const resource = accessor();
      expect(typeof resource).toBe("object");
      expect(accessor()).toBe(resource);
    }
  });

  it("retains numeric API key caching", () => {
    const key = client.keys(1);
    expect(key).toBeInstanceOf(Key);
    expect(client.keys(1)).toBe(key);
    expect(client.keys(2)).not.toBe(key);
  });

  it("keeps resource handles scoped to their client", () => {
    const otherClient = new Client(configuration());
    const otherSearchClient = new SearchClient(configuration());
    for (const [, factory] of clientFactories) {
      expect(factory(client, "ordinary")).not.toBe(
        factory(otherClient, "ordinary"),
      );
    }
    expect(searchClient.collections("ordinary")).not.toBe(
      otherSearchClient.collections("ordinary"),
    );
  });

  it("clears memoized SearchClient document and multi-search caches", () => {
    const documents = searchClient.collections("ordinary").documents();
    const clearDocuments = vi.spyOn(documents, "clearCache");
    const clearMultiSearch = vi.spyOn(searchClient.multiSearch, "clearCache");
    searchClient.clearCache();
    expect(clearDocuments).toHaveBeenCalledOnce();
    expect(clearMultiSearch).toHaveBeenCalledOnce();
  });
});
