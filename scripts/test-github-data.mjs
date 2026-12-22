import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { collect } from "./fetch-github-data.mjs";

const { groupContributions } = createRequire(import.meta.url)("../home/prs.cjs");
const repo = (name, stars, extra = {}) => ({ name, stargazers_count: stars, forks_count: 1, html_url: `https://github.com/me/${name}`, description: `${name} text`, ...extra });
const pull = (project, number) => ({ repository_url: `https://api.github.com/repos/${project}`, number, title: `Fix <b> & ${number}`, html_url: `https://github.com/${project}/pull/${number}`, pull_request: { merged_at: `2026-01-0${number}T00:00:00Z` } });
const current = { owner: "me", repositories: { tool: { stars: 1 }, retired: { stars: 40, discovered: true } }, contributions: { stars: {}, items: [{}] } };
const api = ({ found = [], pulls = [pull("new/project", 2), pull("new/project", 1)], fail } = {}) => async (url) => {
  const { pathname } = new URL(url);
  if (fail?.(pathname)) return { ok: false, status: fail(pathname) };
  const body = pathname === "/search/repositories" ? { items: found, total_count: found.length }
    : pathname === "/search/issues" ? { items: pulls, total_count: pulls.length }
    : repo(pathname.split("/").at(-1), 7);
  return { ok: true, status: 200, json: async () => body };
};

test("a refresh updates stars, finds merged pull requests, and lists only new public projects", async () => {
  const data = await collect(current, { fetchImpl: api({ found: [repo("tool", 90), repo("fresh", 50), repo("blank", 50, { description: null }), repo("old", 50, { archived: true }), repo("me.github.io", 99)] }) });
  assert.deepEqual(Object.keys(data.repositories), ["tool", "fresh"]);
  assert.equal(data.repositories.tool.stars, 7);
  assert.deepEqual(data.repositories.fresh, { stars: 50, forks: 1, url: "https://github.com/me/fresh", discovered: true, description: "fresh text" });
  assert.deepEqual(data.contributions.items.map((item) => item.num), [1, 2]);
  assert.deepEqual(data.contributions.stars, { "new/project": 7 });
});

test("a failed, empty or incomplete answer never becomes a snapshot", async () => {
  await assert.rejects(collect(current, { fetchImpl: api({ fail: (path) => path === "/repos/new/project" && 404 }) }), /404/);
  await assert.rejects(collect(current, { fetchImpl: api({ pulls: [] }) }), /no merged pull requests/);
  await assert.rejects(collect(current, { fetchImpl: async () => ({ ok: true, json: async () => ({ incomplete_results: true, items: [], ...repo("tool", 1) }) }) }), /incomplete/);
});

test("a temporary API error is retried", async () => {
  let left = 2;
  const data = await collect(current, { wait: 0, fetchImpl: api({ fail: (path) => path === "/repos/me/tool" && left-- > 0 && 502 }) });
  assert.equal(data.repositories.tool.stars, 7);
});

test("a merged pull request in a new project shows its own title instead of stopping the build", (t) => {
  t.mock.method(console, "warn", () => {});
  const [group] = groupContributions({ stars: { "new/project": 0 }, items: [{ repo: "new/project", num: 1, title: "Fix <b> & more", merged: "2026-01-01T00:00:00Z", url: "https://github.com/new/project/pull/1" }] });
  assert.equal(group.didEn, "Fix &lt;b&gt; &amp; more");
  assert.equal(group.didZh, group.didEn);
  assert.equal(group.starsK, "0");
});
