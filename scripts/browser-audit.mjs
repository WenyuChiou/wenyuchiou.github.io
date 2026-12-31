#!/usr/bin/env node
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import puppeteer from "puppeteer-core";
import axe from "axe-core";
import { DEPLOYMENT_CONFIG } from "../deployment-config.mjs";
import { SEO } from "../seo.js";
import { auditEditorialInteractions } from "./audit-editorial-interactions.mjs";
import { auditPortfolioGuide } from "./audit-portfolio-guide.mjs";
import conferenceRecords from "../data/conferences.json" with { type: "json" };

const root = process.cwd();
const browserCandidates = [process.env.CHROME_PATH, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Google", "Chrome", "Application", "chrome.exe") : null, "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium"].filter(Boolean);
const executablePath = browserCandidates.find((candidate) => fs.existsSync(candidate));
if (!executablePath) throw new Error("browser-audit: Chrome/Edge not found; set CHROME_PATH");

const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".wasm": "application/wasm", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".pdf": "application/pdf", ".woff2": "font/woff2" };
const server = http.createServer((request, response) => {
  const url = new URL(request.url, "http://127.0.0.1");
  let relative = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  if (!relative || relative.endsWith("/")) relative += "index.html";
  const file = path.resolve(root, relative);
  if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end("Not found"); return; }
  response.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
const browser = await puppeteer.launch({ executablePath, headless: true });
const failures = [];
const internalTargets = new Map();
const projectTargets = new Map();
const anchorTargets = new Map();
const origin = `http://127.0.0.1:${port}`;
const firstFoldSelectors = {
  home: ".hero .links",
  work: ".flagship",
  research: "main > .section",
  publications: ".publication-groups",
  articles: ".articles-index",
  "article:evaluating-llm-agents-against-measured-human-behavior": ".article-body",
  "article:why-governed-agents-need-validators-before-state-changes": ".article-body",
  "article:from-individual-decisions-to-system-consequences": ".article-body",
  hire: ".hire-profile",
  about: ".about-body img",
  "case:human-grounded-llm-evaluation": ".case-overview",
  "case:floodabm": ".case-overview",
};
const foldViewports = [
  ["narrow-mobile", { width: 360, height: 800, deviceScaleFactor: 1 }],
  ["mobile", { width: 390, height: 844, deviceScaleFactor: 1 }],
  ["mobile-boundary", { width: 620, height: 800, deviceScaleFactor: 1 }],
  ["tablet-lower-boundary", { width: 621, height: 800, deviceScaleFactor: 1 }],
  ["tablet", { width: 768, height: 800, deviceScaleFactor: 1 }],
  ["tablet-upper-boundary", { width: 980, height: 800, deviceScaleFactor: 1 }],
  ["desktop-lower-boundary", { width: 981, height: 800, deviceScaleFactor: 1 }],
  ["compact-desktop", { width: 1100, height: 800, deviceScaleFactor: 1 }],
  ["desktop", { width: 1440, height: 1000, deviceScaleFactor: 1 }],
];

const openPage = async (route, viewport = { width: 390, height: 844, deviceScaleFactor: 1 }) => {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  const response = await page.goto(`${origin}${route}`, { waitUntil: "networkidle0" });
  if (!response || response.status() !== 200) failures.push(`${route}: HTTP ${response?.status()}`);
  return page;
};

const auditCaseControl = async (route, selector, expectedClass, resultSelector) => {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => localStorage.setItem("wy-theme", "light"));
  await page.setBypassCSP(true);
  const response = await page.goto(`${origin}${route}`, { waitUntil: "networkidle0" });
  if (!response || response.status() !== 200) failures.push(`${route}: HTTP ${response?.status()}`);
  const activeTheme = await page.evaluate(() => document.documentElement.dataset.theme);
  if (activeTheme !== "light") failures.push(`${route}: expected light theme before axe, found ${activeTheme || "unset"}`);
  /* the app script loads after the load event, and opening the section fades its content in: wait for both,
     so axe reads final colours and the key press reaches a hydrated control (a page that never gets there still fails) */
  const settle = () => page.waitForFunction((control) => Object.keys(document.querySelector(control) || {}).some((key) => key.startsWith("__reactFiber"))
    && !document.getAnimations().some((animation) => animation.playState === "running" && animation.effect?.getComputedTiming().iterations !== Infinity), { timeout: 15000 }, selector)
    .catch(() => failures.push(`${route}: page did not hydrate and settle within 15 s`));
  /* the control lives inside the collapsed section, and sections slide up as they scroll into view: bring the target to the
     middle of the screen and let that movement finish first, or the pointer click lands on a neighbour and the section stays shut */
  const steady = async (target) => {
    await page.$eval(target, (element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 80)))));
    await settle();
  };
  await steady('.case-research-context > summary');
  await page.click('.case-research-context > summary');
  if (!await page.$eval('.case-research-context', (element) => element.open)) failures.push(`${route}: the research context section did not open on click`);
  await steady(selector);
  await page.addScriptTag({ content: axe.source });
  const axeResult = await page.evaluate(async () => window.axe.run(document, { resultTypes: ["violations"] }));
  for (const violation of axeResult.violations) failures.push(`${route}: light-theme axe ${violation.id} (${violation.impact}) on ${violation.nodes.length} node(s)`);
  const initial = await page.$eval(resultSelector, (element) => element.textContent.trim());
  await page.focus(selector);
  await page.keyboard.press("Space");
  await page.waitForFunction(({ selector, resultSelector, initial }) => document.querySelector(selector)?.getAttribute("aria-pressed") === "true"
    && document.querySelector(resultSelector)?.textContent.trim() !== initial, { timeout: 3000 }, { selector, resultSelector, initial }).catch(() => {});
  const state = await page.evaluate(({ selector, expectedClass, resultSelector }) => {
    const button = document.querySelector(selector);
    return {
      pressed: button?.getAttribute("aria-pressed"),
      classApplied: Boolean(document.querySelector(expectedClass)),
      result: document.querySelector(resultSelector)?.textContent.trim(),
    };
  }, { selector, expectedClass, resultSelector });
  if (state.pressed !== "true" || !state.classApplied || !state.result || state.result === initial) failures.push(`${route}: case control did not update its selected state, visual state, and explanation`);
  await page.close();
};

/* Each step pill must bring its own card into view below the header, by pointer and by keyboard. */
const auditStepLinks = async (route) => {
  const page = await openPage(route, { width: 1440, height: 1000, deviceScaleFactor: 1 });
  const hashes = await page.$$eval(".step-nav a", (links) => links.map((link) => link.getAttribute("href")));
  const steps = await page.$$eval(".step", (items) => items.map((item) => `#${item.id}`));
  if (steps.length < 5 || hashes.join() !== steps.join()) failures.push(`${route}: step links do not match the research steps (${hashes.join(", ")})`);
  for (const [index, hash] of hashes.entries()) {
    if (index % 2) {
      await page.focus(`.step-nav a[href="${hash}"]`);
      await page.keyboard.press("Enter");
    } else await page.click(`.step-nav a[href="${hash}"]`);
    await new Promise((resolve) => setTimeout(resolve, 700));
    const state = await page.evaluate((target) => {
      const card = document.querySelector(target);
      return { top: Math.round(card.getBoundingClientRect().top), header: Math.round(document.querySelector(".site-header").getBoundingClientRect().bottom), title: card.querySelector("h2").getBoundingClientRect().height > 0 };
    }, hash);
    if (!state.title || state.top < state.header - 24 || state.top > 240) failures.push(`${route}: a step link did not show ${hash} below the header (${JSON.stringify(state)})`);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  }
  await page.close();
};

/* Links saved from the earlier page, and links from other pages, must still land on the right step. */
const auditStageLinks = async (route) => {
  for (const id of ["human-evidence", "decision-pathways", "llm-evaluation", "governance-repair", "behavioral-simulation", "external-feedback"]) {
    const page = await openPage(`${route}#observatory-stage-${id}`, { width: 1440, height: 1000, deviceScaleFactor: 1 });
    await new Promise((resolve) => setTimeout(resolve, 700));
    const state = await page.evaluate((target) => {
      const card = document.getElementById(target)?.closest(".step");
      return card && { top: Math.round(card.getBoundingClientRect().top), height: Math.round(card.getBoundingClientRect().height) };
    }, `observatory-stage-${id}`);
    if (!state || !state.height || state.top < 40 || state.top > 240) failures.push(`${route}: a link to a research stage did not show it (${id}: ${JSON.stringify(state)})`);
    await page.close();
  }
};

/* Every research topic on the homepage must lead to its own visible record. */
const auditTopicLinks = async (route) => {
  const page = await openPage(route, { width: 1440, height: 1000, deviceScaleFactor: 1 });
  const links = await page.$$eval(".mq a", (items) => items.map((item) => item.getAttribute("href")));
  if (links.length !== 6 || new Set(links).size !== 6) failures.push(`${route}: expected six different research topic links (${links.join(", ")})`);
  for (const href of links) {
    if (!href.startsWith("#")) {
      const [pathname, id] = href.split("#");
      const file = `.${pathname}index.html`;
      if (!fs.existsSync(file) || (id && !fs.readFileSync(file, "utf8").includes(`id="${id}"`))) failures.push(`${route}: topic link has no target: ${href}`);
      continue;
    }
    await page.evaluate((hash) => document.querySelector(`.mq a[href="${hash}"]`).click(), href);
    await new Promise((resolve) => setTimeout(resolve, 500));
    const box = await page.evaluate((hash) => { const rect = document.querySelector(hash).getBoundingClientRect(); return { height: rect.height, top: rect.top }; }, href);
    if (!box.height || box.top < 0 || box.top > 500) failures.push(`${route}: topic link did not show ${href} (${JSON.stringify(box)})`);
  }
  await page.close();
};

const auditMobileMenu = async (route) => {
  const page = await openPage(route);
  await page.click(".menu-button");
  const opened = await page.evaluate(() => {
    const button = document.querySelector(".menu-button");
    return {
      expanded: button?.getAttribute("aria-expanded"),
      label: button?.getAttribute("aria-label"),
      expectedLabel: button?.dataset.closeLabel,
      closeVisible: getComputedStyle(document.querySelector(".menu-close-icon")).display !== "none",
      navOpen: document.querySelector("#primary-navigation")?.classList.contains("is-open"),
    };
  });
  if (opened.expanded !== "true" || opened.label !== opened.expectedLabel || !opened.closeVisible || !opened.navOpen) failures.push(`${route}: mobile menu open state is incomplete`);
  await page.keyboard.press("Escape");
  const closed = await page.evaluate(() => {
    const button = document.querySelector(".menu-button");
    return { expanded: button?.getAttribute("aria-expanded"), focused: document.activeElement === button, navOpen: document.querySelector("#primary-navigation")?.classList.contains("is-open") };
  });
  if (closed.expanded !== "false" || !closed.focused || closed.navOpen) failures.push(`${route}: Escape did not close the mobile menu and restore focus`);
  await page.close();
};

/* The header must be the same five plain links on every page, on desktop, in the phone menu, and by keyboard. */
const auditPrimaryNav = async (route) => {
  const home = await openPage(route.startsWith("/zh/") ? "/zh/" : "/", { width: 1440, height: 1000, deviceScaleFactor: 1 });
  const read = (page, selector = "#primary-navigation a") => page.$$eval(selector, (links) => links.map((link) => {
    const box = link.getBoundingClientRect();
    return { text: link.textContent.trim(), href: link.getAttribute("href"), visible: box.width > 0 && box.height > 0 && getComputedStyle(link).visibility !== "hidden" };
  }));
  const expected = await read(home, ".home-nav-links a");
  await home.close();
  const same = (links) => JSON.stringify(links.map(({ text, href }) => [text, href])) === JSON.stringify(expected.map(({ text, href }) => [text, href]));
  const desktop = await openPage(route, { width: 1440, height: 1000, deviceScaleFactor: 1 });
  const links = await read(desktop);
  if (links.length !== 5 || !same(links) || links.some((link) => !link.visible)) failures.push(`${route}: header links differ from the homepage (${JSON.stringify(links)})`);
  if (await desktop.$("#primary-navigation details, #primary-navigation button")) failures.push(`${route}: header has a nested menu`);
  await desktop.focus(".brand");
  await desktop.keyboard.press("Tab");
  if (!await desktop.evaluate(() => document.activeElement === document.querySelector("#primary-navigation a"))) failures.push(`${route}: first header link is not next in keyboard order`);
  await desktop.close();

  const mobile = await openPage(route);
  await mobile.focus(".menu-button");
  await mobile.keyboard.press("Enter");
  await new Promise((resolve) => setTimeout(resolve, 60));
  const menu = await read(mobile);
  if (!same(menu) || menu.some((link) => !link.visible)) failures.push(`${route}: phone menu links are incomplete (${JSON.stringify(menu)})`);
  await mobile.keyboard.press("Tab");
  if (!await mobile.evaluate(() => document.activeElement === document.querySelector("#primary-navigation a"))) failures.push(`${route}: phone menu is not keyboard-operable`);
  await mobile.close();
};

const auditLocaleBookmarks = async (width) => {
  const page = await openPage("/", { width, height: 844, deviceScaleFactor: 1 });
  try {
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    const followLink = async (selector) => {
      await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click(selector)]);
    };
    for (const [route, headingId] of [
      ["/work/#open-source", "oss-title"],
      ["/work/#documents-title", "documents-title"],
      ["/about/#documents-title", "documents-title"],
    ]) {
      if (headingId === "oss-title") await followLink('a[href="/work/#open-source"]');
      else await page.goto(new URL(route, page.url()).href, { waitUntil: "networkidle0" });
      for (const expected of [`/zh${route}`, route]) {
        await followLink(".locale-link");
        const state = await page.evaluate((id) => {
          const heading = document.getElementById(id)?.getBoundingClientRect();
          const header = document.querySelector(".site-header").getBoundingClientRect();
          const firstLink = id === "documents-title" ? document.querySelector(".document-link")?.getBoundingClientRect() : null;
          return {
            path: location.pathname + location.hash,
            headingInView: Boolean(heading && heading.top >= header.bottom && heading.bottom <= innerHeight &&
              (!firstLink || firstLink.top >= header.bottom)),
          };
        }, headingId);
        if (state.path !== expected || !state.headingInView) {
          failures.push(`Locale switch at ${width}px: expected ${expected} with heading in view, got ${state.path} (heading in view: ${state.headingInView})`);
        }
      }
    }
  } finally {
    await page.close();
  }
};

const auditPortfolioNavigator = async (route, query, expectedPath) => {
  const page = await openPage(route, { width: 390, height: 844, deviceScaleFactor: 1 });
  const launchVisible = await page.$eval(".navigator-launch", (button) => {
    const rect = button.getBoundingClientRect();
    const shortLabel = button.querySelector(".navigator-launch-short");
    return {
      visible: getComputedStyle(button).display !== "none" && rect.width >= 76 && rect.height >= 44,
      menuClosed: document.querySelector(".menu-button")?.getAttribute("aria-expanded") === "false",
      visibleLabel: shortLabel && getComputedStyle(shortLabel).display !== "none" ? shortLabel.textContent.trim() : "",
      accessibleScope: button.getAttribute("aria-label") || "",
    };
  });
  if (!launchVisible.visible || !launchVisible.menuClosed || !/AI/i.test(launchVisible.visibleLabel) || !/(research|研究)/i.test(launchVisible.accessibleScope) || !/(tools|工具)/i.test(launchVisible.accessibleScope)) failures.push(`${route}: portfolio guide launch is not independently visible or scoped to research and tools`);
  await page.click(".navigator-launch");
  await new Promise((resolve) => setTimeout(resolve, 300));
  const opened = await page.$eval(".navigator-dialog", (dialog) => {
    const rect = dialog.getBoundingClientRect();
    return { open: dialog.open, focused: document.activeElement === dialog.querySelector("input"), width: rect.width, height: rect.height, left: rect.left, right: rect.right, bottom: rect.bottom };
  });
  if (!opened.open || !opened.focused || opened.width <= 0 || opened.height <= 0 || opened.left < -1 || opened.right > 391 || opened.bottom > 845) failures.push(`${route}: portfolio navigator did not open and fit the mobile viewport`);
  await page.setOfflineMode(true);
  await page.type("#navigator-query", query);
  await page.click(".navigator-submit");
  await page.waitForSelector(".navigator-results li");
  const result = await page.evaluate(() => ({
    count: document.querySelectorAll(".navigator-results li").length,
    firstPath: new URL(document.querySelector(".navigator-results a").href).pathname,
    mode: document.querySelector("[data-navigator-mode]").textContent.trim(),
  }));
  if (result.count !== 3 || result.firstPath !== expectedPath || !result.mode) failures.push(`${route}: local navigator routing returned ${result.count} result(s), first ${result.firstPath}, mode ${result.mode || "unset"}`);
  await page.keyboard.press("Escape");
  const closed = await page.evaluate(() => ({ open: document.querySelector(".navigator-dialog").open, focused: document.activeElement === document.querySelector(".navigator-launch") }));
  if (closed.open || !closed.focused) failures.push(`${route}: Escape did not close the navigator and restore focus`);
  await page.keyboard.press("/");
  if (!(await page.$eval(".navigator-dialog", (dialog) => dialog.open))) failures.push(`${route}: slash shortcut did not open the navigator`);
  await page.keyboard.press("Escape");
  await page.setOfflineMode(false);
  await page.close();
};

const auditRecruiterBrief = async (route) => {
  const page = await openPage(route, { width: 390, height: 844, deviceScaleFactor: 1 });
  if (await page.$$eval('[data-portfolio-navigator]', elements => elements.length) !== 1 || !await page.$('.navigator-header-entry')) failures.push(`${route}: expected one shared header Guide`);
  const sections = await page.$$eval(".hire-page .section", (items) => items.map((item) => item.querySelector("h2")?.textContent.trim()));
  if (sections.length !== 4 || sections.some((title) => !title)) failures.push(`${route}: recruiter brief does not expose four ordered sections`);
  if (await page.$(".hire-page textarea, .hire-page form")) failures.push(`${route}: the recruiter brief should have no form`);
  const proofs = await page.$$eval(".hire-ownership li", (items) => items.map((item) => { const link = item.querySelector("a"); return { href: link?.getAttribute("href"), text: link?.textContent.trim(), height: link?.getBoundingClientRect().height }; }));
  if (proofs.length !== 3 || proofs.some(({ href, text, height }) => !href || !text || height < 44)) failures.push(`${route}: every claim needs a reachable evidence link (${JSON.stringify(proofs)})`);
  await page.close();
};

/* The internship line on the homepage opens the recruiter page. */
const auditInternshipLink = async (route) => {
  const page = await openPage(route, { width: 390, height: 844, deviceScaleFactor: 1 });
  const link = await page.$eval(".hero a.chip.live", (a) => ({ href: a.getAttribute("href"), height: a.getBoundingClientRect().height, bottom: a.getBoundingClientRect().bottom })).catch(() => null);
  if (link?.href !== `${route}hire/` || link.height < 44 || link.bottom > 844) failures.push(`${route}: the internship line must open the recruiter page from the first screen (${JSON.stringify(link)})`);
  // A link straight to one research tab shows the tab names and the menu, and neither covers the other.
  await page.goto(`${origin}${route}#research-conferences`, { waitUntil: "load" });
  await delay(600);
  const landing = await page.evaluate(() => ({ menu: document.querySelector("header.nav").getBoundingClientRect().bottom, opacity: getComputedStyle(document.querySelector("header.nav")).opacity, tabs: document.querySelector('.tabs[data-tabs="rs"]').getBoundingClientRect().top }));
  if (landing.opacity !== "1" || landing.menu < 0 || landing.tabs < landing.menu) failures.push(`${route}#research-conferences: the menu covers the tab names (${JSON.stringify(landing)})`);
  await page.close();
};

/* The menu's CV link reaches both files from every page, and never leaves the open menu on top of them. */
const auditCvLink = async (route, prefix) => {
  const page = await openPage(route, { width: 390, height: 844, deviceScaleFactor: 1 });
  try {
    await page.click(".menu-button");
    await page.waitForSelector(".primary-nav.is-open", { timeout: 4000 });
    await page.click('#primary-navigation a[href$="#documents-title"]');
    await page.waitForFunction((path) => location.pathname === path && location.hash === "#documents-title", { timeout: 8000 }, `${prefix}/about/`);
    await delay(1500);
    const state = await page.evaluate(() => ({ open: Boolean(document.querySelector(".primary-nav.is-open")), files: [...document.querySelectorAll(".document-link")].map((link) => { const box = link.getBoundingClientRect(); return box.top > 0 && box.bottom < innerHeight; }) }));
    if (state.open || state.files.length !== 2 || state.files.includes(false)) failures.push(`${route}: the CV link must show both files with the menu closed (${JSON.stringify(state)})`);
  } catch (error) {
    failures.push(`${route}: the CV link failed: ${error.message}`);
  } finally {
    await page.close();
  }
};

/* Moving down hides the menu and the guide button, moving up brings them back, and the guide never sits on the contact links. */
const auditStepAside = async (route, width) => {
  const page = await openPage(route, { width, height: 844, deviceScaleFactor: 1 });
  const label = `${route} at ${width}px`;
  const state = () => page.evaluate(() => {
    const shown = (selector) => { const element = document.querySelector(selector); return element ? getComputedStyle(element).opacity === "1" && element.getBoundingClientRect().bottom > 0 && element.getBoundingClientRect().top < innerHeight : null; };
    return { menu: shown(".nav-pill, header.nav"), guide: shown(".navigator-launch") };
  });
  const move = async (y) => { await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y); await delay(500); return state(); };
  try {
    const hasGuide = (await state()).guide !== null;
    const expect = (name, got, menu, guide) => { if (got.menu !== menu || (hasGuide && got.guide !== guide)) failures.push(`${label}: ${name}: menu ${got.menu}, guide ${got.guide}`); };
    expect("before scrolling", await state(), true, true);
    expect("moving down", await move(700), false, false);
    expect("moving up", await move(500), true, true);
    await move(700);
    await page.focus(".brand");
    await delay(500);
    if (!(await state()).menu) failures.push(`${label}: keyboard focus must bring the menu back`);
    if (hasGuide && await page.$("#contact")) {
      // Late content changes the page height, so go to the end first, then read the contact block's place.
      await move(1e6);
      for (const gap of [40, 160, 320]) {
        const top = await page.evaluate((space) => { const box = document.getElementById("contact").getBoundingClientRect(); return scrollY + box.bottom - innerHeight + space; }, gap);
        await move(top + 60);
        await move(top);
        const covered = await page.evaluate(() => {
          const guide = document.querySelector(".navigator-launch");
          if (getComputedStyle(guide).opacity === "0") return "";
          const a = guide.getBoundingClientRect();
          const box = document.getElementById("contact").getBoundingClientRect();
          return a.top < box.bottom && a.bottom > box.top ? `guide ${Math.round(a.top)}-${Math.round(a.bottom)}, contact ${Math.round(box.top)}-${Math.round(box.bottom)}` : "";
        });
        if (covered) failures.push(`${label}: the guide button covers the contact block (${covered})`);
      }
    }
  } finally {
    await page.close();
  }
};

const auditPublicationIcons = async (route, width) => {
  const downloadPath = fs.mkdtempSync(path.join(os.tmpdir(), "publication-audit-"));
  const context = await browser.createBrowserContext({ downloadBehavior: { policy: "allow", downloadPath } });
  const label = `${route} at ${width}px`;
  try {
    const page = await context.newPage();
    await page.setViewport({ width, height: 844, deviceScaleFactor: 1 });
    await page.goto(origin + route, { waitUntil: "load" });
    const pdf = 'li[data-work="household-spending"] a.resource-icon[href="/assets/household-spending-v116.pdf"]';
    const resources = await page.evaluate(() => {
      const icons = Array.from(document.querySelectorAll(".record-links .resource-icon"), (link) => {
        const { width, height } = link.getBoundingClientRect();
        return { width, height, name: link.querySelector(".sr-only")?.textContent, word: /^([A-Za-z\u4e00-\u9fff]+ )?(PDF|GitHub)/.test(link.textContent.trim()), hasIcon: !!link.querySelector('svg[aria-hidden="true"]') };
      });
      const study = document.querySelector('li[data-work="household-spending"]');
      const slides = study?.querySelector('a[href="https://wenyuchiou.github.io/AutoResearchAgent/?v=1d0c0a5fa98a"]');
      return {
        icons,
        hasStudyCode: !!study?.querySelector('a.resource-icon[href="https://github.com/WenyuChiou/household-spending-aging"]'),
        hasPoster: !!document.querySelector('li[data-work="agu25"] a.resource-icon[href="/assets/AGU2025_poster_Wenyu_Chiou.pdf"]'),
        hasLabeledSlides: !!slides?.textContent.trim(),
        fits: document.documentElement.scrollWidth <= window.innerWidth,
      };
    });
    if (!resources.hasStudyCode || !resources.hasPoster || !resources.hasLabeledSlides || !resources.fits ||
        resources.icons.some(({ width, height, name, word, hasIcon }) => width < 44 || height < 44 || !name || !word || !hasIcon)) {
      failures.push(`${label}: research resources need reachable links with an icon, a visible word and a full name, a labeled presentation, and no overflow`);
    }
    if (!await page.$(pdf)) {
      failures.push(`${label}: missing the study PDF icon`);
    } else {
      await page.focus(pdf);
      const active = await page.$eval(pdf, (link) => link === document.activeElement && getComputedStyle(link).outlineStyle !== "none");
      if (!active) failures.push(`${label}: the PDF icon needs a visible keyboard focus state`);
      if (route === "/publications/" && width === 1440) {
        const name = "household-spending-v116.pdf";
        const target = path.join(downloadPath, name);
        const expected = fs.readFileSync(path.join(root, "assets", name));
        await page.keyboard.press("Enter");
        for (let i = 0; i < 80 && fs.statSync(target, { throwIfNoEntry: false })?.size !== expected.length; i++) {
          await delay(100);
        }
        if (!fs.existsSync(target) || !fs.readFileSync(target).equals(expected)) {
          failures.push(`${label}: pressing Enter on the paper must download the exact study PDF`);
        }
      }
    }
    await page.goto(origin + route.replace("publications/", "work/floodabm/"), { waitUntil: "load" });
    const caseIcons = await page.$$eval(".case-resources a.resource-icon", (links) => links.map((link) => link.getAttribute("href")));
    if (!caseIcons.includes("https://github.com/WenyuChiou/FLOODABM") || !caseIcons.includes("/assets/AGU2025_poster_Wenyu_Chiou.pdf")) {
      failures.push(`${label}: the FLOODABM case needs GitHub and poster PDF icons`);
    }
  } finally {
    await context.close();
    fs.rmSync(downloadPath, { recursive: true, force: true });
  }
};

const auditWebMcp = async (route, expectedToolCount) => {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    const tools = new Map();
    Object.defineProperty(window, "__webMcpTools", { value: tools, configurable: true });
    Object.defineProperty(document, "modelContext", {
      configurable: true,
      value: {
        async registerTool(tool, options = {}) {
          tools.set(tool.name, tool);
          options.signal?.addEventListener("abort", () => {
            if (tools.get(tool.name) === tool) tools.delete(tool.name);
          }, { once: true });
        },
      },
    });
  });
  const response = await page.goto(`${origin}${route}`, { waitUntil: "networkidle0" });
  if (!response || response.status() !== 200) failures.push(`${route}: WebMCP HTTP ${response?.status()}`);
  try {
    await page.waitForFunction((count) => window.__webMcpTools?.size === count, { timeout: 15000 }, expectedToolCount);
  } catch {
    const names = await page.evaluate(() => [...(window.__webMcpTools?.keys() || [])]);
    failures.push(`${route}: WebMCP registered ${names.length} tool(s), expected ${expectedToolCount}: ${names.join(", ") || "none"}`);
    await page.close();
    return;
  }
  const state = await page.evaluate(async (hasProvenance) => {
    const tools = window.__webMcpTools;
    const isZh = document.documentElement.lang.toLowerCase().startsWith("zh");
    const locale = isZh ? "zh-TW" : "en";
    const query = isZh ? "代理治理驗證器" : "agent governance validators";
    const search = await tools.get("search_portfolio").execute({ query, locale, limit: 2 });
    const evidence = await tools.get("read_portfolio_evidence").execute({ ids: ["wagf"], locale });
    let provenance = null;
    if (hasProvenance) provenance = await tools.get("inspect_decision_provenance").execute({ lens: "governance", stage: 4 });
    const definitions = [...tools.values()].map((tool) => ({ name: tool.name, readOnly: tool.annotations?.readOnlyHint, untrusted: tool.annotations?.untrustedContentHint, additionalProperties: tool.inputSchema?.additionalProperties }));
    return {
      definitions,
      searchFirst: search.matches[0]?.id,
      searchEchoedQuery: Object.prototype.hasOwnProperty.call(search, "query"),
      evidenceId: evidence.records[0]?.id,
      evidenceUrl: evidence.records[0]?.url,
      provenance,
      selectedLens: document.querySelector('[data-provenance-lens="governance"]')?.getAttribute("aria-selected"),
      selectedStage: document.querySelector('[data-provenance-stage="4"]')?.getAttribute("aria-current"),
      hash: window.location.hash,
    };
  }, expectedToolCount === 3);
  const expectedNames = expectedToolCount === 3
    ? ["search_portfolio", "read_portfolio_evidence", "inspect_decision_provenance"]
    : ["search_portfolio", "read_portfolio_evidence"];
  if (state.definitions.map(({ name }) => name).join(",") !== expectedNames.join(",")) failures.push(`${route}: WebMCP tool set or order is incorrect: ${state.definitions.map(({ name }) => name).join(",")}`);
  if (state.searchFirst !== "wagf" || state.searchEchoedQuery || state.evidenceId !== "wagf" || !state.evidenceUrl.includes(route.startsWith("/zh/") ? "/zh/research/#observatory-stage-governance-repair" : "/research/#observatory-stage-governance-repair")) failures.push(`${route}: WebMCP search/read result is incomplete or not localized`);
  if (state.definitions.some((tool) => tool.additionalProperties !== false)) failures.push(`${route}: WebMCP schema accepts unspecified properties`);
  const searchDefinition = state.definitions.find(({ name }) => name === "search_portfolio");
  if (!searchDefinition?.readOnly || searchDefinition.untrusted) failures.push(`${route}: WebMCP annotations do not reflect read-only boundaries`);
  const expectedCaseUrl = route.startsWith("/zh/") ? "/zh/research/" : "/research/";
  if (expectedToolCount === 3 && (state.provenance?.lens !== "governance" || state.provenance?.stage !== 4 || !state.provenance?.title || new URL(state.provenance.caseUrl).pathname !== expectedCaseUrl || state.selectedLens !== "true" || state.selectedStage !== "step" || !state.hash.includes("trace=governance") || !state.hash.includes("stage=validation"))) failures.push(`${route}: WebMCP provenance tool did not synchronize the visible lens, stage, hash, case URL, and structured result`);
  await page.close();
};

const auditSemanticNavigator = async () => {
  const route = "/work/";
  const query = "Which work demonstrates governed LLM agents? private-query-marker";
  const eventsEndpoint = new URL("/v1/events", DEPLOYMENT_CONFIG.aiEndpoint).href;
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
  const requests = [];
  const failedResponses = [];
  const consoleErrors = [];
  // This suite checks local semantic fallback, not genuine CAPTCHA acceptance.
  await page.evaluateOnNewDocument(() => {
    window.turnstile = { render(_container, options) { queueMicrotask(() => options['error-callback']?.()); return 'semantic-test-failure'; }, remove() {} };
  });
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    requests.push({ url: request.url(), type: request.resourceType() });
    if (request.url() === eventsEndpoint) {
      request.respond({
        status: 204,
        headers: {
          "access-control-allow-origin": origin,
          "access-control-allow-methods": "POST, OPTIONS",
          "access-control-allow-headers": "Content-Type",
        },
      }).catch((error) => consoleErrors.push(`event mock failed: ${error.message}`));
      return;
    }
    request.continue().catch((error) => consoleErrors.push(`request continuation failed: ${error.message}`));
  });
  page.on("response", (response) => { if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.url()}`); });
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const location = message.location();
    let source = "unknown source";
    try { const url = new URL(location.url); source = `${url.origin}${url.pathname}:${location.lineNumber}`; } catch {}
    consoleErrors.push(`${message.text()} [${source}]`);
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));
  const response = await page.goto(`${origin}${route}`, { waitUntil: "networkidle0" });
  if (!response || response.status() !== 200) failures.push(`${route}: semantic navigator HTTP ${response?.status()}`);
  const renderedConfig = await page.evaluate(() => ({
    aiEndpoint: document.querySelector('meta[name="portfolio-ai-endpoint"]')?.content,
    turnstileSiteKey: document.querySelector('meta[name="turnstile-site-key"]')?.content,
  }));
  if (renderedConfig.aiEndpoint !== DEPLOYMENT_CONFIG.aiEndpoint || renderedConfig.turnstileSiteKey !== DEPLOYMENT_CONFIG.turnstileSiteKey) {
    failures.push(`${route}: rendered navigator deployment config is stale`);
  }
  const csp = await page.$eval('meta[http-equiv="Content-Security-Policy"]', (meta) => meta.content);
  const scriptPolicy = csp.split(";").find((directive) => directive.trim().startsWith("script-src")) || "";
  const externalScriptSources = scriptPolicy.trim().split(/\s+/).filter((source) => /^https?:/.test(source));
  const unexpectedScriptSources = externalScriptSources.filter((source) => source !== "https://challenges.cloudflare.com");
  if (!scriptPolicy.includes("'self'") || !externalScriptSources.includes("https://challenges.cloudflare.com") || unexpectedScriptSources.length) {
    failures.push(`${route}: CSP script-src is not restricted to this site and Cloudflare Turnstile`);
  }
  await page.click(".navigator-launch");
  await page.type("#navigator-query", query);
  await page.click(".navigator-submit");
  try {
    await page.waitForFunction(() => {
      const shell = document.querySelector("[data-portfolio-navigator]");
      return document.querySelector("[data-navigator-mode]")?.textContent.trim() === shell?.dataset.semantic;
    }, { timeout: 120000 });
  } catch {
    const state = await page.$eval(".navigator-feedback", (row) => row.textContent.trim());
    failures.push(`${route}: semantic navigator did not reach on-device semantic mode (${state}; failed resources: ${failedResponses.join(", ") || "none"})`);
  }
  const firstPath = await page.$eval(".navigator-results a", (link) => new URL(link.href).pathname);
  if (firstPath !== "/research/") failures.push(`${route}: semantic navigator ranked ${firstPath} instead of /research/ (the governance stage)`);
  const remoteScripts = requests.filter(({ url, type }) => type === "script" && !url.startsWith(origin) && !url.startsWith("https://challenges.cloudflare.com/") && !url.startsWith("blob:https://challenges.cloudflare.com/"));
  if (remoteScripts.length) failures.push(`${route}: semantic navigator loaded remote executable code: ${remoteScripts.map(({ url }) => url).join(", ")}`);
  const leakedQuery = requests.some(({ url }) => decodeURIComponent(url).toLocaleLowerCase().includes("private-query-marker"));
  if (requests.some(({ url }) => url === DEPLOYMENT_CONFIG.aiEndpoint)) failures.push(`${route}: local semantic test unexpectedly called NVIDIA`);
  if (leakedQuery) failures.push(`${route}: semantic navigator included visitor query text in a network request`);
  if (consoleErrors.length) failures.push(`${route}: semantic navigator console errors: ${consoleErrors.join(" | ")}`);
  await page.close();
};

const PREVIEWED_REPOS = 8;
const homeSectionIds = ["research", "cv", "projects", "activity", "contact"];

const auditHomepage = async (route, width) => {
  const label = `${route} @${width}px`;
  const otherRoute = route === "/" ? "/zh/" : "/";
  const page = await browser.newPage();
  const problems = [];
  const offHost = [];
  await page.setViewport({ width, height: width < 700 ? 844 : 1000, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    window.__cspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => window.__cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`));
  });
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    const url = request.url();
    if (!url.startsWith(origin) && !/^(data|blob|about):/.test(url)) {
      offHost.push(url);
      request.abort().catch(() => {});
      return;
    }
    request.continue().catch(() => {});
  });
  page.on("console", (message) => { if (message.type() === "error") problems.push(`console ${message.text()}`); });
  page.on("pageerror", (error) => problems.push(`uncaught ${error.message}`));
  const response = await page.goto(`${origin}${route}`, { waitUntil: "networkidle0" });
  if (!response || response.status() !== 200) failures.push(`${label}: homepage HTTP ${response?.status()}`);
  const missing = await page.evaluate((ids) => ids.filter((id) => !document.getElementById(id)), homeSectionIds);
  if (missing.length) failures.push(`${label}: homepage sections missing: ${missing.join(", ")}`);
  try {
    await page.waitForFunction(() => document.querySelector("#act5 svg"), { timeout: 10000 });
  } catch {
    failures.push(`${label}: #act5 commit map has no drawn SVG after load`);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 0) failures.push(`${label}: horizontal overflow ${overflow}px`);
  const cspViolations = await page.evaluate(() => window.__cspViolations);
  if (cspViolations.length) failures.push(`${label}: CSP violations: ${cspViolations.join(" | ")}`);
  for (const problem of problems) failures.push(`${label}: ${problem}`);
  if (offHost.length) failures.push(`${label}: homepage requested hosts other than the local server: ${offHost.join(", ")}`);
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  const narrowMenu = width <= 560;
  if (narrowMenu) await page.click(".home-menu > summary");
  const navigationSelector = narrowMenu ? ".home-menu-panel a" : ".home-nav-links a";
  const primaryLinks = await page.$$eval(navigationSelector, (links) => links.map((link) => {
    const { width, height } = link.getBoundingClientRect();
    return { path: new URL(link.href).pathname + new URL(link.href).hash, usable: width >= 44 && height >= 44 };
  }));
  const expectedPaths = ["work/", "research/", "publications/", "about/", "about/#documents-title"].map((part) => route + part);
  if (primaryLinks.map(({ path }) => path).join() !== expectedPaths.join() || primaryLinks.some(({ usable }) => !usable)) {
    failures.push(`${label}: homepage primary destinations are incomplete or undersized`);
  }
  if (narrowMenu) {
    await page.focus(navigationSelector);
    await page.keyboard.press("Escape");
    const menuClosed = await page.$eval(".home-menu", (menu) => !menu.open && document.activeElement === menu.querySelector("summary"));
    if (!menuClosed) failures.push(`${label}: Escape did not close the homepage menu and restore focus`);
  }
  const contributionPanel = "#projects details.prh";
  const contributionSummary = contributionPanel + " > summary";
  if (await page.$eval(contributionPanel, (panel) => panel.open)) {
    failures.push(label + ": external contributions should start collapsed");
  }
  await page.click(contributionSummary);
  const contributionLayout = await page.$eval(contributionPanel, (panel) => {
    const bounds = panel.getBoundingClientRect();
    const summary = panel.querySelector("summary").getBoundingClientRect();
    const cards = panel.querySelector(".ptm").getBoundingClientRect();
    return {
      open: panel.open,
      belowSummary: cards.top >= summary.bottom - 1,
      fillsWidth: Math.abs(cards.left - bounds.left) <= 1 && Math.abs(cards.right - bounds.right) <= 1,
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      widths: Math.round(cards.width) + "/" + Math.round(bounds.width) + "px",
    };
  });
  if (!contributionLayout.open || !contributionLayout.belowSummary || !contributionLayout.fillsWidth || contributionLayout.overflow) {
    failures.push(label + ": expanded contribution cards must fill the width below the summary without horizontal overflow (" + contributionLayout.widths + ")");
  }
  await page.click(contributionSummary);
  if (await page.$eval(contributionPanel, (panel) => panel.open)) {
    failures.push(label + ": clicking the summary did not collapse external contributions");
  }

  const researchTabs = '[data-tabs="rs"]';
  const householdCard = "#household-spending";
  const tabOrder = await page.$$eval(researchTabs + " button", (buttons) => buttons.map((button) => button.dataset.k).join(","));
  if (tabOrder !== "papers,conferences,side") {
    failures.push(label + ": the research tabs are not ordered by category");
  } else {
    const visible = () => page.$eval(householdCard, (card) => card.getClientRects().length > 0);
    if (await visible()) failures.push(label + ": household spending is visible under Papers");
    const preprintLinks = await page.$$eval("#symptom-fluctuations a", (links) =>
      links.filter((link) => link.getClientRects().length > 0).map((link) => link.href));
    for (const href of ["https://www.psyarxiv.org/preprint/tw682/v1.pdf", "https://github.com/WenyuChiou/typ-longitudinal-llm-reproduction", "https://doi.org/10.31234/tw682"]) {
      if (!preprintLinks.includes(href)) failures.push(label + ": the PsyArXiv card under Papers must show " + href);
    }
    const paperCode = await page.$$eval("#wrr-llm-flood .resource-icon, #flood-abm .resource-icon", (links) =>
      links.filter((link) => link.hostname === "github.com").map((link) => link.pathname).sort());
    if (paperCode.join(",") !== "/WenyuChiou/FLOODABM,/ethanyang28/LLM_ABM_Flood") {
      failures.push(label + ": the two papers must link to their respective GitHub repositories");
    }
    const fits = await page.$eval(researchTabs, (row) => row.scrollWidth <= row.clientWidth);
    if (!fits) failures.push(label + ": the research tabs do not fit their row");
    await page.click(researchTabs + ' [data-k="side"]');
    if (!await visible() || !await page.$(householdCard + ' a[href="/assets/household-spending-v116.pdf"]')) {
      failures.push(label + ": opening Side Projects did not show the household spending PDF link");
    }
    const householdCode = await page.$$eval(householdCard + " .resource-icon", (links) =>
      links.find((link) => link.hostname === "github.com" && link.getAttribute("aria-label"))?.href);
    if (householdCode !== "https://github.com/WenyuChiou/household-spending-aging") {
      failures.push(label + ": the household spending GitHub button must open the study repository");
    }
    const householdResources = await page.$eval(householdCard, (card) => ({
      icons: Array.from(card.querySelectorAll(".resource-icon"), (link) => ({
        name: link.getAttribute("aria-label"),
        width: link.getBoundingClientRect().width,
        height: link.getBoundingClientRect().height,
      })),
      hasPreprint: !!card.querySelector('a[href="https://www.alphaxiv.org/abs/2612.llm-household-spending-aging"]'),
      hasPresentation: !!card.querySelector('a[href="https://wenyuchiou.github.io/AutoResearchAgent/?v=1d0c0a5fa98a"]'),
    }));
    if (householdResources.icons.length !== 2 || householdResources.icons.some(({ name, width, height }) => !name || width < 44 || height < 44) ||
        !householdResources.hasPreprint || !householdResources.hasPresentation) {
      failures.push(label + ": the household spending card needs labeled PDF and GitHub icons and the released preprint and presentation links");
    }
    await page.keyboard.press("ArrowLeft");
    if (await visible()) failures.push(label + ": household spending stayed visible when switching to Conferences");
    const conference = await page.$eval("#research-conferences", (panel) => ({
      visible: panel.getClientRects().length > 0,
      records: Array.from(panel.querySelectorAll("li[data-conference]"), (record) =>
        `${record.dataset.conference}:${record.querySelector("time").dateTime}`),
      years: Array.from(panel.querySelectorAll(".research-record h3"), (h) => h.textContent.trim()),
      hasPoster: !!panel.querySelector('a[href="/assets/AGU2025_poster_Wenyu_Chiou.pdf"]'),
      formats: Array.from(panel.querySelectorAll("li[data-conference] .event-date"), (date) => date.textContent),
      compact: Array.from(panel.querySelectorAll(".research-record")).every((section) =>
        getComputedStyle(section).paddingTop === "0px"),
    }));
    const sorted = conferenceRecords.toSorted((left, right) => right.date.localeCompare(left.date));
    const dateOrder = sorted.map(({ id, date }) => `${id}:${date}`);
    const years = [...new Set(sorted.map(({ date }) => date.slice(0, 4)))];
    const language = route.startsWith("/zh/") ? 1 : 0;
    if (!conference.visible || !conference.hasPoster || sorted.some(({ format }, index) => !conference.formats[index]?.includes(format[language])) ||
        conference.records.join() !== dateOrder.join() || conference.years.join() !== years.join()) {
      failures.push(label + ": the conference list did not show the verified posters, talks, dates, and formats");
    }
    if (!conference.compact) failures.push(label + ": conference groups carry the top-level section spacing");
    if (await page.$eval("a#lang", (link) => new URL(link.href).hash) !== "#research-conferences") {
      failures.push(label + ": language switch lost the panel selected with the keyboard");
    }
    if (await page.$('#cv [data-panel="cv:pub"], #cv [data-panel="cv:talk"]') ||
        !await page.$('#cv a[href="#research-conferences"]')) {
      failures.push(label + ": experience must link to the single presentations timeline");
    }
    await page.goto(origin + route + householdCard, { waitUntil: "load" });
    await page.waitForSelector(householdCard, { visible: true, timeout: 4000 }).catch(() => {
      failures.push(label + ": the household spending bookmark did not open the side-project tab");
    });
  }
  const target = otherRoute + householdCard;
  const langPath = await page.$eval("a#lang", (link) => link.getAttribute("href"));
  if (langPath !== target) failures.push(`${label}: a#lang points to ${langPath}, expected ${target}`);
  // The menu steps aside on the way down; a small move up brings it back, as a visitor would do.
  await delay(500);
  await page.evaluate(() => window.scrollBy({ top: -60, behavior: "instant" }));
  await delay(500);
  await page.waitForFunction(() => { const nav = document.querySelector("header.nav"); return getComputedStyle(nav).opacity === "1" && nav.getBoundingClientRect().top >= 0; }, { timeout: 4000 }).catch(() => failures.push(`${label}: the menu did not come back when moving up`));
  const [navigation] = await Promise.all([page.waitForNavigation({ waitUntil: "load" }), page.click("a#lang")]);
  const landed = new URL(page.url());
  const visibleAfterSwitch = await page.waitForFunction((selector) => {
    const card = document.querySelector(selector);
    const header = document.querySelector("header.nav").getBoundingClientRect();
    const bounds = card.getBoundingClientRect();
    return bounds.height > 0 && bounds.top >= header.bottom && bounds.top < window.innerHeight;
  }, { timeout: 4000 }, householdCard).catch(() => null);
  if (landed.pathname + landed.hash !== target || navigation?.status() !== 200 || !visibleAfterSwitch) {
    failures.push(`${label}: switching language did not keep the household spending project visible at ${target}`);
  }
  await page.close();
};

const auditHomepageBlockedYear = async (route, width) => {
  const label = `${route} @${width}px with year.json blocked`;
  const page = await browser.newPage();
  const errors = [];
  let blocked = 0;
  await page.setViewport({ width, height: width < 700 ? 844 : 1000, deviceScaleFactor: 1 });
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    if (request.url().includes("/assets/commit-maps/year.json")) { blocked++; request.abort().catch(() => {}); return; }
    request.continue().catch(() => {});
  });
  page.on("pageerror", (error) => errors.push(`uncaught ${error.message}`));
  // The aborted request itself is reported by Chrome as a network console line; any other console error is a real one.
  page.on("console", (message) => { if (message.type() === "error" && !/ERR_FAILED|ERR_BLOCKED_BY_CLIENT|Failed to load resource/i.test(message.text())) errors.push(`console ${message.text()}`); });
  await page.goto(`${origin}${route}`, { waitUntil: "networkidle0" });
  try {
    await page.waitForFunction(() => document.querySelector("#act5 svg"), { timeout: 10000 });
  } catch {
    failures.push(`${label}: #act5 did not draw from its built-in data`);
  }
  if (!blocked) failures.push(`${label}: the page never requested /assets/commit-maps/year.json, so the fallback was not exercised`);
  for (const error of errors) failures.push(`${label}: ${error}`);
  await page.close();
};

/* What the static layout must show: every tab panel, timeline stop and conference entry, no control that needs the
   homepage script, and (when asked) the two commit maps as loaded pictures. Runs inside the page. */
const staticLayoutProblems = (withMaps) => {
  const problems = [];
  /* opacity is left out on purpose: the active panels fade in on load */
  const shown = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  const content = [...document.querySelectorAll("[data-panel], .tdp, [data-conference]")];
  if (content.length < 20) problems.push(`only ${content.length} panels, stops and cards found`);
  const missing = content.filter((el) => !shown(el)).map((el) => el.dataset.panel || el.dataset.td || el.id);
  if (missing.length) problems.push(`content not shown: ${missing.join(", ")}`);
  const inert = [...document.querySelectorAll(".tabs[data-tabs], .ti, .knobs, .a5s")].filter(shown).length;
  if (inert) problems.push(`${inert} controls that need the script are still shown`);
  const maps = [...document.querySelectorAll("img.a5f")];
  if (maps.length !== 2 || maps.some((img) => !shown(img))) problems.push("the two static commit maps are not shown");
  else if (withMaps && maps.some((img) => !img.complete || !img.naturalWidth)) problems.push("a static commit map did not load");
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) problems.push("the page scrolls sideways");
  return problems;
};

const auditHomepageSource = async (route) => {
  const html = await (await fetch(`${origin}${route}`)).text();
  if (/\sstyle\s*=\s*["']/i.test(html)) failures.push(`${route}: served homepage HTML contains style attributes`);
  /* JavaScript switched off */
  for (const width of [390, 1280]) {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setViewport({ width, height: 844, deviceScaleFactor: 1 });
    await page.goto(`${origin}${route}`, { waitUntil: "load" });
    const staticSections = await page.evaluate((ids) => ids.filter((id) => !document.getElementById(id)), homeSectionIds);
    if (staticSections.length) failures.push(`${route}: no-JavaScript homepage lacks sections ${staticSections.join(", ")}`);
    for (const problem of await page.evaluate(staticLayoutProblems, true)) failures.push(`${route} without JavaScript @${width}px: ${problem}`);
    await page.close();
  }
  /* JavaScript on, but the homepage script never arrives: the inline flag must be set first (under the page policy), then withdrawn */
  {
    const label = `${route} with home.js blocked`;
    const page = await browser.newPage();
    const errors = [];
    let held = null;
    await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      if (request.url().includes("/assets/home/home.js")) { held = request; return; }
      request.continue().catch(() => {});
    });
    page.on("pageerror", (error) => errors.push(`uncaught ${error.message}`));
    page.on("console", (message) => { if (message.type() === "error" && !/ERR_FAILED|ERR_BLOCKED_BY_CLIENT|Failed to load resource/i.test(message.text())) errors.push(`console ${message.text()}`); });
    const until = async (check, ms = 10000) => {
      const deadline = Date.now() + ms;
      while (Date.now() < deadline) {
        try { if (await check()) return true; } catch { /* the document is still being swapped in */ }
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      return false;
    };
    const navigation = page.goto(`${origin}${route}`, { waitUntil: "domcontentloaded" }).catch((error) => { errors.push(`navigation ${error.message}`); });
    if (!(await until(() => held !== null))) failures.push(`${label}: the page never requested its script`);
    if (!(await until(() => page.evaluate(() => document.documentElement.classList.contains("scripted"))))) failures.push(`${label}: the inline script did not mark the page before its script loaded`);
    /* parsing is finished and the script is still held: the panels exist, and the inactive ones must already be collapsed */
    if (!(await until(() => page.evaluate(() => document.readyState === "interactive")))) failures.push(`${label}: the page did not finish parsing while its script was held`);
    /* nothing is painted before the stylesheet arrives, so measure once it has */
    if (!(await until(() => page.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet))))) failures.push(`${label}: the stylesheet never arrived`);
    const collapsed = await page.evaluate(() => { const off = [...document.querySelectorAll("[data-panel]:not(.on)")]; return off.length ? off.filter((el) => el.getClientRects().length).length : -1; }).catch(() => -1);
    if (collapsed !== 0) failures.push(`${label}: ${collapsed < 0 ? "no inactive panels were found" : `${collapsed} inactive panels were laid out`} while the script was still loading`);
    if (held) await held.abort().catch(() => {});
    await navigation;
    if (!(await until(() => page.evaluate(() => !document.documentElement.classList.contains("scripted"))))) failures.push(`${label}: the page kept the scripted layout although its script never ran`);
    for (const problem of await page.evaluate(staticLayoutProblems, false)) failures.push(`${label}: ${problem}`);
    for (const error of errors) failures.push(`${label}: ${error}`);
    await page.close();
  }
  /* JavaScript on and working: one panel per tab group, no static-only element shown, and the static map pictures are never fetched */
  {
    const label = `${route} scripted`;
    const page = await browser.newPage();
    const fetched = [];
    await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
    page.on("request", (request) => { if (/\/assets\/commit-maps\/activity-[a-z]+\.svg/.test(request.url())) fetched.push(request.url()); });
    await page.goto(`${origin}${route}`, { waitUntil: "networkidle0" });
    await page.evaluate(async () => { document.getElementById("activity").scrollIntoView(); await new Promise((resolve) => setTimeout(resolve, 600)); });
    const state = await page.evaluate(() => {
      const shown = (el) => el.getClientRects().length > 0;
      const groups = {};
      for (const el of document.querySelectorAll("[data-panel]")) { const group = el.dataset.panel.split(":")[0]; groups[group] = (groups[group] || 0) + (shown(el) ? 1 : 0); }
      return { flags: document.documentElement.className, groups, staticOnly: [...document.querySelectorAll(".so, .a5f")].filter(shown).length };
    });
    if (!/\bscripted\b/.test(state.flags) || !/\bjs\b/.test(state.flags)) failures.push(`${label}: <html> classes are "${state.flags}"`);
    const wrong = Object.entries(state.groups).filter(([, count]) => count !== 1).map(([group, count]) => `${group}=${count}`);
    if (wrong.length || Object.keys(state.groups).length < 4) failures.push(`${label}: each tab group must show exactly one panel (${JSON.stringify(state.groups)})`);
    if (state.staticOnly) failures.push(`${label}: ${state.staticOnly} static-only elements are shown`);
    if (fetched.length) failures.push(`${label}: the static commit-map pictures were fetched although the live maps drew (${fetched.length})`);
    await page.close();
  }
};

if (process.argv.includes("--guide-only")) {
  try { await auditPortfolioGuide(browser, origin, failures); }
  finally { await browser.close(); server.close(); }
  if (failures.length) { failures.forEach(failure => console.error(failure)); process.exit(1); }
  process.exit(0);
}

if (process.argv.includes("--semantic-only")) {
  try {
    await auditSemanticNavigator();
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) {
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
  }
  console.log("browser-audit: semantic navigator passed CSP, approved-runtime, privacy, and routing checks");
  process.exit(0);
}

async function auditFullSite() {
  await auditEditorialInteractions(browser, origin);
  await auditPortfolioGuide(browser, origin, failures);
  for (const route of ["/", "/zh/"]) {
    for (const width of [390, 1440]) {
      await auditHomepage(route, width);
      await auditHomepageBlockedYear(route, width);
    }
    await auditHomepageSource(route);
  }
  for (const route of Object.keys(SEO.routes)) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await page.setBypassCSP(true);
    const consoleErrors = [];
    page.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });
    page.on("pageerror", (error) => consoleErrors.push(error.message));
    const response = await page.goto(`${origin}${route}`, { waitUntil: "networkidle0" });
    if (!response || response.status() !== 200) failures.push(`${route}: HTTP ${response?.status()}`);
    /* what is on screen fades in once: let that finish, so contrast is read from the final colours */
    await page.waitForFunction(() => !document.querySelector(".rv.in") && !document.getAnimations().some((animation) => animation.playState === "running" && animation.effect?.getComputedTiming().iterations !== Infinity), { timeout: 15000 })
      .catch(() => failures.push(`${route}: page did not settle within 15 s`));
    await page.addScriptTag({ content: axe.source });
    const result = await page.evaluate(async () => window.axe.run(document, { resultTypes: ["violations"] }));
    for (const violation of result.violations) failures.push(`${route}: axe ${violation.id} (${violation.impact}) on ${violation.nodes.length} node(s): ${violation.nodes.map((node) => node.target.join(" ")).join("; ")}`);
    const initialScrollY = await page.evaluate(() => window.scrollY);
    if (initialScrollY > 1) failures.push(`${route}: page auto-scrolled to ${Math.round(initialScrollY)}px before user interaction`);
    const layout = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - window.innerWidth, h1: document.querySelectorAll("h1").length, undersized: [...document.querySelectorAll(".button,.icon-button,.locale-link,summary,.segmented-control button,.document-link,.icon-link,.hero .links .ib,header.nav a#lang")].filter((element) => { const rect = element.getBoundingClientRect(); const style = getComputedStyle(element); return style.display !== "none" && rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44); }).length }));
    if (layout.overflow > 1) failures.push(`${route}: horizontal overflow ${layout.overflow}px`);
    if (layout.h1 !== 1) failures.push(`${route}: expected 1 h1, found ${layout.h1}`);
    if (layout.undersized) failures.push(`${route}: ${layout.undersized} key target(s) below 44px`);
    for (const [mode, viewport] of foldViewports) {
      await page.setViewport(viewport);
      await page.evaluate(() => { window.scrollTo(0, 0); return new Promise((resolve) => requestAnimationFrame(() => resolve())); });
      const fold = await page.evaluate((selector) => {
        const header = document.querySelector(".site-header, header.nav")?.getBoundingClientRect();
        const h1 = document.querySelector("h1")?.getBoundingClientRect();
        const next = document.querySelector(selector)?.getBoundingClientRect();
        return { headerBottom: header?.bottom, h1Top: h1?.top, h1Bottom: h1?.bottom, nextTop: next?.top, overflow: document.documentElement.scrollWidth - window.innerWidth, viewportHeight: window.innerHeight };
      }, firstFoldSelectors[SEO.routes[route].page]);
      if (fold.h1Top < fold.headerBottom || fold.h1Bottom > fold.viewportHeight) failures.push(`${route}: ${mode} first viewport does not present the page heading clearly (heading ${Math.round(fold.h1Top)}–${Math.round(fold.h1Bottom)}px, header ${Math.round(fold.headerBottom)}px, viewport ${fold.viewportHeight}px)`);
      const cutWords = await page.evaluate(() => {
        const cut = new Set();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode, holder = node.parentElement;
          if (holder.closest("script,style,noscript,svg,.sr-only") || !holder.checkVisibility()) continue;
          for (const word of node.textContent.matchAll(/[A-Za-z]{4,}/g)) {
            const range = document.createRange();
            range.setStart(node, word.index);
            range.setEnd(node, word.index + word[0].length);
            if (new Set([...range.getClientRects()].filter((rect) => rect.width > 1).map((rect) => Math.round(rect.top / 4))).size > 1) cut.add(word[0]);
          }
        }
        return [...cut];
      });
      if (viewport.width >= 360 && cutWords.length) failures.push(`${route}: ${mode} cuts words in the middle (${cutWords.join(", ")})`);
      if (fold.nextTop == null || fold.nextTop >= fold.viewportHeight) failures.push(`${route}: ${mode} first viewport does not reveal the next content section (next ${Math.round(fold.nextTop)}px, viewport ${fold.viewportHeight}px)`);
      if (fold.overflow > 1) failures.push(`${route}: ${mode} has ${Math.round(fold.overflow)}px horizontal overflow`);
    }
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    const links = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((link) => ({ href: link.getAttribute("href"), target: link.target, rel: link.rel })));
    const localePath = await page.$eval(".locale-link, a#lang", (link) => new URL(link.href).pathname);
    const expectedLocalePath = new URL(SEO.routes[route].alternate).pathname;
    if (localePath !== expectedLocalePath) failures.push(`${route}: locale switch points to ${localePath}, expected ${expectedLocalePath}`);
    for (const link of links) {
      if (/^https?:/i.test(link.href) && !link.href.startsWith(SEO.siteUrl) && (link.target !== "_blank" || !link.rel.split(/\s+/).includes("noreferrer"))) failures.push(`${route}: external link missing target/rel safety: ${link.href}`);
      const target = new URL(link.href, `${origin}${route}`);
      if (target.origin !== origin && target.origin !== SEO.siteUrl) continue;
      // AutoResearchAgent publishes its own project site on the same Pages origin.
      if (target.origin === SEO.siteUrl && target.pathname.startsWith("/AutoResearchAgent/")) {
        projectTargets.set(target.href, route);
        continue;
      }
      internalTargets.set(target.pathname, route);
      if (target.hash) anchorTargets.set(`${target.pathname}${target.hash}`, route);
    }
    for (const error of consoleErrors) failures.push(`${route}: console ${error}`);
    await page.close();
  }

  for (const route of ["/work/", "/zh/work/", "/work/floodabm/", "/zh/work/floodabm/"]) await auditMobileMenu(route);

  for (const route of Object.keys(SEO.routes)) {
    const themePage = await openPage(route, { width: 1440, height: 1000, deviceScaleFactor: 1 });
    const themeState = await themePage.evaluate(() => ({ theme: document.documentElement.dataset.theme, buttons: document.querySelectorAll(".theme-button").length, colorScheme: getComputedStyle(document.documentElement).colorScheme }));
    if (themeState.theme !== "light" || themeState.buttons !== 0) failures.push(`${route}: expected the single static light theme with no theme control (theme=${themeState.theme}, buttons=${themeState.buttons})`);
    await themePage.close();
  }

  for (const route of ["/work/", "/zh/work/"]) {
    await auditPrimaryNav(route);
    const page = await openPage(route);
    if (!await page.$('.flagship-record.case-simulation .flagship-links a[href="https://github.com/WenyuChiou/FLOODABM"]')) {
      failures.push(`${route}: the FLOODABM card lacks a direct GitHub link`);
    }
    await page.close();
  }
  for (const width of [390, 1440]) {
    await auditLocaleBookmarks(width);
    for (const route of ["/publications/", "/zh/publications/"]) await auditPublicationIcons(route, width);
  }
  await auditWebMcp("/about/", 2);
  await auditWebMcp("/zh/about/", 2);
  for (const prefix of ["", "/zh"]) for (const slug of ["human-grounded-llm-evaluation", "floodabm"]) {
    await auditWebMcp(`${prefix}/work/${slug}/`, 3);
  }
  for (const route of ["/research/", "/zh/research/"]) await auditStepLinks(route);
  for (const route of ["/research/", "/zh/research/"]) await auditStageLinks(route);
  for (const route of ["/", "/zh/"]) await auditTopicLinks(route);
  await auditPortfolioNavigator("/work/", "agent governance constraints", "/research/");
  await auditPortfolioNavigator("/zh/work/", "找洪水模型", "/zh/work/floodabm/");
  for (const route of ["/hire/", "/zh/hire/"]) await auditRecruiterBrief(route);
  for (const route of ["/", "/zh/"]) await auditInternshipLink(route);
  for (const prefix of ["", "/zh"]) for (const path of ["/about/", "/hire/", "/work/"]) await auditCvLink(prefix + path, prefix);
  for (const [route, width] of [["/", 390], ["/", 1440], ["/research/", 390], ["/research/", 1280], ["/zh/hire/", 390], ["/work/floodabm/", 1280]]) await auditStepAside(route, width);
  await auditSemanticNavigator();
  await auditPrimaryNav("/work/floodabm/");

  const workRepoPage = await openPage("/work/", { width: 390, height: 844, deviceScaleFactor: 1 });
  const repoRows = await workRepoPage.evaluate(() => ({ previews: document.querySelectorAll(".repo-row .preview img").length, glyphs: document.querySelectorAll(".repo-glyph").length, rows: document.querySelectorAll(".repo-list > *").length }));
  if (repoRows.previews < PREVIEWED_REPOS || repoRows.glyphs !== repoRows.rows) failures.push(`/work/: every listed tool should show its glyph icon and its preview picture (${JSON.stringify(repoRows)}, expected ${PREVIEWED_REPOS} previews)`);
  /* on a phone the later tools are short cards: a tap anywhere on one opens its repository */
  const missed = await workRepoPage.evaluate(() => [...document.querySelectorAll(".repo-row.is-small")].filter((card) => {
    card.scrollIntoView({ block: "center", behavior: "instant" });
    const { left, top, width, height } = card.getBoundingClientRect();
    return [[0.08, 0.2], [0.4, 0.5], [0.6, 0.85], [0.9, 0.5]].some(([x, y]) => document.elementFromPoint(left + width * x, top + height * y)?.closest("a")?.href !== card.querySelector(".btn.pri").href);
  }).map((card) => card.dataset.repoKey));
  if (missed.length) failures.push(`/work/: a tap on these tool cards does not open the repository (${missed.join(", ")})`);
  /* a preview is lazy, so scroll to each one before asking whether its picture arrived */
  for (const [route, minimum] of [["/work/", PREVIEWED_REPOS], ["/zh/work/", PREVIEWED_REPOS], ["/publications/", 11], ["/zh/publications/", 11]]) {
    const page = route === "/work/" ? workRepoPage : await openPage(route, { width: 390, height: 844, deviceScaleFactor: 1 });
    const pictures = await page.evaluate(async () => {
      const links = [...document.querySelectorAll("a.preview:not(.is-icon)")];
      const broken = [];
      for (const link of links) {
        const picture = link.querySelector("img");
        link.scrollIntoView({ block: "center" });
        if (!picture.complete) await new Promise((resolve) => { picture.onload = picture.onerror = resolve; setTimeout(resolve, 5000); });
        const box = picture.getBoundingClientRect();
        /* the short tool cards carry a square thumbnail; every other preview is wide enough to read */
        const [wide, high] = link.closest(".is-small") ? [80, 80] : [200, 90];
        if (!picture.naturalWidth || box.width < wide || box.height < high || !link.getAttribute("aria-label")) broken.push(picture.getAttribute("src"));
      }
      return { count: links.length, broken };
    });
    if (pictures.count < minimum || pictures.broken.length) failures.push(`${route}: previews are missing, broken or unlabeled: ${JSON.stringify(pictures)}`);
    if (page !== workRepoPage) await page.close();
  }
  await workRepoPage.close();

  for (const route of ["/", "/zh/"]) {
    const page = await openPage(route, { width: 1440, height: 1000, deviceScaleFactor: 1 });
    const expectedSocialHrefs = ["https://github.com/WenyuChiou", "https://www.linkedin.com/in/wenyu-chiou", "https://scholar.google.com/citations?user=vSQ3zT4AAAAJ&hl=en", "mailto:wec324@lehigh.edu"];
    const socialLinks = await page.$$eval(".hero .links .ib", (links) => links.map((link) => ({ href: link.getAttribute("href"), name: link.textContent.trim(), title: link.title, width: link.getBoundingClientRect().width, height: link.getBoundingClientRect().height })));
    if (socialLinks.length !== expectedSocialHrefs.length || socialLinks.some((link, index) => link.href !== expectedSocialHrefs[index] || !link.name || !link.title || link.width < 44 || link.height < 44)) failures.push(`${route}: Hero social links are incomplete, misordered, unlabeled, or undersized: ${JSON.stringify(socialLinks)}`);
    /* pointing at one icon must not move the others, or a click on the next one misses */
    const iconPlaces = () => page.$$eval(".hero .links .ib", (links) => links.map((link) => Math.round(link.getBoundingClientRect().left)).join());
    const iconsAtRest = await iconPlaces();
    await page.hover(".hero .links .ib:nth-child(3)");
    await new Promise((resolve) => setTimeout(resolve, 700));
    if (await iconPlaces() !== iconsAtRest) failures.push(`${route}: pointing at a social icon moves the icons beside it`);
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    const mobileActions = await page.$$eval(".hero-actions a", (links) => links.map((link) => {
      const { width, height, top, bottom } = link.getBoundingClientRect();
      return { href: link.getAttribute("href"), name: link.textContent.trim(), width, height, top, bottom, viewportHeight: window.innerHeight };
    }));
    const expectedActions = [`${route}work/`, `/assets/Wenyu_Chiou_Academic_CV_${route === "/zh/" ? "zh-TW" : "EN"}.pdf`, `/assets/Wenyu_Chiou_Industry_Resume_${route === "/zh/" ? "zh-TW" : "EN"}.pdf`];
    if (mobileActions.length !== expectedActions.length || mobileActions.some((link, index) =>
      link.href !== expectedActions[index] || !link.name || link.width < 44 || link.height < 44 || link.top < 0 || link.bottom > link.viewportHeight)) {
      failures.push(`${route}: homepage actions must be labeled, tappable, and within the first mobile viewport: ${JSON.stringify(mobileActions)}`);
    }
    const removed = await page.evaluate(() => [".hero-media", ".hero-social-link", ".flagship", ".repo-preview", ".curated-note", "[data-provenance-island]", ".theme-button", ".menu-button", ".navigator-launch", ".article-preview-list", ".article-byline"].filter((selector) => document.querySelector(selector)));
    if (removed.length) failures.push(`${route}: retired homepage elements are still present: ${removed.join(", ")}`);
    await page.close();
  }

  const publicationCopyPage = await openPage("/publications/");
  const publicationCopy = await publicationCopyPage.$eval("main", (main) => main.textContent);
  if (!publicationCopy.includes("Journal articles") || /peer-reviewed|following peer review/i.test(publicationCopy)) failures.push(`/publications/: publication types still overstate peer-review status`);
  await publicationCopyPage.close();
  const zhPublicationCopyPage = await openPage("/zh/publications/");
  const zhPublicationCopy = await zhPublicationCopyPage.$eval("main", (main) => main.textContent);
  if (!zhPublicationCopy.includes("期刊文章") || zhPublicationCopy.includes("同儕審查")) failures.push(`/zh/publications/: publication types still overstate peer-review status`);
  await zhPublicationCopyPage.close();

  for (const prefix of ["", "/zh"]) {
    await auditCaseControl(`${prefix}/work/human-grounded-llm-evaluation/`, ".segmented-control button:nth-child(3)", ".pathway-diagram.lens-renters", ".artifact-result");
    await auditCaseControl(`${prefix}/work/floodabm/`, ".segmented-control button:nth-child(2)", ".feedback-timeline.is-renter", ".artifact-result");
  }

  const reducedMotionPage = await browser.newPage();
  await reducedMotionPage.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await reducedMotionPage.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await reducedMotionPage.goto(`${origin}/`, { waitUntil: "networkidle0" });
  const reducedMotion = await reducedMotionPage.evaluate(() => {
    const toMilliseconds = (value) => value.endsWith("ms") ? Number.parseFloat(value) : Number.parseFloat(value) * 1000;
    const durations = [...document.querySelectorAll("*")].flatMap((element) => {
      const style = getComputedStyle(element);
      return [...style.animationDuration.split(","), ...style.transitionDuration.split(",")].map((value) => toMilliseconds(value.trim()));
    });
    return { maxDuration: Math.max(...durations), scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior };
  });
  if (reducedMotion.maxDuration > 0.1 || reducedMotion.scrollBehavior !== "auto") failures.push(`/: reduced-motion override incomplete (${reducedMotion.maxDuration}ms, scroll ${reducedMotion.scrollBehavior})`);
  await reducedMotionPage.close();

  for (const [pathname, source] of internalTargets) {
    const response = await fetch(`${origin}${pathname}`);
    if (!response.ok) failures.push(`${source}: internal target ${pathname} returned HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (pathname.toLowerCase().endsWith(".pdf")) {
      const signature = String.fromCharCode(...bytes.slice(0, 4));
      if (signature !== "%PDF") failures.push(`${source}: ${pathname} is not a valid PDF response`);
    }
  }

  for (const [target, source] of anchorTargets) {
    const url = new URL(target, origin);
    const trace = new URLSearchParams(url.hash.slice(1));
    const stage = ['evidence', 'context', 'decision', 'validation', 'consequence'].indexOf(trace.get('stage')) + 1;
    const isTrace = ['evaluation', 'governance', 'simulation'].includes(trace.get('trace')) && stage > 0;
    const page = await openPage(isTrace ? target : url.pathname);
    if (isTrace) await page.waitForSelector('[data-provenance-island][data-ready="true"]');
    const exists = await page.evaluate(({hash,isTrace,lens,stage}) => isTrace
      ? document.querySelector(`[data-provenance-lens="${lens}"]`)?.getAttribute('aria-selected') === 'true' && document.querySelector(`[data-provenance-stage="${stage}"]`)?.getAttribute('aria-current') === 'step'
      : Boolean(document.getElementById(decodeURIComponent(hash.slice(1)))), { hash:url.hash, isTrace, lens:trace.get('trace'), stage });
    if (!exists) failures.push(`${source}: anchor target ${target} does not exist`);
    await page.close();
  }

  for (const route of Object.keys(SEO.routes)) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
    await page.setJavaScriptEnabled(false);
    const response = await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: "load" });
    const staticState = await page.evaluate(() => { const floatingNavigator = document.querySelector(".portfolio-navigator"); return { h1: document.querySelector("h1")?.textContent?.trim(), steps: document.querySelectorAll(".step h2").length, provenanceStages: document.querySelectorAll(".pw-stages>li").length, visibleProvenance: [...document.querySelectorAll(".pw-static-flow section:first-of-type li>p")].filter((item) => getComputedStyle(item).display !== "none").length, artifacts: document.querySelectorAll(".interactive-artifact").length, links: document.querySelectorAll("a[href]").length, recruiterSections: document.querySelectorAll(".hire-page .section").length, explicitDisclosureAria: document.querySelectorAll("details > summary[aria-expanded]").length, navigatorVisible: floatingNavigator ? getComputedStyle(floatingNavigator).display !== "none" : false }; });
    const pageType = SEO.routes[route].page;
    if (!response || response.status() !== 200 || !staticState.h1 || staticState.links < 5 || staticState.explicitDisclosureAria !== 0 || staticState.navigatorVisible || (pageType.startsWith("case:") && staticState.artifacts !== 1) || (pageType === "research" && staticState.steps < 5) || (pageType === "hire" && staticState.recruiterSections !== 4)) failures.push(`${route}: no-JavaScript fallback incomplete`);
    if (pageType !== "home") {
      const navLinks = await page.$$eval("#primary-navigation a", (links) => links.filter((link) => link.getBoundingClientRect().height > 0).length);
      if (navLinks !== 5) failures.push(`${route}: header links are not all visible without JavaScript (${navLinks})`);
    }
    await page.close();
  }

  for (const [url, source] of projectTargets) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) failures.push(`${source}: project site ${url} returned HTTP ${response.status}`);
      await response.body?.cancel();
    } catch (error) {
      failures.push(`${source}: could not check project site ${url}: ${error.message}`);
    }
  }
}

const navigationOnly = process.argv.includes("--navigation-only");
try {
  if (navigationOnly) {
    for (const width of [390, 1440]) await auditLocaleBookmarks(width);
  } else {
    await auditFullSite();
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(`browser-audit: ${failures.length} failure(s)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}
console.log(navigationOnly
  ? "browser-audit: committed desktop and mobile Work menus and bilingual bookmarks passed"
  : `browser-audit: ${Object.keys(SEO.routes).length} localized routes passed accessibility, layout, navigation, theme, interaction, link, PDF, and no-JavaScript checks`);
