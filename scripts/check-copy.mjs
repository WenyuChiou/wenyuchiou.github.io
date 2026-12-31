#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { SEO } from "../seo.js";
import { CONTENT } from "../content.js";

const strict = process.argv.includes("--strict");
const requirePdfs = process.argv.includes("--require-pdfs");
const sourceFiles = ["features/provenance/copy.js", "features/provenance/workbench.jsx", "editorial-content.js", "portfolio-guide-data.js", "content.en.js", "content.zh-TW.js", "seo.js", "app.jsx", "template.html", "cv/academic.html", "cv/resume.html", "cv/academic.zh-TW.html", "cv/resume.zh-TW.html"];
const routeFiles = Object.keys(SEO.routes).map((route) => route === "/" ? "index.html" : `${route.slice(1)}index.html`);
const files = [...sourceFiles, ...routeFiles];
const publicInfrastructureHosts = ["wenyu-portfolio-navigator.wenyuchiou12.workers.dev"];
// A paper's own title and the address of its code are quoted as they are; the site's own wording is still checked.
const quoted = [
  "Evaluating How Well Large Language Models Reproduce Within-Person Symptom Fluctuations in a Longitudinal Survey",
  "https://github.com/WenyuChiou/typ-longitudinal-llm-reproduction",
];
const banned = [
  { name: "human-comparison-reproduce", pattern: /\breproduc(?:e|es|ed|ing|tion)\b/giu },
  { name: "human-substitute", pattern: /stand in for real people|human[- ]equivalent|validated human substitute/giu },
  { name: "absolute-trust", pattern: /\b(?:safe|trustworthy|production-ready) agents?\b/giu },
  { name: "inflated-ai-copy", pattern: /\b(?:redefining|revolutionizing|at the forefront|unlocking|cutting-edge)\b/giu },
  { name: "stale-year", pattern: /expected 2028|expected 2027(?![^\n]{0,20}December)|May 2027/giu },
  { name: "stale-scale", pattern: /\b5K\+|700\+ forks|6\.1K\+/giu },
  { name: "withdrawn-cpt", pattern: /\bCPT\b|Curricular Practical Training/giu },
  { name: "private-email", pattern: /wenyuchiou12/giu },
  { name: "phone-number", pattern: /\(\d{3}\)\s*\d{3}[-.\s]\d{4}|\+1[-.\s]?\d{3}[-.\s]\d{3}[-.\s]\d{4}/gu },
  { name: "placeholder", pattern: /\[CONFIRM|\{\{[A-Z_]+\}\}/gu },
];

const failures = [];
for (const file of ["content.en.js", "content.zh-TW.js", "navigator-data.js", ...routeFiles]) {
  if (/\bCPT\b/iu.test(readFileSync(file, "utf8"))) failures.push(`${file}: withdrawn CPT claim remains in public copy`);
}
for (const file of files) {
  if (!existsSync(file)) {
    failures.push(`${file}: missing`);
    continue;
  }
  const text = quoted.reduce((value, words) => value.replaceAll(words, ""), readFileSync(file, "utf8"));
  for (const rule of banned) {
    if (file === "template.html" && rule.name === "placeholder") continue;
    const checkedText = rule.name === "private-email"
      ? publicInfrastructureHosts.reduce((value, host) => value.replaceAll(host, ""), text)
      : text;
    rule.pattern.lastIndex = 0;
    for (const match of checkedText.matchAll(rule.pattern)) failures.push(`${file}: ${rule.name}: ${match[0]}`);
  }
  const emails = [...text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)].map((match) => match[0]);
  for (const email of emails) if (email.toLowerCase() !== "wec324@lehigh.edu") failures.push(`${file}: noncanonical email ${email}`);
}

const english = readFileSync("content.en.js", "utf8");
for (const required of ["937", "52,141", "50 stochastic runs per scenario"]) {
  if (!english.includes(required)) failures.push(`content.en.js: missing canonical evidence string: ${required}`);
}
if (!readFileSync("home/experience.cjs", "utf8").includes("Expected December 2027.")) failures.push("home/experience.cjs: missing the expected graduation date");

for (const [locale, content] of Object.entries(CONTENT)) {
  const homepageIntroduction = JSON.stringify({
    hero: content.hero,
    expertise: content.expertise,
    flagship: content.flagship,
    research: content.researchPage,
  });
  for (const metric of ["937", "52,141", "50 stochastic runs per scenario", "每情境 50 次模擬"]) {
    if (homepageIntroduction.includes(metric)) failures.push(`${locale}: homepage introduction contains research-scale metric: ${metric}`);
  }
}

const homepageScalePatterns = [
  { name: "937", pattern: /\b937\b/gu },
  { name: "52,141", pattern: /52(?:,)?141/gu },
  { name: "50 runs", pattern: /\b50\s+(?:stochastic\s+)?(?:runs?|realizations?)\b/giu },
  { name: "50 次模擬", pattern: /(?:每(?:個)?情境\s*)?50\s*次(?:隨機)?(?:模擬|實現)/gu },
];
for (const file of ["index.html", "zh/index.html"]) {
  // Only the linked FLOODABM figures may carry the two different sample sizes.
  const text = readFileSync(file, "utf8")
    .replace(/<a href="\/(?:zh\/)?work\/floodabm\/"><strong>(937|52,141)<\/strong>/g, " ")
    .replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ");
  for (const rule of homepageScalePatterns) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(text)) failures.push(`${file}: homepage contains research-scale metric: ${rule.name}`);
  }
}

const pdfFiles = [
  "assets/Wenyu_Chiou_Industry_Resume_EN.pdf",
  "assets/Wenyu_Chiou_Industry_Resume_zh-TW.pdf",
  "assets/Wenyu_Chiou_Academic_CV_EN.pdf",
  "assets/Wenyu_Chiou_Academic_CV_zh-TW.pdf",
  "assets/Wenyu_Chiou_Academic_CV.pdf",
  "assets/Wenyu_Chiou_AI_Research_Resume.pdf",
];
for (const file of pdfFiles) {
  if (!existsSync(file) && requirePdfs) failures.push(`${file}: missing`);
}
const englishCv = "assets/Wenyu_Chiou_Academic_CV_EN.pdf";
const aboutCv = "assets/Wenyu_Chiou_Academic_CV.pdf";
if (existsSync(englishCv) && existsSync(aboutCv) && !readFileSync(englishCv).equals(readFileSync(aboutCv))) {
  failures.push("The home and About links serve different English academic CVs. Rebuild with npm run pdf.");
}
const industryResume = "assets/Wenyu_Chiou_Industry_Resume_EN.pdf";
const olderResume = "assets/Wenyu_Chiou_AI_Research_Resume.pdf";
if (existsSync(industryResume) && existsSync(olderResume) && !readFileSync(industryResume).equals(readFileSync(olderResume))) {
  failures.push("The older research résumé address must open the current industry résumé. Rebuild with npm run pdf.");
}
const pdfTool = spawnSync("pdftotext", ["-v"], { encoding: "utf8" });
if (!pdfTool.error) {
  for (const file of pdfFiles) {
    if (!existsSync(file)) {
      if (!requirePdfs) console.warn(`check-copy: ${file} not generated yet; PDF scan deferred`);
      continue;
    }
    const result = spawnSync("pdftotext", [file, "-"], { encoding: "utf8" });
    if (result.status !== 0) failures.push(`${file}: pdftotext failed`);
    else {
      for (const rule of banned.filter(({ name }) => name !== "placeholder")) {
        rule.pattern.lastIndex = 0;
        const match = rule.pattern.exec(result.stdout);
        if (match) failures.push(`${file}: ${rule.name}: ${match[0]}`);
      }
    }
  }
} else {
  console.warn("check-copy: pdftotext unavailable; PDF text scan skipped");
}

if (failures.length) {
  console.error(`check-copy: ${failures.length} violation(s)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  if (strict) process.exit(1);
} else console.log(`check-copy: 0 violations across ${files.length} text surfaces and ${pdfFiles.length} PDFs`);
