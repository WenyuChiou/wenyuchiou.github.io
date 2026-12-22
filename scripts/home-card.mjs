// Run with node scripts/home-card.mjs (needs CHROME_PATH) when the homepage headline, colours or valley figure change.
// Writes the homepage share image, assets/og-card.png.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import puppeteer from "puppeteer-core";

const { valley, VALLEY_CSS } = createRequire(import.meta.url)("../home/lib.cjs");
const font = (file) => `url(data:font/woff2;base64,${readFileSync(new URL(`../assets/fonts/${file}`, import.meta.url), "base64")}) format("woff2")`;
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Display;src:${font("bricolage-grotesque-latin-wght-normal.woff2")};font-weight:200 800}
@font-face{font-family:Mono;src:${font("geist-mono-latin-wght-normal.woff2")};font-weight:100 900}
*{margin:0;box-sizing:border-box}
body{position:relative;width:1200px;height:630px;overflow:hidden;color:#2b342d;font-family:Display,sans-serif;background:radial-gradient(75% 95% at 88% 0,#d3e4d3,transparent 75%),#faf6ee}
svg{position:absolute;right:0;bottom:0;width:688px;height:494px;-webkit-mask:linear-gradient(90deg,transparent,#000 30%)}
h1{position:absolute;left:72px;top:122px;font-size:118px;font-weight:650;line-height:1;letter-spacing:-.045em}h1 span{color:#2f6b52}
p{position:absolute;left:72px;top:276px;font-size:35px;font-weight:520;line-height:1.3;letter-spacing:-.02em}
b{position:absolute;left:72px;top:492px;padding:17px 34px;border-radius:40px;background:#2f6b52;color:#fffaf0;font:560 25px/1.2 Mono,monospace}
${VALLEY_CSS}
.valley *{animation:none!important}.valley .rain,.valley .ask{display:none}.valley .hs:not(.up) .stilt{display:none}.valley .hs.up .bd{transform:translateY(-62px)}.valley .wtr{transform:translateY(-92px)}
</style><svg class="valley" viewBox="0 0 640 460">${valley("c")}</svg><h1>Wenyu <span>Chiou</span></h1><p>I study how people decide under flood risk,<br>using surveys, simulation and LLM agents.</p><b>wenyuchiou.github.io</b>`;

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  writeFileSync(new URL("../assets/og-card.png", import.meta.url), await page.screenshot({ type: "png" }));
} finally {
  await browser.close();
}
