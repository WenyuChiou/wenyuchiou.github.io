import assert from "node:assert/strict";
import test from "node:test";
import { pageScriptErrors } from "./page-scripts.mjs";

const loader = '<script defer src="/assets/load-app.js?v=1234" data-app-version="5678"></script>';
const page = (policy) => `<meta http-equiv="Content-Security-Policy" content="${policy}">${loader}`;

test("a same-origin loader and bundle need an effective same-origin script policy", () => {
  assert.deepEqual(pageScriptErrors(page("default-src 'self'; script-src 'self'"), loader), []);
  for (const policy of ["default-src 'self'; script-src 'none'", "script-src 'self'; script-src-elem 'none'"]) {
    assert.match(pageScriptErrors(page(policy), loader).join(" "), /same-origin/);
  }
});

test("a stale bundle version or an unapproved inline script fails the release check", () => {
  const html = page("script-src 'self'");
  assert.match(pageScriptErrors(html.replace("5678", "0000"), loader).join(" "), /stale/);
  assert.match(pageScriptErrors(html + "<script>void 0</script>", loader).join(" "), /inline/);
});
