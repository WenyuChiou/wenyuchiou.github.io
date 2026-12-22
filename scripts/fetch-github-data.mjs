#!/usr/bin/env node
/* Refresh data/github.json, the one file behind every GitHub number on the site:
   - repositories: stars and forks of my projects. A public project of mine that reaches DISCOVER_STARS and has a
     description joins the list by itself (marked `discovered`) until it gets its own copy in content.*.js.
   - contributions: my pull requests merged into other people's public projects, and those projects' stars.
   Everything is fetched before anything is written, so a failed request leaves the file as it was.
   `--check` compares without writing. */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

const path = "data/github.json";
const API = "https://api.github.com";
export const DISCOVER_STARS = 30;
const SAFE_NAME = /^[A-Za-z0-9._-]+$/;

export async function collect(current, { fetchImpl = fetch, token, wait = 2000 } = {}) {
  const { owner } = current;
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "wenyuchiou-portfolio-data-refresh",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const get = async (url) => {
    for (let attempt = 1; ; attempt += 1) {
      const response = await fetchImpl(API + url, { headers });
      if (response.ok) return response.json();
      const retry = response.status >= 500 || response.status === 403 || response.status === 429;
      if (!retry || attempt === 3) throw new Error(`GitHub API ${response.status} for ${url}`);
      await new Promise((resolve) => setTimeout(resolve, wait * attempt));
    }
  };
  const searchAll = async (kind, query) => {
    const items = [];
    for (let page = 1; page <= 10; page += 1) {
      const result = await get(`/search/${kind}?q=${encodeURIComponent(query)}&per_page=100&page=${page}`);
      if (result.incomplete_results || !Array.isArray(result.items)) throw new Error(`GitHub search returned incomplete ${kind}`);
      items.push(...result.items);
      if (items.length >= result.total_count || !result.items.length) break;
    }
    return items;
  };
  const counts = (repo, name) => {
    if (!Number.isInteger(repo.stargazers_count) || !Number.isInteger(repo.forks_count)) throw new Error(`GitHub API returned no counts for ${name}`);
    return { stars: repo.stargazers_count, forks: repo.forks_count, url: repo.html_url };
  };

  const names = Object.keys(current.repositories).filter((name) => !current.repositories[name].discovered);
  if (!names.length) throw new Error("GitHub snapshot lists no repositories");
  if (names.some((name) => !SAFE_NAME.test(name))) throw new Error("GitHub snapshot contains an unsafe repository name");
  const repositories = {};
  for (const name of names) repositories[name] = counts(await get(`/repos/${owner}/${name}`), name);
  const skip = new Set([...names, owner, `${owner}.github.io`].map((name) => name.toLowerCase()));
  for (const repo of await searchAll("repositories", `user:${owner} is:public fork:false archived:false stars:>=${DISCOVER_STARS}`)) {
    if (repo.private || repo.fork || repo.archived || !repo.description || skip.has(repo.name.toLowerCase()) || !SAFE_NAME.test(repo.name)) continue;
    repositories[repo.name] = { ...counts(repo, repo.name), discovered: true, description: repo.description.trim() };
  }

  const items = (await searchAll("issues", `is:pr is:merged is:public author:${owner} -user:${owner}`)).map((item) => ({
    repo: item.repository_url.split("/").slice(-2).join("/"), num: item.number, title: item.title, merged: item.pull_request.merged_at, url: item.html_url,
  })).sort((a, b) => a.repo.localeCompare(b.repo) || a.num - b.num);
  if (!items.length && current.contributions?.items.length) throw new Error("GitHub search returned no merged pull requests");
  const stars = {};
  for (const repo of new Set(items.map((item) => item.repo))) stars[repo] = counts(await get(`/repos/${repo}`), repo).stars;
  return { owner, repositories, contributions: { stars, items } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const current = JSON.parse(readFileSync(path, "utf8"));
  const next = await collect(current, { token: process.env.GITHUB_TOKEN || process.env.GH_TOKEN });
  if (process.argv.includes("--check")) {
    const { checkedAt, ...saved } = current;
    if (!isDeepStrictEqual(saved, next)) {
      console.error(`GitHub snapshot from ${checkedAt} is stale. Run npm run refresh:github.`);
      process.exit(1);
    }
    console.log("GitHub snapshot matches the API.");
  } else {
    writeFileSync(path, `${JSON.stringify({ checkedAt: new Date().toISOString(), ...next }, null, 2)}\n`);
    console.log(`Updated ${path}: ${Object.keys(next.repositories).length} repositories, ${next.contributions.items.length} merged pull requests.`);
  }
}
