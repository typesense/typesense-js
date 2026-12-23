# typesense-js [![NPM version][npm-image]][npm-url] ![downloads](https://img.shields.io/npm/dt/typesense?label=downloads)

Javascript client library for accessing the [Typesense HTTP API](https://github.com/typesense/typesense).

[Typesense](https://typesense.org) is an open source search engine for developers and AI agents. It combines typo-tolerant keyword search with vector, semantic, hybrid, and geo search through one REST API. The quickest way to get a server is [Typesense Cloud](https://cloud.typesense.org), which runs it as a managed cluster. The server is open source, so you can also self-host it.

This library can be used both on the server-side and on the client-side. The library's [source](/src) is in ES6 and during build time, we transpile it to ES5 and generate two artifacts - [one](/lib) that can be used on the server-side and [another](/dist) that uses [Browserify](http://browserify.org/) and can be used on the client side.

## Documentation

- [Typesense API reference](https://typesense.org/docs/latest/api/): every endpoint, with JavaScript examples.
- [JavaScript client reference](https://www.jsdocs.io/package/typesense): the client's classes and types, generated from the published package.
- [Build a search application](https://typesense.org/docs/guide/building-a-search-application.html): a walk-through from creating a collection to the first search.
- [llms.txt](https://typesense.org/docs/llms.txt): an index of the documentation for LLMs and coding agents. [llms-full.txt](https://typesense.org/docs/llms-full.txt) has the whole documentation in one file.
- Markdown with only JavaScript samples: on docs pages that have code samples, replace `.html` with `.javascript.md`, for example [search.javascript.md](https://typesense.org/docs/latest/api/search.javascript.md).

## Installation

#### Option 1: Install via npm

```sh
npm install --save typesense
```

Install peer dependencies:
```sh
npm install --save @babel/runtime
```

Note: `@babel/runtime` is very a common dependency among many JS libraries. So instead of each library adding it as a dependency independently (which will cause multiple instances of `@babel/runtime` to be installed increasing bundle size), Babel's recommendation is that the libraries ask users to install it once as a direct dependency, so there's only one copy of `@babel/runtime` for the entire project. In some cases, your JS framework might already include `@babel/runtime` as a dependency.

#### Option 2: Include the minified JS file for use in the browser directly

```html
<script src="dist/typesense.min.js"></script>
```

or via jsDelivr

```html
<script src="https://cdn.jsdelivr.net/npm/typesense@3/dist/typesense.min.js"></script>
```

## Get a Typesense server

To use this client you need a Typesense host and an API key.

- **Typesense Cloud:** a managed cluster, with no servers to run or upgrade. [Create a cluster](https://cloud.typesense.org), then generate API keys from the cluster's page. Your nodes look like `xxx.a1.typesense.net`, on port `443` over `https`. A new account can start with a free-tier cluster.
- **Self-hosted:** run the open source server on your own infrastructure. With Docker:

  ```shell
  docker run -p 127.0.0.1:8108:8108 -v "$(pwd)/typesense-data:/data" typesense/typesense:30.2 \
    --data-dir /data --api-key=xyz --enable-cors
  ```

  Your node is then `localhost`, on port `8108` over `http`. See the [installation guide](https://typesense.org/docs/guide/install-typesense.html) for packages and binaries.

Both run the same server and API, so this client works the same with either. Use the admin API key only on a server; in browser code, use a search-only key (see the note under [Usage](#usage)).

## Usage

Tests are also a good place to know how the library works internally: [test](test)

**Note: When using this library in a browser, please be sure to use an API Key that only allows search operations instead of the `master` API key.** See [doc/examples/server/keys.js](doc/examples/server/keys.js) for an example of how to generate a search only API key.

See [Configuration.ts](src/Typesense/Configuration.ts) for a list of all client configuration options.

### Request Timeouts and Abort Signals

The client supports both global timeout configuration and per-request abort signals:

#### Global Timeout Configuration

```javascript
const client = new Typesense.Client({
  // For a local server: { host: "localhost", port: 8108, protocol: "http" }
  nodes: [{ host: "xxx.a1.typesense.net", port: 443, protocol: "https" }],
  apiKey: "YOUR_API_KEY",
  connectionTimeoutSeconds: 30, // 30 second timeout for all requests
});
```

#### Per-Request Abort Signals

By default, canceling an in-flight request logs a warning. Set `logRequestAbortWarnings: false` in the client configuration to silence these warnings. Other request failures still log normally.

```javascript
// Search with 5-second timeout
const controller = new AbortController();
setTimeout(() => controller.abort(), 5000);

const results = await client.collections("books").documents().search(
  {
    q: "*",
    query_by: "title",
  },
  { abortSignal: controller.signal },
);

// Import with a 60-second limit
const documents = [{ id: "1", title: "Harry Potter and the Philosopher's Stone" }];
const importController = new AbortController();
setTimeout(() => importController.abort(), 60000);

const importResults = await client.collections("books").documents().import(
  documents,
  { action: "upsert" },
  { abortSignal: importController.signal },
);
```

Abort signals work with `documents().search()`, `multiSearch.perform()`, `documents().import()`, and `documents().importStream()`. Other methods, such as `collections().retrieve()`, don't take one.

**Note**: `import()` and `importStream()` ignore `connectionTimeoutSeconds`, so they run until the server finishes the import. An abort signal is the only way to stop one early.

### Examples

Here are some examples with inline comments that walk you through how to use the client: [doc/examples](doc/examples)

To run the examples, from the repo root:

```bash
pnpm typesenseServer
node doc/examples/server/bulkImport.js
```

## GatsbyJS Integration

If you use [GatsbyJS](https://www.gatsbyjs.com/) for a framework, we have a plugin (that uses typesense-js behind the scenes) to automatically push your site data to Typesense when you build your site. Learn more [here](https://github.com/typesense/gatsby-plugin-typesense).

## Firebase Integration

If you use [Firebase](https://firebase.google.com/), we have a Firebase extension (that uses typesense-js behind the scenes) to automatically push your Firestore data to Typesense. Learn more [here](https://github.com/typesense/firestore-typesense-search).

## Building UI components

Checkout the [Typesense-InstantSearch.js](https://github.com/typesense/typesense-instantsearch-adapter) (which uses typesense-js) for UI components you can use to quickly build powerful instant search experiences.

## Compatibility

This table refers to server=>client compatibility. Newer versions of the client library maintain backwards compatibility with older versions of the server library.

| Typesense Server | typesense-js |
|------------------|--------------|
| \>= v30.0        | \>= v3.0.0   |
| \>= v27.0.rc20   | \>= v2.0.0   |
| \>= v0.26.0.rc38 | \>= v1.8.0   |
| \>= v0.25.0      | \>= v1.7.0   |
| \>= v0.24.0      | \>= v1.5.0   |
| \>= v0.23.0      | \>= v1.3.0   |
| \>= v0.21.0      | \>= v0.14.0  |
| \>= v0.20.0      | \>= v0.12.0  |
| \>= v0.19.0      | \>= v0.11.0  |
| \>= v0.18.0      | \>= v0.10.0  |
| \>= v0.17.0      | \>= v0.9.0   |
| \>= v0.16.0      | \>= v0.8.0   |
| \>= v0.15.0      | \>= v0.7.0   |
| \>= v0.12.1      | \>= v0.5.0   |
| \>= v0.12.0      | \>= v0.4.7   |
| <= v0.11         | <= v0.3.0    |

## Using Typesense with AI coding agents

Coding agents write better Typesense code when they read the current docs instead of relying on training data.

- Add this to your project's `AGENTS.md` (or `CLAUDE.md`, `.cursor/rules`, or your agent's equivalent):

  ```markdown
  This project uses Typesense through the typesense JavaScript client (https://github.com/typesense/typesense-js).
  - Docs index for agents: https://typesense.org/docs/llms.txt
  - JavaScript examples: on Typesense docs pages that have code samples, replace .html with .javascript.md, e.g. https://typesense.org/docs/latest/api/search.javascript.md
  - Use a search-only API key in any client-side code; keep the admin key on the server.
  ```

- If you use Typesense Cloud, connect your agent to the [Typesense Cloud MCP server](https://typesense.org/docs/guide/typesense-cloud/mcp-server.html) so it can create clusters and collections, import and search data, and manage API keys, within the permissions you grant when you connect it. In Claude Code, add the server:

  ```shell
  claude mcp add --transport http typesense-cloud https://cloud.typesense.org/mcp/v1
  ```

  Then open a new Claude Code session, run `/mcp`, select `typesense-cloud`, and choose Authenticate. The guide covers Codex, Cursor, VS Code, ChatGPT, and other MCP clients.

## Development

After checking out the repo, run `pnpm install` to install dependencies. Then run `pnpm test:local` to run the linter and tests.

To release a new version, we use the [np](https://github.com/sindresorhus/np) package:

```shell
$ npm install --global np
$ np

# Follow instructions that np shows you

```

## Contributing

Bug reports and pull requests are welcome on GitHub at [https://github.com/typesense/typesense-js](https://github.com/typesense/typesense-js).

[npm-image]: https://badge.fury.io/js/typesense.svg
[npm-url]: https://npmjs.org/package/typesense
