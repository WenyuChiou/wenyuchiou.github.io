// Run with node scripts/social-cards.mjs when an illustration or headline changes.
// Images are committed, so builds do not depend on installed system fonts.
// For Chinese, use Microsoft JhengHei or Noto Sans TC / CJK TC and inspect the rendered PNGs.
import sharp from "sharp";
import { fileURLToPath } from "node:url";

// Vector illustrations for profile links. Shapes are illustrative, not measured data.
const pine = "#2f6b52", clay = "#b4532d", violet = "#5d4f96", paper = "#fffaf0", sun = "#f0bf55", ink = "#2b342d", water = "#6fb3a8", foam = "#d9eee7";
const layers = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join("\n");
const waves = (y, dy=30, count=8) => layers(count, i => `<path d="M-8 ${y+i*dy} q58 -28 116 0 t116 0 t116 0 t116 0 t116 0" fill="none" stroke="${foam}" stroke-width="${i===0?5:2}" opacity="${1-i/count}" />`);
function house(x,y,scale,color=pine) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
  <path d="M-70 0v-89l70-55 70 55V0Z" fill="${paper}"/>
  <path d="M-86-88L0-156l86 68h-172Z" fill="${color}"/>
  <path d="M-46-66h27v29h-27zm65 0h27v29H19zM-13 0v-26a13 13 0 0 1 26 0V0Z" fill="${ink}"/>
  </g>`;
}
function flood() {
  return `<circle cx="302" cy="85" r="45" fill="${sun}"/>
  <path fill="#b7d0ad" d="M0 252 Q93 137 175 198 T380 165 T550 160V407H0Z"/>
  ${house(123,247,.76,clay)}${house(348,284,.96,"#d99a2b")}
  <path d="M0 219 Q106 217 192 239 T400 273 T512 288V480H0Z" fill="#8fba8b"/>
  <path d="M0 227 Q106 225 192 247 T400 281 T512 296" fill="none" stroke="#6d8f5c" stroke-width="3"/>
  ${house(201,348,1.17)}
  <path fill="${water}" d="M0 319 q58 -28 116 0 t116 0 t116 0 t116 0 t116 0 V520H0Z"/>
  ${waves(318,23)}
  <path stroke="#4d9186" stroke-width="4" stroke-linecap="round" d="M98 89l-13 19m69-45-13 19m64-22-13 19m-72 36-13 19m78-22-13 19m70-22-13 19"/>
  `;
}
function papers() {
  return `<g fill="none" stroke-width="8" stroke-linejoin="round">
   <rect x="116" y="106" width="232" height="300" rx="12" transform="rotate(-15 232 256)" fill="#a9cba6" stroke="${ink}"/>
   <rect x="160" y="76" width="224" height="294" rx="12" transform="rotate(9 272 223)" fill="${sun}" stroke="${ink}"/>
   <rect x="128" y="89" width="226" height="305" rx="12" fill="${paper}" stroke="${ink}"/>
   <path stroke="${ink}" d="M162 136H310M162 160H270M162 294H315M162 318H290M162 342H315"/>
   <circle cx="275" cy="218" r="28" fill="${sun}"/>
   <path d="M162 242q25-24 50-5t50 2t53 0v28H162Z" fill="${pine}"/>
  </g>`;
}
function field() {
  return `<circle cx="319" cy="125" r="55" fill="${sun}"/>
   <path d="M0 270L165 72l160 193L422 166 560 308V600H0Z" fill="#9cc3b4"/>
   <path d="M108 140L165 72l67 81-51-20-23 16-20-26Z" fill="${paper}"/>
   <path d="M0 200Q226 345 480 227V500H0Z" fill="#5f9a76"/>
   <path d="M0 290Q375 210 520 328V500H0Z" fill="#8fba8b"/>
   <path d="M259 269C412 309 105 317 240 361S375 415 224 494" stroke="${foam}" stroke-width="26" fill="none"/>
  `;
}
function survey() {
  return `<path d="M107 102h221q19 0 19 19v108q0 19-19 19H190l-56 43v-43h-27q-19 0-19-19V121q0-19 19-19" fill="${paper}" stroke="${ink}" stroke-width="11" stroke-linejoin="round"/>
   <g stroke="${ink}" stroke-linecap="round" stroke-width="11"><path d="M133 151h165M133 190h112"/>
   <path d="M211 217h169q19 0 19 19v103q0 19-19 19h-18v42l-56-42h-95q-19 0-19-19V236q0-19 19-19" fill="#c9bfe6"/></g>
   ${layers(3,i=>`<circle fill="${ink}" r="13" cx="${248+i*47}" cy="287"/>`)}`;
}
function code() {
  return `<rect x="55" y="108" width="370" height="265" rx="19" fill="${paper}" stroke="${ink}" stroke-width="6"/>
   <path d="M55 171H425" stroke="${ink}" stroke-width="6"/>
   ${layers(3,i=>`<circle r="8" cx="${88+i*29}" cy="140" fill="${[clay,sun,pine][i]}"/>`)}
   <path d="M168 229l-52 42 52 42m144-84 52 42-52 42" fill="none" stroke="${pine}" stroke-linejoin="round" stroke-width="15" stroke-linecap="round"/>
   <path d="M257 215l-34 112" stroke="${clay}" stroke-width="15" stroke-linecap="round"/>`;
}
function research() {
  return `<path d="M0 330Q240 270 490 330V500H0Z" fill="#a9cba6"/><path d="M0 366 q58 -28 116 0 t116 0 t116 0 t116 0 t116 0 V500H0Z" fill="${water}"/>
   ${house(216,310,1.1)}
   <circle cx="213" cy="222" r="123" fill="none" stroke="${clay}" stroke-width="16"/>
   <path d="M308 312l78 78" stroke="${clay}" stroke-width="30" stroke-linecap="round"/>
   ${waves(376,26,5)}`;
}
function cover({label, lines, by, art, zh=false, size=70, color=pine, width=1280, height=640}) {
  const spacing = (460-lines.length*(size+10))/2 + 140 + size*.75;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1280 640">
<title>${lines.join(zh?"":" ")} — ${by}</title>
<defs>
 <radialGradient id="bg" cx="90%" cy="10%" r="120%"><stop stop-color="#d3e4d3"/><stop offset=".76" stop-color="#faf6ee"/></radialGradient>
 <pattern id="dot" width="31" height="31" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.35" fill="${ink}" fill-opacity=".09"/></pattern>
 <clipPath id="disc"><circle cx="240" cy="240" r="239"/></clipPath>
</defs>
<rect x="-40" width="1360" height="640" fill="url(#bg)"/>
<path d="M-40 0H1320V640H-40Z" fill="url(#dot)"/>
<g fill="none" stroke="${color}" opacity=".19" stroke-width="1.2" transform="translate(973 316) rotate(-34)">
${layers(11, i=>`<ellipse rx="${307+i*31}" ry="${248+i*19}"/>`)}
</g>
<g transform="translate(736 80)">
<circle r="241" cx="240" cy="240" fill="#d9e9e4" stroke="${color}" stroke-opacity=".4" stroke-width="2"/>
<g clip-path="url(#disc)">
${art}
</g></g>
<g font-family="${zh?'Microsoft JhengHei, Noto Sans TC, Noto Sans CJK TC, ':''}Arial, sans-serif">
<rect x="78" y="80" width="51" height="6" rx="3" fill="${color}"/>
<text x="148" y="94" fill="${color}" font-size="30" font-weight="bold" letter-spacing="1">${label}</text>
${lines.map((line,i)=>`<text x="74" y="${spacing+(size+10)*i-36}" font-size="${size}" font-weight="bold" letter-spacing="${zh?0:-1.6}" fill="${i===lines.length-1?color:ink}">${line}</text>`).join("\n")}
<text x="78" y="560" font-size="30" fill="#5c665c">${by}</text>
</g>
</svg>\n`;
}

const cards = [
  ["work",code(),pine,["Selected work",["Research and","open-source tools"]],["精選作品",["研究專案與","開源工具"]]],
  ["floodabm",flood(),pine,["FLOODABM",["How do household","choices change","flood losses?"]],["FLOODABM",["家戶的選擇如何","改變洪災損失？"]]],
  ["human-grounded-llm-evaluation",survey(),violet,["Flood insurance",["Do AI answers","match household","surveys?"]],["洪水保險",["AI 的回答貼近","家戶問卷嗎？"]]],
  ["research",research(),clay,["Research",["How do families","respond to","flood risk?"]],["研究主題",["家戶如何因應","洪災風險？"]]],
  ["publications",papers(),clay,["Publications",["Papers, talks,","and posters"]],["學術成果",["論文、演講","與海報"]]],
  ["about",field(),pine,["About",["Wenyu Chiou"]],["關於我",["邱文昱"]]],
];
/* the same illustrations without words, for the case cards on the work, research and publications pages (data/previews.json) */
for (const [slug, art] of cards.filter(([slug]) => ["floodabm", "human-grounded-llm-evaluation"].includes(slug))) {
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="800" viewBox="0 20 480 400"><rect y="20" width="480" height="400" fill="#d9e9e4"/>${art}</svg>`;
  await sharp(Buffer.from(picture)).webp({ quality: 88 }).toFile(fileURLToPath(new URL(`../assets/previews/case-${slug}.webp`, import.meta.url)));
}
if (process.argv.includes("--pictures-only")) process.exit(0);
for (const [slug,art,color,en,tw] of cards) {
  for (const zh of [false,true]) {
    const [label,lines] = zh ? tw : en;
    const by = slug === "about"
      ? (zh ? "水文研究與 AI · Lehigh University" : "Hydrology and AI · Lehigh University")
      : (zh ? "邱文昱 · Lehigh University" : "Wenyu Chiou · Lehigh University");
    const svg = cover({ label, lines, art, color, zh, by, size: slug === "about" ? 90 : zh ? 74 : 68 });
    const output = new URL(`../assets/og/${slug}${zh ? "-zh" : ""}.png`, import.meta.url);
    await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(fileURLToPath(output));
  }
}
