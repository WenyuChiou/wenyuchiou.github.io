/* Tiles whose area follows a number. Rows of flex tiles: inside a row the width follows sqrt(value),
   and each row's height follows the row's total, so every tile's area is proportional to sqrt(value). */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => { const [r, g, b] = hex(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/* tiles: [background, ink, soft ink]. TOP is the largest project, TINTS the ones under it, TILE a pull-request tile */
const TILE = ["#fffdf8", "#2b342d", "#5c665c"];
const TOP = ["#f4d78f", "#33290c", "#665525"];
const TINTS = [["#dfe9d8", "#24432f", "#4b6250"], ["#f7e2cd", "#5b2a14", "#75543f"], ["#e6e0f2", "#3b3162", "#5d5480"]];
/* items: [{v, ...}] ; rows: how many tiles per row from the largest down (the last row takes the rest) ; total: summed row heights in px */
const layout = (items, rows, total) => { const sorted = items.slice().sort((a, b) => b.v - a.v).map((x) => ({ ...x, w: Math.sqrt(x.v) })), max = sorted[0].v, out = []; let k = 0;
  for (const cnt of rows) { if (k >= sorted.length) break; const part = sorted.slice(k, k + cnt); k += cnt; out.push({ items: part, sum: part.reduce((a, x) => a + x.w, 0) }); }
  const all = out.reduce((a, r) => a + r.sum, 0); out.forEach((r) => { r.h = Math.round(total * r.sum / all); r.items.forEach((x) => { x.u = Math.sqrt(x.v / max); x.share = x.w / r.sum; }); });
  return { rows: out, max }; };
module.exports = { layout, TILE, TOP, TINTS, ratio };
