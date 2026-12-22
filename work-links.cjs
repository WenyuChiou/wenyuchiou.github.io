const previews = require("./data/previews.json");

const pdfOutline = "M5 2.5h9l5 5v14H5zM14 2.5v5h5";

function workLinkKind({ href, kind }) {
  if (kind) return kind;
  if (/^https:\/\/github\.com\//i.test(href)) return "github";
  if (/\.pdf(?:[?#]|$)/i.test(href)) return "pdf";
  return "text";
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

module.exports = { workLinkKind, isLocalPdf, pdfOutline, previewOf, recordPreview };
