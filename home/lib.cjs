/* Shared pieces for the homepage generator: the valley figure and the generated classes. Pure string builders. */

const { icon, bi } = require("./icons.cjs");

/* valley figure, 640x460 coordinate space */
const GP = [[0, 296], [70, 298], [170, 304], [280, 318], [380, 338], [470, 366], [545, 406], [585, 432], [640, 436]];
const seg = (a, b) => `C${(a[0] + b[0]) / 2} ${a[1]} ${(a[0] + b[0]) / 2} ${b[1]} ${b[0]} ${b[1]}`;
const gTop = GP.map((p, i) => (i ? seg(GP[i - 1], p) : `M${p[0]} ${p[1]}`)).join("");
const gBack = GP.slice().reverse().map((p, i, a) => (i ? seg(a[i - 1], p) : "")).join("");
const HS = [[70, 298, "wait"], [170, 304, "wait"], [280, 318, "wait"], [380, 338, "ins"], [470, 366, "up"]];
const GL = {
  ask: `<rect x="-5" y="-6" width="10" height="12" rx="2"/><path d="M-2 -2h4M-2 2h4"/>`,
  up: `<path d="M0 6V-6M-5 -1l5-5 5 5"/>`,
  ins: `<path d="M0 -7l6 2v4c0 4-3 6-6 8-3-2-6-4-6-8v-4z"/>`,
  wait: `<path d="M-4 0h8"/>`,
};
let wv = "M-160 0q20 -7 40 0"; for (let i = 1; i < 24; i++) wv += "t40 0"; wv += "V220H-160Z";
const water = (cls) => `<g class="wtr ${cls}"><g transform="translate(0 440)"><path class="wave" d="${wv}"/></g></g>`;
const house = ([x, gy, k], i) => `<g class="hs ${k}" data-g="${gy}" transform="translate(${x} ${gy})"><path class="stilt" d="M-12 0V-62M12 0V-62"/><g class="bd"><rect class="chim" x="8.5" y="-43" width="6" height="14" rx="1.5"/><rect class="wall" x="-17" y="-26" width="34" height="26" rx="2.5"/><path class="shd" d="M7 -26H17V-2.5A2.5 2.5 0 0 1 14.5 0H7ZM-17 -25H17V-21H-17Z"/><path class="roof" d="M-20.5 -25.5L0 -43.5 20.5 -25.5Z"/><path class="shd" d="M0 -43.5L20.5 -25.5H7Z"/><path class="door" d="M-12 0V-11.5A4.5 4.5 0 0 1 -3 -11.5V0Z"/><rect class="win" x="2.5" y="-17" width="9.5" height="9.5" rx="1.8"/><path class="bar" d="M7.25 -17V-7.5M2.5 -12.25H12"/><g transform="translate(0 -66)"><g class="bg ask" style="--d:${i}"><circle r="12"/>${GL.ask}</g><g class="bg dec ${k}" style="--d:${i}"><circle r="12"/>${GL[k]}</g></g></g></g>`;
const rain = Array.from({ length: 18 }, (_, i) => { const x = 24 + i * 36, y = 40 + ((i * 53) % 150); return `<line x1="${x}" y1="${y}" x2="${x - 6}" y2="${y + 16}" style="animation-delay:${((i * 0.137) % 0.7).toFixed(2)}s"/>`; }).join("");
const rings = (cx, cy) => Array.from({ length: 6 }, (_, j) => `<ellipse class="cn" cx="${cx}" cy="${cy}" rx="${60 + j * 44}" ry="${34 + j * 26}" transform="rotate(-14 ${cx} ${cy})"/>`).join("");

const VALLEY_CSS = `.valley .hill{fill:#8fb389;opacity:.3}.valley .cn{fill:none;stroke:#2f6b52;opacity:.09}
.valley .gr{stroke:#6d8f5c;stroke-opacity:.7;stroke-width:1.5}
.valley .wave{fill:#6fb3a8;animation:wave 7s linear infinite}.valley .wtr.fr .wave{fill:#8fcabf;opacity:.5}
.valley .stilt{fill:none;stroke:#8b7550;stroke-width:3;stroke-linecap:round}
.valley .wall{fill:#fffaf0}.valley .roof{fill:#3d7a60;stroke:#3d7a60;stroke-width:3.5;stroke-linejoin:round}.valley .door{fill:#2b342d}.valley .chim{fill:#b4532d}.valley .shd{fill:#2b342d;opacity:.13}.valley .win{fill:#7cb5a9}.valley .bar{fill:none;stroke:#fffaf0;stroke-width:1.1}
.valley .bg circle{fill:#fffdf8;stroke:#2f6b52;stroke-width:1.5}
.valley .bg path,.valley .bg rect{fill:none;stroke:#2b342d;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.valley .bg.ins circle{stroke:#c98a1e}.valley .bg.up circle{stroke:#2f6b52}
.valley .hs.wet .wall{fill:#e8835c}.valley .hs.wet.cov .wall{fill:#f0bf4c}
.valley .rain line{stroke:#5a9d92;stroke-width:1.6;stroke-linecap:round;animation:fall .7s linear infinite}
@keyframes wave{to{transform:translateX(-160px)}}
@keyframes fall{from{transform:translate(8px,-24px);opacity:0}30%{opacity:.8}to{transform:translate(-10px,44px);opacity:0}}`;

const valley = (id = "v") => `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c48d"/><stop offset="1" stop-color="#7ba06f"/></linearGradient><clipPath id="${id}c"><path d="M0 0H640V436${gBack}Z"/></clipPath></defs>
<g class="valley-in">${rings(470, 150)}<path class="hill" d="M0 262C90 210 170 236 250 216S410 150 510 200 600 186 640 174V460H0Z"/><path class="hill" d="M0 284C120 262 200 286 320 262S520 250 640 236V460H0Z"/>
${water("bk")}<path class="gr" d="${gTop}V460H0Z" fill="url(#${id}g)"/>
${HS.map(house).join("")}
<g clip-path="url(#${id}c)">${water("fr")}</g><g class="rain">${rain}</g></g>`;

/* The page's Content-Security-Policy forbids inline style attributes, so every style="…" the generator writes
   becomes a generated class. The declarations get !important to keep the precedence an inline style had. */
function extractStyles(html, map = new Map()) {
  const out = html.replace(/<([a-zA-Z][\w:-]*)((?:\s+[^\s=<>"']+(?:="[^"]*")?)*)\s*(\/?)>/g, (tag, name, attrs, close) => {
    const m = / style="([^"]*)"/.exec(attrs);
    if (!m) return tag;
    const decl = m[1].trim().replace(/;$/, "");
    if (!map.has(decl)) map.set(decl, "hx" + map.size.toString(36));
    const cls = map.get(decl), rest = attrs.replace(m[0], "");
    return `<${name}${/ class="/.test(rest) ? rest.replace(/ class="([^"]*)"/, (_, c) => ` class="${c} ${cls}"`) : ` class="${cls}"${rest}`}${close ? "/" : ""}>`;
  });
  if (/\sstyle=/.test(out)) throw new Error("home: an inline style attribute survived extraction");
  return out;
}
const styleRules = (map) => [...map].map(([decl, cls]) => `.${cls}{${decl.split(";").map((d) => d.trim()).filter(Boolean).map((d) => d + "!important").join(";")}}`).join("\n");

module.exports = { icon, bi, valley, VALLEY_CSS, extractStyles, styleRules };
