#!/usr/bin/env node
import assert from "node:assert/strict";
import { createPortfolioWebMcpTools, initWebMcpSiteTools } from "../webmcp.js";

const pageDocument = {
  documentElement: { lang: "en" },
  querySelector: () => null,
};
const pageWindow = {
  location: {
    origin: "https://wenyuchiou.github.io",
    pathname: "/",
    search: "",
    hash: "",
  },
};

const tools = createPortfolioWebMcpTools({ documentRef: pageDocument, windowRef: pageWindow });
const byName = new Map(tools.map((tool) => [tool.name, tool]));
assert.deepEqual([...byName.keys()], ["search_portfolio", "read_portfolio_evidence"]);

const search = byName.get("search_portfolio");
assert.equal(search.annotations.readOnlyHint, true);
assert.equal(search.annotations.untrustedContentHint, false);
assert.equal(search.inputSchema.additionalProperties, false);
assert.equal(search.inputSchema.properties.query.minLength, 2);
assert.equal(search.inputSchema.properties.query.maxLength, 300);
assert.equal(search.inputSchema.properties.limit.maximum, 5);

const governance = await search.execute({ query: "agent governance constraints", locale: "en", limit: 3 });
assert.equal(governance.matches[0].id, "wagf");
assert.equal(governance.matches[0].url, "https://wenyuchiou.github.io/research/#observatory-stage-governance-repair");
assert.equal("query" in governance, false, "search output must not echo the query");
const chineseSearch = await search.execute({ query: "洪災家戶調適與保險", locale: "zh-TW", limit: 2 });
assert.equal(chineseSearch.matches[0].id, "floodabm");
assert.match(chineseSearch.matches[0].url, /^https:\/\/wenyuchiou\.github\.io\/zh\//);
const unsupportedSearch = await search.execute({ query: "Terraform Kubernetes Helm SRE", locale: "en" });
assert.deepEqual(unsupportedSearch.matches, []);
await assert.rejects(search.execute({ query: "x" }), /invalid_query/);
await assert.rejects(search.execute({ query: "x".repeat(301) }), /invalid_query/);
await assert.rejects(search.execute({ query: "agent systems", surprise: true }), /unexpected_input/);
await assert.rejects(search.execute({ query: "agent systems", limit: 6 }), /invalid_limit/);

const read = byName.get("read_portfolio_evidence");
assert.equal(read.annotations.readOnlyHint, true);
assert.equal(read.annotations.untrustedContentHint, false);
assert.equal(read.inputSchema.properties.ids.maxItems, 5);
assert.equal(read.inputSchema.properties.ids.uniqueItems, true);
const evidence = await read.execute({ ids: ["wagf", "floodabm"], locale: "zh-TW" });
assert.deepEqual(evidence.records.map((record) => record.id), ["wagf", "floodabm"]);
assert.ok(evidence.records[0].verifiedTerms.includes("validators"));
assert.match(evidence.records[0].url, /\/zh\/research\/#observatory-stage-governance-repair$/);
await assert.rejects(read.execute({ ids: ["wagf", "invented"] }), /unknown_evidence_id/);
await assert.rejects(read.execute({ ids: ["wagf", "wagf"] }), /duplicate_evidence_id/);
await assert.rejects(read.execute({ ids: [] }), /invalid_ids/);

const registrations = [];
const pagehideHandlers = [];
const supportedDocument = {
  ...pageDocument,
  modelContext: {
    async registerTool(tool, options) {
      registrations.push({ tool, signal: options?.signal });
    },
  },
};
const supportedWindow = {
  ...pageWindow,
  addEventListener(type, handler) {
    if (type === "pagehide") pagehideHandlers.push(handler);
  },
};
const stop = await initWebMcpSiteTools({ documentRef: supportedDocument, windowRef: supportedWindow });
assert.equal(registrations.length, 2);
assert.equal(new Set(registrations.map(({ tool }) => tool.name)).size, 2);
assert.ok(registrations.every(({ signal }) => signal instanceof AbortSignal && !signal.aborted));
stop();
assert.ok(registrations.every(({ signal }) => signal.aborted));
assert.equal(pagehideHandlers.length, 1);

const unsupported = await initWebMcpSiteTools({ documentRef: pageDocument, windowRef: pageWindow });
assert.equal(unsupported, null);

console.log("webmcp-test: schemas, bilingual evidence, validation, lifecycle, and privacy boundaries passed");
