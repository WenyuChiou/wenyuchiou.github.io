#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { SEO } from "../seo.js";
import { pageScriptErrors } from "./page-scripts.mjs";
import { CONTENT, PAGE_DEFINITIONS, localizedPath } from "../content.js";
import researchWorks from "../data/research-works.json" with { type: "json" };
import conferences from "../data/conferences.json" with { type: "json" };

const errors = [];
function expectedCvFiles(locale) {
  const suffix = locale === "en" ? "EN" : "zh-TW";
  return [`/assets/Wenyu_Chiou_Academic_CV_${suffix}.pdf`, `/assets/Wenyu_Chiou_Industry_Resume_${suffix}.pdf`];
}

function checkCvChoices(file, section, markup, locale) {
  const expected = expectedCvFiles(locale);
  const links = [...markup.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  const labels = links.map(([, , contents]) => contents.replace(/<svg\b[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "").trim());
  const names = CONTENT[locale].documents.names;
  if (!isDeepStrictEqual(links.map(([, href]) => href), expected) ||
      ![names.academic, names.industry].every((name, i) => labels[i]?.startsWith(name)) ||
      !expected.every((href) => existsSync(href.slice(1)))) {
    errors.push(`${file}: ${section} must offer the academic and industry PDFs in the page language`);
  }
}
// These papers also appear in the downloadable academic CV in both languages.
for (const file of ["cv/academic.html", "cv/academic.zh-TW.html"]) {
  const cv = readFileSync(file, "utf8");
  const entries = [...cv.matchAll(/<span class="pubnum">\[\d+\]<\/span>(.*?)<em>([^<]+)<\/em>/gs)]
    .map(([, byline, title]) => ({
      citation: byline.replace(/<[^>]+>/g, "").replaceAll("&amp;", "&").replace(/\s*\(\d{4}\)\.\s*$/, "").trim(),
      title: title.replace(/\.$/, ""),
    }));
  for (const id of ["flood-survey-pathways", "symptom-fluctuations", "household-spending"]) {
    const work = researchWorks.find((record) => record.id === id);
    const authors = work?.citation.replace(/\s*\(\d{4}\)\..*$/, "");
    if (!work || !entries.some((entry) => entry.title === work.title && entry.citation === authors)) {
      errors.push(`${file}: publication title and author order must match the site record for ${id}`);
    }
  }
}
const workIds = [...researchWorks, ...conferences].map(({ id }) => id);
for (const [file, counts] of [
  ["cv/resume.html", ["936 households", "937 responses"]],
  ["cv/resume.zh-TW.html", ["936 戶", "937 份回應"]],
]) {
  const resume = readFileSync(file, "utf8");
  if (counts.some((label) => !resume.includes(`<strong>${label}</strong>`))) {
    errors.push(`${file}: distinguish households analyzed from survey responses received`);
  }
  const preprint = researchWorks.find(({ id }) => id === "symptom-fluctuations");
  if (!resume.includes(preprint.title) || !preprint.links.some(({ href }) => href.startsWith("https://doi.org/") && resume.includes(`href="${href}"`))) {
    errors.push(`${file}: missing the PsyArXiv preprint or its DOI`);
  }
}
if (new Set(workIds).size !== workIds.length || workIds.some((id) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))) {
  errors.push("work and conference IDs must be unique and use lowercase letters, digits, and hyphens");
}
const conferenceOrder = conferences.toSorted((left, right) => right.date.localeCompare(left.date)).map(({ id }) => id);
const studyCode = researchWorks.find(({ id }) => id === "household-spending")?.links
  .find(({ href }) => href.startsWith("https://github.com/"))?.href;
const simulationRepo = "https://github.com/WenyuChiou/household-spending-aging";
if (studyCode !== simulationRepo) {
  errors.push("The preprint must link to the household spending study repository");
}
for (const source of ["cv/academic.html", "cv/academic.zh-TW.html"]) {
  const entry = readFileSync(source, "utf8").split("\n").find(line => line.includes("household-spending-v116.pdf"));
  if (!entry?.includes(`href="${simulationRepo}"`)) {
    errors.push(`${source}: missing household spending study repository in the preprint entry`);
  }
}
const downloads = new Map([
  ["ncu-seminar-2026", "NCU2026_seminar_Wenyu_Chiou.pdf"],
  ["household-spending", "household-spending-v116.pdf"],
  ["agu26", "AGU2026_poster_Wenyu_Chiou.pdf"],
  ["isdsa", "ISDSA2026_Chiou_slides.pdf"],
  ["cercat26", "CERCat2026_poster_Wenyu_Chiou.pdf"],
  ["agu25", "AGU2025_poster_Wenyu_Chiou.pdf"],
  ["agu23", "AGU2023_poster_Chiou.pdf"],
]);
for (const [id, pdf] of downloads) {
  const path = `assets/${pdf}`;
  if (!existsSync(path) || readFileSync(path).subarray(0, 5).toString() !== "%PDF-") {
    errors.push(`${id}: missing or invalid PDF at ${path}`);
  }
}
/* Whatever has a public PDF, and every tool we describe, shows a picture of itself (scripts/make-preview.mjs). */
const previews = JSON.parse(readFileSync("data/previews.json", "utf8"));
for (const [key, value] of Object.entries(previews)) {
  for (const picture of value.src ? [value] : [value.en, value.zh]) {
    if (!picture?.src || !existsSync(picture.src.slice(1)) || !(picture.width > 0 && picture.height > 0)) errors.push(`data/previews.json: ${key} needs an existing picture with its size`);
  }
}
for (const [id, pdf] of downloads) if (!previews[`/assets/${pdf}`]) errors.push(`${id}: no preview picture for ${pdf}`);
for (const { key } of CONTENT.en.openSource.repos) if (!previews[key]) errors.push(`${key}: no preview picture for this tool`);
function checkResearchDownloads(file, html, home) {
  for (const [id, pdf] of downloads) {
    const isStudyCard = home && id === "household-spending";
    const selector = isStudyCard ? '<article id="household-spending"' : `data-${home ? "conference" : "work"}="${id}"`;
    const start = html.indexOf(selector);
    const section = html.slice(start, html.indexOf(isStudyCard ? "</article>" : "</li>", start));
    const links = section.match(/<a\b[^>]*>/g) || [];
    if (start < 0 || !links.some(link => link.includes(`href="/assets/${pdf}"`) && /\sdownload(?:[\s=>])/.test(link))) {
      errors.push(`${file}: ${id} needs a direct download for ${pdf}`);
    }
    if (!section.includes(`class="preview" href="/assets/${pdf}"`) || !section.includes(`src="${previews[`/assets/${pdf}`]?.src}"`)) errors.push(`${file}: ${id} must show the first page of ${pdf}`);
  }
}
const renderedWorkHref = (href, locale) => (href.startsWith("/") && !href.startsWith("/assets/") ? localizedPath(href, locale) : href).replaceAll("&", "&amp;");
const githubData = JSON.parse(readFileSync("data/github.json", "utf8"));
const previousSnapshot = process.argv.indexOf("--previous-github");
if (previousSnapshot !== -1) {
  const previous = JSON.parse(readFileSync(process.argv[previousSnapshot + 1], "utf8"));
  const before = Date.parse(previous.checkedAt);
  const after = Date.parse(githubData.checkedAt);
  if (!Number.isFinite(before) || !Number.isFinite(after) || after < before) {
    errors.push("data/github.json: the GitHub snapshot must be as recent as the one already published");
  } else if (after === before && !isDeepStrictEqual(previous, githubData)) {
    errors.push("data/github.json: snapshots with the same timestamp must contain the same data");
  }
}
const HOME_REPOS = ["awesome-agentic-ai-zh", "ai-research-skills", "academic-writing-skills", "research-hub"];
const ALL_REPOS = Object.keys(githubData.repositories);
for (const name of ALL_REPOS) if (!Number.isInteger(githubData.repositories[name].stars)) errors.push(`data/github.json: no star count for ${name}`);
const { items: mergedPrs, stars: upstreamStars } = githubData.contributions;
for (const { repo, num, url, merged } of mergedPrs) if (url !== `https://github.com/${repo}/pull/${num}` || !Number.isFinite(Date.parse(merged)) || !Number.isInteger(upstreamStars[repo])) errors.push(`data/github.json: incomplete contribution ${repo}#${num}`);
const year = existsSync("assets/commit-maps/year.json") ? JSON.parse(readFileSync("assets/commit-maps/year.json", "utf8")) : null;
if (!year || year.days?.length !== 365 || year.days.some(([date, count]) => !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isInteger(count) || count < 0)) errors.push("assets/commit-maps/year.json: expected 365 [date, count] days");
for (const file of ["assets/commit-maps/activity-dam.svg", "assets/commit-maps/activity-snake.svg"]) if (!existsSync(file) || !readFileSync(file, "utf8").startsWith("<svg")) errors.push(`${file}: missing or not an SVG`);
const assetVersion = (file) => createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 8);
const appLoader = `<script defer src="/assets/load-app.js?v=${assetVersion("assets/load-app.js")}" data-app-version="${assetVersion("assets/app.bundle.js")}"></script>`;
const routes = Object.values(SEO.routes);
if (routes.length !== PAGE_DEFINITIONS.length * 2) errors.push(`expected ${PAGE_DEFINITIONS.length * 2} routes, found ${routes.length}`);

for (const page of PAGE_DEFINITIONS) {
  for (const locale of ["en", "zh-TW"]) {
    const route = localizedPath(page.path, locale);
    const meta = SEO.routes[route];
    if (!meta) { errors.push(`missing metadata for ${route}`); continue; }
    const file = route === "/" ? "index.html" : `${route.slice(1)}index.html`;
    if (!existsSync(file)) { errors.push(`missing generated file ${file}`); continue; }
    const html = readFileSync(file, "utf8");
    for (const error of pageScriptErrors(html, appLoader)) errors.push(`${file}: ${error}`);
    const expectedLang = locale === "en" ? "en" : "zh-Hant-TW";
    if (!html.includes(`<html lang="${expectedLang}" data-lang="${locale === "en" ? "en" : "zh"}" data-theme="light">`)) errors.push(`${file}: wrong lang`);
    if (!html.includes(`<link rel="canonical" href="${meta.canonical}">`)) errors.push(`${file}: missing canonical`);
    const preview = SEO.siteUrl + meta.ogImage;
    if (!html.includes(`<meta property="og:image" content="${preview}">`) || !html.includes(`<meta name="twitter:image" content="${preview}">`)) errors.push(`${file}: incorrect social image`);
    if (!existsSync(meta.ogImage.slice(1))) errors.push(`${file}: missing social preview file`);
    if (page.id !== "home" && page.id !== "hire" && !page.id.startsWith("article:")) {
      const slug = page.id.replace(/^case:/, "");
      const expected = `/assets/og/${slug}${locale === "en" ? "" : "-zh"}.png`;
      if (meta.ogImage !== expected) errors.push(`${file}: expected localized preview ${expected}`);
    }
    if (!html.includes(`data-page="${page.id}"`)) errors.push(`${file}: wrong page id`);
    if (page.id === "about") {
      const caption = locale === "en" ? "Ph.D. Candidate in Civil and Environmental Engineering · Lehigh University" : "Lehigh University 土木與環境工程博士候選人";
      if (!html.includes(`<figcaption>${caption}</figcaption>`)) errors.push(`${file}: inaccurate academic caption`);
    }
    if (["home", "about", "hire"].includes(page.id) && !html.includes('"jobTitle":"Ph.D. Candidate in Civil and Environmental Engineering"')) errors.push(`${file}: structured data must describe the current position`);
    if (!html.includes("<h1")) errors.push(`${file}: no h1`);
    if (!html.includes('hreflang="en"') || !html.includes('hreflang="zh-Hant-TW"')) errors.push(`${file}: incomplete hreflang`);
    if (page.id !== "home" && !html.includes('"@type":"BreadcrumbList"')) errors.push(`${file}: missing BreadcrumbList JSON-LD`);
    if (html.includes("Research view") || html.includes("Industry view")) errors.push(`${file}: old identity toggle leaked`);
  }
}

const enKeys = Object.keys(CONTENT.en.caseStudies).sort().join(",");
const zhKeys = Object.keys(CONTENT["zh-TW"].caseStudies).sort().join(",");
if (enKeys !== zhKeys) errors.push(`case-study locale mismatch: en=${enKeys}; zh=${zhKeys}`);
/* older links and redirects point at these six places on the research page, so every one must stay on it */
for (const file of ["research/index.html", "zh/research/index.html"]) {
  const html = readFileSync(file, "utf8");
  for (const id of ["human-evidence", "decision-pathways", "behavioral-simulation", "llm-evaluation", "governance-repair", "external-feedback"]) if (html.split(`id="observatory-stage-${id}"`).length !== 2) errors.push(`${file}: research step ${id} must appear exactly once`);
}
const stepIds = (locale) => CONTENT[locale].researchPage.steps.map(({ id }) => id).join();
if (stepIds("en") !== stepIds("zh-TW")) errors.push("both locales must have the same research steps");
if (routes.some(({ page }) => page === "articles" || page.startsWith("article:"))) errors.push("withdrawn generated articles must not be indexed");
for (const file of ["index.html", "zh/index.html"]) {
  const html = readFileSync(file, "utf8");
  const locale = file === "index.html" ? "en" : "zh-TW";
  const actions = html.match(/<div class="btns hero-actions">([\s\S]*?)<\/div>/)?.[1] ?? "";
  const workHref = localizedPath("/work/", locale);
  if (!actions.includes(`href="${workHref}"`)) errors.push(`${file}: homepage hero needs a localized Selected Work link`);
  const [academicHref, resumeHref] = expectedCvFiles(locale);
  if (!actions.includes(`href="${academicHref}"`)) errors.push(`${file}: missing localized academic CV in hero`);
  const guide = "awesome-agentic-ai-zh";
  const heroStars = html.match(/<a class="hero-stars"[\s\S]*?<\/a>/)?.[0] ?? "";
  const stars = githubData.repositories[guide].stars.toLocaleString("en-US");
  if (!heroStars.includes(`href="https://github.com/WenyuChiou/${guide}"`) || !heroStars.includes(`<strong>${stars}</strong>`)) errors.push(`${file}: missing homepage star count with source`);
  if (!actions.includes(`href="${resumeHref}"`) || !existsSync(resumeHref.slice(1))) errors.push(`${file}: homepage hero needs the recruiter résumé PDF`);
  for (const record of researchWorks.filter(({ card }) => card)) {
    const start = html.indexOf(`<article id="${record.id}"`);
    if (start === -1) {
      errors.push(`${file}: missing work card ${record.id}`);
      continue;
    }
    const card = html.slice(start, html.indexOf("</article>", start));
    for (const { href } of record.links.filter(({ onCard }) => onCard)) {
      if (!card.includes(`href="${renderedWorkHref(href, locale)}"`)) errors.push(`${file}: missing ${href} on work card ${record.id}`);
    }
  }
  const prTotal = [...html.matchAll(/class="tl5 ptile\b[^"]*"[\s\S]*?class="pn"><b>(\d+)<\/b>/g)].reduce((sum, match) => sum + Number(match[1]), 0);
  if (prTotal !== mergedPrs.length) errors.push(`${file}: contribution tiles add up to ${prTotal}, not ${mergedPrs.length} merged pull requests`);
  const tileNames = [...html.matchAll(/class="tl5 tile[^"]*" data-r="([^"]+)"/g)].map((match) => match[1]);
  if (tileNames.toSorted().join() !== HOME_REPOS.toSorted().join()) errors.push(`${file}: unexpected homepage open-source highlights`);
  if (!html.includes(`href="${localizedPath("/work/#open-source", locale)}"`)) errors.push(`${file}: missing full open-source list link`);
  const listedConferences = [...html.matchAll(/data-conference="([^"]+)"/g)].map((match) => match[1]);
  checkResearchDownloads(file, html, true);
  if (listedConferences.join() !== conferenceOrder.join()) errors.push(`${file}: presentations must appear once, newest first`);
  const experienceCv = html.match(/<div class="cvd">[\s\S]*?<div class="btns">([\s\S]*?)<\/div>/)?.[1] ?? "";
  const contactCv = html.match(/<div class="btns contact-cv">([\s\S]*?)<\/div>/)?.[1] ?? "";
  checkCvChoices(file, "experience", experienceCv, locale);
  checkCvChoices(file, "contact", contactCv, locale);
  const visibleCopy = html.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").toLowerCase();
  if (["937 ", "52,141", "50 runs per", "50 次模擬"].some((value) => visibleCopy.includes(value.toLowerCase()))) errors.push(`${file}: research scale leaked onto homepage`);
  for (const id of ["research", "cv", "projects", "activity", "contact", "act5", "main"]) if (!html.includes(` id="${id}"`)) errors.push(`${file}: missing homepage section ${id}`);
  /* the page's Content-Security-Policy blocks inline styles and inline scripts other than the hashed ones */
  if (/\sstyle="/.test(html)) errors.push(`${file}: inline style attribute on the homepage`);
  if (html.includes(file === "index.html" ? '<span class="zh">' : '<span class="en">')) errors.push(`${file}: the other language leaked onto the page`);
  if (/WAGF/i.test(visibleCopy)) errors.push(`${file}: unreleased project named on the homepage`);
  for (const asset of ["assets/home/home.css", "assets/home/home.js"]) {
    if (!existsSync(asset)) { errors.push(`missing ${asset}`); continue; }
    if (!html.includes(`/${asset}?v=${assetVersion(asset)}"`)) errors.push(`${file}: ${asset} is stale or not linked; run npm run build`);
  }
  for (const [name, repo] of Object.entries(githubData.repositories)) if (HOME_REPOS.includes(name) && !html.includes(`<b>${repo.stars.toLocaleString("en-US")}</b>`)) errors.push(`${file}: star count for ${name} does not match data/github.json`);
  /* the daily job rewrites year.json without rebuilding the pages, so the page's own copy may be older; it still has to be a full year */
  const builtDays = html.match(/data-days='([^']+)'/)?.[1];
  let days = null; try { days = JSON.parse(builtDays); } catch { /* reported below */ }
  if (!Array.isArray(days) || days.length !== 365 || days.some(([date, count]) => !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isInteger(count) || count < 0)) errors.push(`${file}: the homepage's built-in commit data is not 365 valid days`);
  else if (year && days.at(-1)[0] > year.days.at(-1)[0]) errors.push(`${file}: the homepage's commit data is newer than assets/commit-maps/year.json`);
  if (!/connect-src [^;]*https:\/\/raw\.githubusercontent\.com\/WenyuChiou\/wenyuchiou\.github\.io\/standalone-portfolio\/assets\/commit-maps\/year\.json[ ;]/.test(html)) errors.push(`${file}: the homepage policy does not allow reading the daily commit data`);
}
for (const file of ["publications/index.html", "zh/publications/index.html"]) {
  const html = readFileSync(file, "utf8");
  const locale = file.startsWith("zh/") ? "zh-TW" : "en";
  checkResearchDownloads(file, html, false);
  const seminars = html.match(/<section [^>]*id="seminars"[^>]*>[\s\S]*?<\/section>/)?.[0] || "";
  for (const { id, group } of conferences) {
    const selector = `data-work="${id}"`;
    if (html.split(selector).length !== 2 || seminars.includes(selector) !== (group === "seminars")) {
      errors.push(`${file}: ${id} must appear once in its own presentation group`);
    }
  }
  for (const record of researchWorks) {
    const start = html.indexOf(`data-work="${record.id}"`);
    if (start === -1) {
      errors.push(`${file}: missing research record ${record.id}`);
      continue;
    }
    const entry = html.slice(start, html.indexOf("</li>", start));
    for (const { href } of record.links) {
      if (!entry.includes(`href="${renderedWorkHref(href, locale)}"`)) errors.push(`${file}: missing ${href} on research record ${record.id}`);
    }
  }
}

for (const file of ["work/index.html", "zh/work/index.html"]) {
  const html = readFileSync(file, "utf8");
  const repositories = [...html.matchAll(/data-repo-key="([^"]+)"/g)].map((match) => match[1]);
  if (repositories.sort().join() !== ALL_REPOS.toSorted().join()) errors.push(`${file}: the open-source list must cover all tracked repositories`);
}

const recruiterFiles = ["hire/index.html", "zh/hire/index.html"];
for (const prefix of ["", "zh/"]) {
  for (const page of ["about", "work"]) {
    const file = `${prefix}${page}/index.html`;
    const html = readFileSync(file, "utf8");
    const list = html.match(/<ul class="document-list">([\s\S]*?)<\/ul>/)?.[1] ?? "";
    checkCvChoices(file, "documents", list, prefix ? "zh-TW" : "en");
    if (page === "work") {
      const date = html.indexOf(`<time dateTime="${githubData.checkedAt}">${githubData.checkedAt.slice(0, 10)}</time>`);
      if (date < 0 || date > html.indexOf('class="repo-list"')) errors.push(`${file}: show the snapshot date before the repository counts`);
    }
  }
}
for (const file of recruiterFiles) {
  const html = readFileSync(file, "utf8");
  const locale = file.startsWith("zh/") ? "zh-TW" : "en";
  const actions = html.match(/<div class="hire-hero-actions">([\s\S]*?)<\/div>/)?.[1] ?? "";
  const { contact } = CONTENT[locale];
  const [, resumeHref] = expectedCvFiles(locale);
  for (const href of [resumeHref, `mailto:${contact.email}`, "#selected-projects"]) {
    if (!actions.includes(`href="${href}"`)) errors.push(`${file}: missing hire header link ${href}`);
  }
  const contactActions = html.match(/<div class="hire-contact-actions">([\s\S]*?)<\/div>/)?.[1] ?? "";
  if (!contactActions.includes(`href="${resumeHref}"`)) {
    errors.push(`${file}: recruiter contact must use the industry résumé in the page language`);
  }
  const projects = html.match(/<div class="hire-projects">([\s\S]*?)<\/div>/)?.[1] ?? "";
  if ((projects.match(/<article /g)?.length ?? 0) !== 3 || !projects.includes(localizedPath("/#household-spending", locale))) errors.push(`${file}: expected three selected projects including the household-spending case`);
  for (const marker of ["hire-role-title", "hire-own-title", "hire-evidence-title", "hire-fit-title", "hire-availability-title", "hire-contact-title"]) if (!html.includes(marker)) errors.push(`${file}: missing recruiter section ${marker}`);
  if (!html.includes('"@type":"WebPage"') || !html.includes('"@id":"https://wenyuchiou.github.io/#wenyu-chiou"')) errors.push(`${file}: recruiter identity JSON-LD is incomplete`);
  if (!html.includes('/assets/og/recruiter-brief.png')) errors.push(`${file}: missing recruiter social preview`);
  const own = html.match(/<ol class="hire-ownership">([\s\S]*?)<\/ol>/)?.[1] ?? "";
  for (const href of ["/work/human-grounded-llm-evaluation/", "/research/#observatory-stage-governance-repair", "/work/floodabm/"]) if (!own.includes(`href="${localizedPath(href, locale)}"`)) errors.push(`${file}: each thing Wenyu can do needs its evidence link (${href})`);
  if (/fit-explorer|data-fit-/.test(html)) errors.push(`${file}: the removed job match is back`);
  if (/LangChain\b/.test(html)) errors.push(`${file}: a skill that is not on the industry résumé`);
}
for (const marker of ["Model Context Protocol (MCP)", "Retrieval-Augmented Generation (RAG)", "Agent Skills", "OpenAI Codex", "Claude Code", "MATLAB", "Structural Equation Modeling (SEM)", "Agent-Based Modeling (ABM)", "Hydrological Modeling"]) if (!readFileSync("hire/index.html", "utf8").includes(marker)) errors.push(`hire/index.html: missing verified technical term ${marker}`);
for (const marker of ["Model Context Protocol, MCP", "Retrieval-Augmented Generation, RAG", "Agent Skills", "OpenAI Codex", "Claude Code", "MATLAB", "Structural Equation Modeling, SEM", "Agent-Based Modeling, ABM", "Hydrological Modeling"]) if (!readFileSync("zh/hire/index.html", "utf8").includes(marker)) errors.push(`zh/hire/index.html: missing verified technical term ${marker}`);
if (!existsSync("assets/og/recruiter-brief.png")) errors.push("missing recruiter social preview asset");
for (const file of ["about/index.html", "zh/about/index.html"]) {
  const html = readFileSync(file, "utf8");
  if (!html.includes('"@type":"ProfilePage"') || !html.includes('"@id":"https://wenyuchiou.github.io/#wenyu-chiou"')) errors.push(`${file}: ProfilePage identity JSON-LD is incomplete`);
}
for (const route of routes.filter(({ page }) => page.startsWith("article:"))) {
  const file = `${route.path.slice(1)}index.html`;
  const html = readFileSync(file, "utf8");
  if (!html.includes('"@type":"TechArticle"')) errors.push(`${file}: missing TechArticle JSON-LD`);
  if (!existsSync(route.ogImage.slice(1))) errors.push(`${file}: missing article social preview ${route.ogImage}`);
  if (!html.includes('class="article-byline"') || !html.includes('href="/about/"') && !html.includes('href="/zh/about/"')) errors.push(`${file}: missing visible author byline`);
}

const sitemap = existsSync("sitemap.xml") ? readFileSync("sitemap.xml", "utf8") : "";
for (const route of routes) {
  if (!sitemap.includes(`<loc>${route.canonical}</loc>`)) errors.push(`sitemap missing ${route.canonical}`);
  if (!sitemap.includes(`<lastmod>${route.lastModified}</lastmod>`)) errors.push(`sitemap missing lastmod for ${route.canonical}`);
}

if (errors.length) {
  console.error(`verify-site: ${errors.length} error(s)`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}
console.log(`verify-site: ${routes.length} routes, locale parity, metadata, sitemap, and h1 checks passed`);
