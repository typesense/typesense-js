import { beforeEach, describe, expect, it } from "vitest";
import { Client, SearchClient } from "../../src/Typesense";
import Collection from "../../src/Typesense/Collection";
import { SearchOnlyCollection } from "../../src/Typesense/SearchOnlyCollection";
import Alias from "../../src/Typesense/Alias";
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
    client = new Client(configuration());
    searchClient = new SearchClient(configuration());
  });

  for (const [name, factory, resourceType] of clientFactories) {
    it(`returns cached ${name} handles for prototype-named identifiers`, () => {
      for (const id of prototypeNames) {
        const resource = factory(client, id);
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
  });
});
