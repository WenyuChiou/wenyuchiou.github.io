const previews = require("./data/previews.json");

function workLinkKind({ href, kind }) {
  if (kind) return kind;
  if (/^https:\/\/github\.com\//i.test(href)) return "github";
  if (/\.pdf(?:[?#]|$)/i.test(href)) return "pdf";
  return "text";
}

/* The short text on a file or repository button, worked out from its full name. */
const PDF_WORDS = [[/poster|海報/i, "Poster PDF", "海報 PDF"], [/slides|seminar|簡報|演講/i, "Slides PDF", "簡報 PDF"], [/paper|publisher|article|論文|出版商|期刊/i, "Paper PDF", "論文 PDF"]];
function buttonWord(kind, label, locale) {
  if (kind === "github") return "GitHub";
  const [, en, zh] = PDF_WORDS.find(([pattern]) => pattern.test(label)) ?? [null, "PDF", "PDF"];
  return locale === "zh-TW" ? zh : en;
}

function isLocalPdf(href) {
  return href.startsWith("/assets/") && workLinkKind({ href }) === "pdf";
}

/* The picture made for a link or a repository by scripts/make-preview.mjs, in the page's language when there are two. */
function previewOf(key, locale) {
  const found = previews[key];
  return found?.src ? found : found?.[locale === "zh-TW" ? "zh" : "en"];
}

/* A record shows the picture of its first link that has one. */
function recordPreview(links, locale) {
  const link = links.find(({ href }) => previewOf(href, locale));
  return link && { ...previewOf(link.href, locale), href: link.href, isPdf: workLinkKind(link) === "pdf" };
}

module.exports = { workLinkKind, buttonWord, isLocalPdf, previewOf, recordPreview };
