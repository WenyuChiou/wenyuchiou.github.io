import { createHash } from "node:crypto";

// The site emits a single CSP meta tag. Browsers use the first occurrence of
// each directive, and script-src-elem takes precedence for script elements.
export function pageScriptErrors(html, expectedLoader) {
  const errors = [];
  if (!html.includes(expectedLoader)) errors.push("missing or stale app loader or bundle version");
  const policy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i)?.[1] ?? "";
  const directives = policy.split(";").map((rule) => rule.trim().split(/\s+/));
  const sources = ["script-src-elem", "script-src", "default-src"]
    .map((name) => directives.find(([directive]) => directive === name))
    .find(Boolean)?.slice(1) ?? [];
  if (!sources.includes("'self'") || sources.includes("'strict-dynamic'")) {
    errors.push("the script policy must allow the same-origin app loader and bundle");
  }
  for (const [, attributes, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc=|type="application\/ld\+json"/i.test(attributes)) continue;
    const hash = createHash("sha256").update(body.replace(/\r\n?/g, "\n")).digest("base64");
    if (!sources.includes(`'sha256-${hash}'`)) errors.push("CSP blocks an inline script");
  }
  return errors;
}
