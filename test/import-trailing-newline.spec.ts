import { Readable } from "stream";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import axios from "axios";
import MockAxiosAdapter from "axios-mock-adapter";
import { Client as TypesenseClient } from "../src/Typesense";

describe("JSONL import responses with a trailing newline", function () {
  let typesense: TypesenseClient;
  let mockAxios: MockAxiosAdapter;

  const docs = [{ id: "1" }, { id: "2" }];
  const okLines = '{"success":true}\n{"success":true}';

  beforeEach(function () {
    typesense = new TypesenseClient({
      nodes: [{ host: "node0", port: 8108, protocol: "http" }],
      apiKey: "abcd",
      randomizeNodes: false,
    });
    mockAxios = new MockAxiosAdapter(axios);
  });

  afterEach(function () {
    mockAxios.restore();
  });

  for (const [label, eol] of [
    ["LF", "\n"],
    ["CRLF", "\r\n"],
  ]) {
    describe(`terminated by ${label}`, function () {
      it("Documents.import parses the results", async function () {
        mockAxios
          .onPost(/\/collections\/c\/documents\/import/)
          .reply(200, okLines.replace("\n", eol) + eol);

        const result = await typesense
          .collections("c")
          .documents()
          .import(docs);

        expect(result).toEqual([{ success: true }, { success: true }]);
      });

      it("Documents.importStream parses the results", async function () {
        mockAxios
          .onPost(/\/collections\/c\/documents\/import/)
          .reply(200, okLines.replace("\n", eol) + eol);

        const result = await typesense
          .collections("c")
          .documents()
          .importStream(Readable.from(['{"id":"1"}\n']) as any);

        expect(result).toEqual([{ success: true }, { success: true }]);
      });

      it("StemmingDictionaries.upsert parses the results", async function () {
        mockAxios
          .onPost(/\/stemming\/dictionaries\/import/)
          .reply(
            200,
            '{"word":"a","root":"b"}' + eol + '{"word":"c","root":"d"}' + eol,
          );

        const result = await typesense.stemming.dictionaries().upsert("set1", [
          { word: "a", root: "b" },
          { word: "c", root: "d" },
        ]);

        expect(result).toEqual([
          { word: "a", root: "b" },
          { word: "c", root: "d" },
        ]);
      });
    });
  }

  it("still rejects a blank line between results", async function () {
    mockAxios
      .onPost(/\/collections\/c\/documents\/import/)
      .reply(200, '{"success":true}\n\n{"success":true}\n');

    await expect(
      typesense.collections("c").documents().import(docs),
    ).rejects.toThrow(SyntaxError);
  });

  it("still parses results without a trailing newline", async function () {
    mockAxios.onPost(/\/collections\/c\/documents\/import/).reply(200, okLines);

    const result = await typesense.collections("c").documents().import(docs);
    expect(result).toEqual([{ success: true }, { success: true }]);
  });
});
