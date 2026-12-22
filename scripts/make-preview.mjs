#!/usr/bin/env node
/* Makes one preview picture and records it in data/previews.json.
   A PDF gives its first page, with a poster's wide empty margin cut. A tool's picture becomes a 16:9 card;
   a picture for a page of this site keeps its shape.
   PDFs need Poppler's pdftoppm on PATH (not a build dependency: previews are committed).
   Usage: node scripts/make-preview.mjs <file.pdf|picture> <key> <name> [en|zh]
     key   the link the preview belongs to (/assets/poster.pdf) or a repository name (research-hub)
     name  the file name in assets/previews, without .webp
     en|zh only when the picture differs by language */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const [source, key, name, language] = process.argv.slice(2);
if (!source || !key || !/^[a-z0-9-]+$/i.test(name ?? "") || (language && !["en", "zh"].includes(language))) {
  console.error("usage: make-preview.mjs <file.pdf|picture> <key> <name> [en|zh]");
  process.exit(2);
}
const WIDTH = 800, CARD = { width: 960, height: 540 }, TABLE = "data/previews.json";
const file = `assets/previews/${name}${language === "zh" ? "-zh" : ""}.webp`;
let picture;
if (/\.pdf$/i.test(source)) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "preview-")), stem = path.join(dir, "page");
  execFileSync("pdftoppm", ["-f", "1", "-l", "1", "-singlefile", "-png", "-scale-to-x", String(WIDTH * 2), "-scale-to-y", "-1", source, stem], { stdio: "inherit" });
  const page = sharp(`${stem}.png`), { width, height } = await page.metadata();
  /* a paper and a 16:9 slide keep their page as it is; only a poster gets one thin, even margin */
  const poster = width > height * 0.95 && width < height * 1.7;
  const body = poster ? await sharp(await page.trim({ background: "#ffffff", threshold: 12 }).toBuffer()).extend({ top: 28, bottom: 28, left: 28, right: 28, background: "#ffffff" }).toBuffer() : await page.toBuffer();
  picture = sharp(body).resize({ width: WIDTH });
  fs.rmSync(dir, { recursive: true, force: true });
} else if (key.startsWith("/")) {
  picture = sharp(source).resize({ width: WIDTH });
} else {
  const image = sharp(source).flatten({ background: "#ffffff" }), { width, height } = await image.metadata();
  const { data } = await image.clone().extract({ left: 4, top: 4, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  /* taller than 16:9 is a screenshot, so keep its top; anything else keeps its whole width on its own background */
  const fit = width / height < 1.7 ? { fit: "cover", position: "top" } : { fit: "contain", background: { r: data[0], g: data[1], b: data[2] } };
  picture = image.resize({ ...CARD, ...fit });
}
fs.mkdirSync("assets/previews", { recursive: true });
const info = await picture.webp({ quality: 80 }).toFile(file);
const table = fs.existsSync(TABLE) ? JSON.parse(fs.readFileSync(TABLE, "utf8")) : {};
const entry = { src: `/${file}`, width: info.width, height: info.height };
if (language) table[key] = { ...(table[key]?.src ? {} : table[key]), [language]: entry }; else table[key] = entry;
fs.writeFileSync(TABLE, JSON.stringify(table, null, 2) + "\n");
console.log(`${file}: ${info.width}x${info.height}, ${info.size} bytes`);
