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

module.exports = { workLinkKind, isLocalPdf, pdfOutline };
