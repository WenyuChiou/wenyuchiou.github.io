/* The homepage, written out as static HTML at build time (prerender.mjs calls renderHome once per locale).
   One language per page; the two commit maps are drawn in the browser by home/client/activity.js. */
const { icon, bi, valley } = require("./lib.cjs");
const { workLinkKind, buttonWord, isLocalPdf, previewOf, recordPreview } = require("../work-links.cjs");
const { groupContributions } = require("./prs.cjs"), T5 = require("./tiles.cjs");
const { NOW, experience, awards } = require("./experience.cjs");
const conferenceRecords = require("../data/conferences.json");
const researchWorks = require("../data/research-works.json");
const { github, linkedin, scholar, orcid, threads } = require("../data/profile-links.json");

const A = "/assets", n = (v) => v.toLocaleString("en-US");
const DOI = "https://doi.org/10.1029/2025WR042111", SCH = scholar.href, GHU = github.href, LI = linkedin.href, MAIL = "wec324@lehigh.edu";
const POSTER = `${A}/AGU2025_poster_Wenyu_Chiou.pdf`;

function renderHome({ locale, nav, menuLabel, cvFiles, documents, repos: site, year: YEAR }) {
const zhPage = locale === "zh-TW", lang = zhPage ? "zh" : "en", base = zhPage ? "/zh/" : "/";
const t = (en, zh) => `<span class="${lang}">${zhPage ? zh : en}</span>`;
const cvLink = (type, className = "btn") => `<a class="${className}" href="${cvFiles[type]}" hreflang="${locale}" type="application/pdf">${icon("paper", 18)}${documents.names[type]}</a>`;
const em = (s) => `<em class="em">${s}</em>`, arr = `<span class="arr">↗</span>`;
const tabs = (id, items, aria, cls = "") => `<div class="tabs${cls}" role="tablist" data-tabs="${id}" aria-label="${aria}"><span class="ind"></span>${items.map(([k, l], i) => `<button role="tab" data-k="${k}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${l}</button>`).join("")}</div>`;
const seeking = () => `<a class="chip live" href="${base}hire/"><i></i>${t("Open to Summer 2027 internships", "正在找 2027 暑期實習")}${arr}</a>`;
const chip = (en, zh) => `<span class="chip">${t(en, zh)}</span>`;
const starsOf = (r) => { const v = site.repositories[r] && site.repositories[r].stars; if (!(v >= 0)) throw new Error(`home: data/github.json has no star count for ${r}`); return v; };
const GUIDE = "awesome-agentic-ai-zh", asOf = site.checkedAt.slice(0, 10);

/* ---------- hero ---------- */
const links = [["github", github.label, GHU], ["linkedin", linkedin.label, LI], ["scholar", scholar.label, SCH], ["mail", "Email", "mailto:" + MAIL]];
const phases = [
  ["Ask", "問", "It starts with a survey: what would your household do before the next flood?", "從問卷開始：下一次淹水前，你家會怎麼做？", "Household survey I designed and fielded", "問卷由我設計、發放"],
  ["Decide", "決定", "Agents carry those choices into the model: adapt, insure, or wait.", "代理把這些選擇帶進模型：調適、買保險，或先等等。", "Rule-based agents in FLOODABM · LLM agents in the WRR paper", "FLOODABM 用規則式代理 · WRR 論文用 LLM 代理"],
  ["Flood", "淹水", "Then the river answers. Same water, different outcomes.", "接著換河流回答。同一場水，結果不一樣。", "Drag the river, or switch adaptation off", "拖拖看水位，或把調適關掉", true],
  ["Next year", "下一年", "Damage and payouts shape what each household can do next.", "損失和理賠，決定每一戶下一步還能做什麼。", "Then the loop runs again", "然後再跑下一輪"],
];
const hero = `<div class="wrap hero">
<div class="intro">
<span class="who">${t("Ph.D. Candidate · Lehigh University", "Lehigh University 博士候選人")}</span>
${seeking()}
<h1>${zhPage ? `<span class="zh"><span>邱文昱</span></span>` : `<span class="en"><span>Wenyu</span><span class="l2">Chiou</span></span>`}</h1>
<p class="lead">${t(`I study how people and AI make ${em("decisions")}, and build ${em("open-source")} tools for AI agents.`, `我研究人和 AI 怎麼${em("做決定")}，也開發 AI 代理的${em("開源工具")}。`)}</p>
<div class="btns hero-actions">
  <a class="btn pri" href="${base}work/">${t("Selected Work", "精選作品")}</a>
  ${cvLink("academic")}
  ${cvLink("industry")}
</div>
<a class="hero-stars" href="${GHU}/${GUIDE}"><strong>${n(starsOf(GUIDE))}</strong><span>${t("GitHub stars", "GitHub 星數")}<code>${GUIDE}</code></span><span class="go" aria-hidden="true">↗</span></a>
<div class="links">${links.map(([k, l, h]) => `<a class="ib" href="${h}" aria-label="${l}" title="${l}">${bi(k, 22)}<span>${l}</span></a>`).join("")}</div>
</div>
<figure class="blk hero-photo"><picture><source media="(max-width:720px)" srcset="${A}/agu2026-photo-portrait.webp"><img src="${A}/agu2026-photo.webp" alt="${zhPage ? "邱文昱在 AGU 2026 向聽眾講解海報" : "Wenyu Chiou explaining a poster to attendees at AGU 2026"}" width="712" height="712" fetchpriority="high" decoding="async"></picture><figcaption>${t("AGU 2026, San Francisco", "AGU 2026，舊金山")}</figcaption></figure>
</div>`;
/* the flood illustration belongs to one study, so it sits inside that study's card (see workCard) */
const floodFigure = `<div class="blk fig">
<div class="stage"><svg id="valley" class="valley p0" viewBox="0 0 640 460" role="img" aria-label="${zhPage ? "示意圖：洪泛平原上的家戶做決定，河水上漲，結果再影響下一次決定" : "Illustration: households on a floodplain decide, the river rises, and the outcome feeds the next decision"}">${valley("hv")}</svg>
<span class="note">${t("Illustration, not model output", "示意圖，不是模型結果")}</span>
<svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle class="r0" cx="22" cy="22" r="18"/><circle class="r1" cx="22" cy="22" r="18" pathLength="4" stroke-dasharray="1 4"/></svg></div>
<div class="ctl">
${tabs("ph", phases.map((p, i) => [i, `<b>${i + 1}</b>${t(p[0], p[1])}`]), zhPage ? "研究循環" : "Research loop")}
${phases.map((p, i) => `<p class="cap${i ? "" : " on"}" data-panel="ph:${i}"><b class="so">${i + 1} · ${t(p[0], p[1])}</b>${t(p[2], p[3])}<small${p[6] ? ' class="jo"' : ""}>${t(p[4], p[5])}</small></p>`).join("")}
<div class="knobs"><label>${t("River", "水位")}<input type="range" id="lv" min="0" max="100" value="8" aria-label="${zhPage ? "河川水位" : "River level"}"></label><label><button class="sw" id="adapt" aria-pressed="false" aria-label="${zhPage ? "家戶調適" : "Households adapt"}"></button>${t("Households adapt", "家戶做調適")}</label></div>
<div class="legend"><span><i style="background:#fffaf0"></i>${t("dry", "沒淹")}</span><span><i style="background:#e8835c"></i>${t("flooded", "淹水")}</span><span><i style="background:#f0bf4c"></i>${t("flooded, insured", "淹水但有保險")}</span></div>
</div></div>`;
/* the research topics, each with the one record that shows it best; the colour is the one its folder tab has below */
const topics = [
  ["Human–water interaction", "人水互動", "Paper · WRR 2026", "論文 · WRR 2026", "#wrr-llm-flood", "sage"],
  ["Decision-making under risk", "風險下的決策", "Case study · flood insurance survey", "研究案例 · 洪水保險問卷", `${base}work/human-grounded-llm-evaluation/`, "sand"],
  ["Agent-based modeling", "代理人基模型", "Paper in revision · FLOODABM", "修改中的論文 · FLOODABM", "#flood-abm", "sage"],
  ["LLM <span class=\"nb\">multi-agent</span> systems", "LLM 多代理系統", "Tool · agent-collab-skills", "工具 · agent-collab-skills", `${base}work/#tool-agent-collab-skills`, "iris"],
  ["Catastrophe modeling", "巨災模型", "Poster · CERCat 2026", "海報 · CERCat 2026", "#cercat26", "peach"],
  ["Agent evaluation &amp; governance", "代理的評估與治理", "Research page · governance and repair", "研究頁 · 治理與修正", `${base}research/#observatory-stage-governance-repair`, "sand"],
];
const mq = `<nav class="mq wrap" aria-label="${zhPage ? "研究主題" : "Research topics"}">${topics.map(([e, z, toEn, toZh, href, tint]) => `<a href="${href}" style="--tc:var(--${tint})"><b>${t(e, z)}</b><span>${t(toEn, toZh)}</span></a>`).join("")}</nav>`;

/* ---------- research ---------- */
const escapeWorkText = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const workText = ([en, zh]) => zhPage ? zh : en;
/* a file or a repository: its icon and what it is; the full name is read out and shown on hover */
const MARKS = { pdf: icon("paper", 18), github: bi("github", 18) };
function resourceLink(link, primary = false, compact = false) {
  const kind = workLinkKind(link);
  const label = escapeWorkText(workText(link.label));
  const mark = MARKS[kind] && MARKS[kind] + buttonWord(kind, label, zhPage ? "zh-TW" : "en");
  const href = link.href.startsWith("/") && !link.href.startsWith("/assets/")
    ? base + link.href.slice(1)
    : link.href;
  const className = "btn" + (mark ? " resource-icon" : "") + (compact ? " sm" : "") + (primary ? " pri" : "");
  const body = kind === "slides" ? `${icon("board", 18)}${label}` : `${label}${arr}`;
  const name = mark ? ` aria-label="${label}" title="${label}"` : "";
  const download = isLocalPdf(href) ? " download" : "";
  return `<a class="${className}" href="${escapeWorkText(href)}"${name}${download}>${mark || body}</a>`;
}
/* what the record looks like: a PDF opens in a new tab, and the button beside it still downloads the file */
const pageLocale = zhPage ? "zh-TW" : "en";
const picture = ({ src, width, height }, className = "") => `<img${className ? ` class="${className}"` : ""} src="${src}" width="${width}" height="${height}" alt="" loading="lazy" decoding="async">`;
function previewLink(links, title) {
  const preview = recordPreview(links, pageLocale);
  if (!preview?.isPdf) return "";
  const label = zhPage ? `在新分頁開啟 PDF：${title}` : `Open the PDF in a new tab: ${title}`;
  return `<a class="preview" href="${escapeWorkText(preview.href)}" target="_blank" rel="noreferrer" aria-label="${escapeWorkText(label)}">${picture(preview)}</a>`;
}
const findings = (points) => `<div class="mine"><h4>${t("Key findings", "研究發現")}</h4><ul>${points.map((point) => `<li>${escapeWorkText(workText(point))}</li>`).join("")}</ul></div>`;
function workCard(record) {
  const { card, id, links, citation, status, title } = record;
  const [enBadge, zhBadge] = card.badge ?? status;
  const badge = workText([enBadge, zhBadge]) ? chip(escapeWorkText(enBadge), escapeWorkText(zhBadge)) : "";
  const headline = (card.title && workText(card.title)) || title;
  const preview = id === "flood-abm" ? "" : previewLink(links, headline), figure = id === "flood-abm" ? floodFigure : preview;
  const summary = card.summary ?? record.summary;
  const actions = links.filter((link) => link.onCard).map((link, index) => resourceLink(link, index === 0)).join("");
  const credit = card.credit && [
    card.credit.note && escapeWorkText(workText(card.credit.note)),
    `<a href="${escapeWorkText(card.credit.href)}">${escapeWorkText(workText(card.credit.label))}</a>`,
  ].filter(Boolean).join(" ");
  return [
    `<article id="${escapeWorkText(id)}" class="blk rcard${preview ? " has-preview" : figure ? " has-fig" : ""}">`,
    `<div>${badge}<h3>${escapeWorkText(headline)}</h3>`,
    summary ? `<p class="what">${escapeWorkText(workText(summary))}</p>` : "",
    citation && !credit ? `<p class="cite">${escapeWorkText(citation)}</p>` : "",
    actions ? `<div class="btns">${actions}</div>` : "",
    figure && card.findings?.length ? findings(card.findings) : "",
    "</div>",
    figure || (card.findings?.length ? findings(card.findings) : ""),
    credit ? `<p class="work-credit">${credit}</p>` : "",
    "</article>",
  ].filter(Boolean).join("\n");
}
/* journal articles and manuscripts are under Papers, the rest under Side Projects, unless the card names its tab */
const tabOf = ({ card, category }) => card.tab ?? (["journals", "manuscripts"].includes(category) ? "papers" : "side");
const cardsOf = (tab) => researchWorks.filter((record) => record.card && tabOf(record) === tab);
const workCards = (tab) => cardsOf(tab).map(workCard).join("\n");
const count = (value) => `<span class="ct" aria-hidden="true">${value}</span>`;
const research = () => `<section id="research"><div class="wrap">
<p class="eb">01 · ${t("Research", "研究")}</p>
<div class="sec-h"><h2>${t(`How do people ${em("decide")}, and what do those decisions ${em("change")}?`, `人們怎麼${em("做決定")}？這些決定又${em("改變")}了什麼？`)}</h2></div>
<div class="folder">
${tabs("rs", [
  ["papers", `${icon("paper", 18)}${t("Papers", "論文")}${count(cardsOf("papers").length)}`],
  ["conferences", `${icon("board", 18)}${t("Presentations", "演講與發表")}${count(events.length)}`],
  ["side", `${icon("book", 18)}${t("Side Projects", "其他專案")}${count(cardsOf("side").length)}`],
], zhPage ? "研究成果" : "Research work", " idx")}
<div data-panel="rs:papers" class="leaf on">
${workCards("papers")}
</div>
<div id="research-conferences" class="leaf pad" data-panel="rs:conferences">
${conferenceTimeline}
</div>
<div id="side-projects" class="leaf" data-panel="rs:side">
${workCards("side")}
</div>
</div>
</div></section>`;

/* ---------- projects ---------- */
const repos = [
  ["awesome-agentic-ai-zh", "map", "A trilingual roadmap for learning to build AI agents.", "一份三語的 AI 代理學習路線圖。"],
  ["ai-research-skills", "book", "Skills for finding research gaps, designing studies, and drafting papers.", "協助找研究缺口、設計研究及撰寫論文的技能。"],
  ["academic-writing-skills", "book", "Writing and peer-review skills for academic manuscripts.", "協助撰寫與審查學術論文的技能。"],
  ["research-hub", "book", "A workspace that brings Zotero, Obsidian, and NotebookLM together.", "把 Zotero、Obsidian 和 NotebookLM 整合成一個研究工作區。"],
];
const repoTiles = T5.layout(repos.map(([r, ic, e, z]) => ({ r, ic, e, z, v: starsOf(r) })), [1, 3], 340);
/* the smaller projects share a row equally, so their pictures have one size */
repoTiles.rows.at(-1).items.forEach((x, _, row) => { x.w = 100 / row.length; });
const tileHtml = (x, top, i) => {
  const [bg, fg, f2] = top ? T5.TOP : T5.TINTS[i % T5.TINTS.length], preview = previewOf(x.r, pageLocale);
  return `<a class="tl5 tile${top ? " t1" : ""}" data-r="${x.r}" href="${GHU}/${x.r}" style="--w:${x.w.toFixed(2)};--u:${x.u.toFixed(3)};--bg:${bg};--fg:${fg};--f2:${f2}">
  ${preview ? picture(preview, "pv") : ""}<span class="tp"><span class="ic1">${icon(x.ic, top ? 26 : 20)}</span><b class="nm">${x.r}</b><span class="go" aria-hidden="true">↗</span></span>
  <span class="ds">${t(x.e, x.z)}</span>
  <span class="sn"><b>${n(x.v)}</b><small>${t("stars", "顆星")}</small></span></a>`;
};
const repoBlock = `<div class="stm">${repoTiles.rows.map((row, index) => `<div class="tr" style="--h:${row.h}px">${row.items.map((item, i) => tileHtml(item, index === 0, i)).join("")}</div>`).join("")}</div>
<p class="tmn">${t(`GitHub star snapshot · ${asOf}`, `GitHub 星數快照 · ${asOf}`)}</p>
<p class="project-more"><a class="btn" href="${base}work/#open-source">${t("All open-source projects", "全部開源專案")}${arr}</a></p>`;

/* pull requests merged into other people's projects: how many, and what they did. Size = PRs, colour = the project's stars */
const contributions = groupContributions(site.contributions), mergedCount = site.contributions.items.length;
const prTiles = T5.layout(contributions.map((g) => ({ g, v: g.prs.length })), [2, 99], 530);
const prTile = (x) => { const g = x.g, [bg, fg, f2] = T5.TILE, k = g.prs.length;
  return `<a class="tl5 ptile" href="${g.prs.at(-1).url}" style="--w:${x.w.toFixed(2)};--u:${x.u.toFixed(3)};--bg:${bg};--fg:${fg};--f2:${f2}"><span class="tp"><b class="nm">${g.repo.replace(/[/_-]/g, "$&<wbr>")}</b></span><span class="us">★ ${g.starsK}</span>
<span class="pn"><b>${k}</b><small>${t(k > 1 ? "PRs merged" : "PR merged", "個 PR 已合併")}</small></span><span class="ds">${t(g.didEn, g.didZh)}</span></a>`; };
const prBlock = `<details class="prh"><summary>${t(`Contributions to other projects · ${mergedCount} merged PRs in ${contributions.length} projects`, `對其他開源專案的貢獻 · <span class="nb">${contributions.length} 個專案</span>，<span class="nb">合併 ${mergedCount} 個 PR</span>`)}</summary>
<div class="stm ptm">${prTiles.rows.map((row) => `<div class="tr" style="--h:${row.h}px">${row.items.map(prTile).join("")}</div>`).join("")}</div>
<p class="tmn">${t(`Public PR snapshot · ${asOf}. Each tile opens the latest merged PR for that project.`, `公開 PR 快照 · ${asOf}。點選專案可開啟當時最新一筆已合併的 PR。`)}</p></details>`;
const projects = `<section id="projects"><div class="wrap">
<p class="eb">03 · ${t("Projects", "專案")}</p>
<div class="sec-h"><h2>${t("Open-source tools", "開源工具")}</h2></div>
${repoBlock}
${prBlock}
</div></section>`;

/* ---------- cv ---------- */
const ln = (when, en, zh, den, dzh, href) => `<div class="ln"><time>${when.includes("|") ? t(...when.split("|")) : when}</time><div><b>${href ? `<a href="${href}">${t(en, zh)}</a>` : t(en, zh)}</b><span>${t(den, dzh)}</span></div></div>`;
const eventLocale = zhPage ? 1 : 0;
const events = conferenceRecords.toSorted((left, right) => right.date.localeCompare(left.date));
const eventYears = [...new Set(events.map(({ date }) => date.slice(0, 4)))];
const eventLinks = (links) => links.map(([en, zh, href]) => resourceLink({ label: [en, zh], href }, false, true)).join("");
const conferenceTimeline = eventYears.map((year) => `<section class="research-record">
  <h3>${year}</h3>
  <ol>${events.filter(({ date }) => date.startsWith(year)).map((event) => { const preview = previewLink(event.links.map(([, , href]) => ({ href })), event.title); return `<li data-conference="${event.id}" id="${event.id}"${preview ? ' class="has-preview"' : ""}><div>
    <p class="event-date"><time datetime="${event.date}">${event.dates[eventLocale]}</time> · ${event.format[eventLocale]}</p>
    <h4 lang="en">${event.title}</h4>
    <p class="event-venue">${event.venue[eventLocale]}</p>${event.summary ? `
    <p class="event-summary">${escapeWorkText(event.summary[eventLocale])}</p>` : ""}${event.links.length ? `
    <div class="btns">${eventLinks(event.links)}</div>` : ""}
  </div>${preview}</li>`; }).join("")}</ol>
</section>`).join("\n");
/* the path: study and research on one time axis, every entry from cv/academic.html */
const Y0 = 2017.35, Y1 = 2027.1, px = (y) => (y - Y0) / (Y1 - Y0) * 100;
const escapeAmp = (pair) => pair.map((text) => text.replaceAll("&", "&amp;"));
const pathLinks = { caws: [["paper", "WRR paper", "WRR 論文", DOI], ["env", "FLOODABM", "FLOODABM", "#research"], ["paper", "AGU25 poster", "AGU25 海報", POSTER]] };
const servicePoint = ["Graduate Student Committee member, Civil &amp; Environmental Engineering, since 2025.", "2025 年起擔任系上研究生委員會委員。"];
const pathItems = experience.map((item) => ({ ...item, role: escapeAmp(item.role), pts: [...item.pts.map(escapeAmp), ...(item.k === "phd" ? [servicePoint] : [])], links: pathLinks[item.k] ?? [] }));
const order = pathItems.slice().sort((x, y) => x.a - y.a || x.lane - y.lane).map((x) => x.k);
const ti = (x) => `<button class="ti${x.tiny ? " tiny" : ""}${x.open ? " open" : ""}" data-k="${x.k}" data-o="${order.indexOf(x.k)}" aria-pressed="${x.k === "caws"}" style="--a:${px(x.tiny ? x.b : x.a).toFixed(2)}%;--w:${(px(x.b) - px(x.a)).toFixed(2)}%"><b>${t(...x.short)}</b><span>${t(...x.role)} · ${t(...x.when)}</span></button>`;
const lane = (i, en, zh) => `<p class="tlb">${t(en, zh)}</p><div class="tln l${i}">${pathItems.filter((x) => x.lane === i).map(ti).join("")}</div>`;
const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const pathPanel = `<div class="tl" id="tl" role="group" aria-label="${zhPage ? "學習與研究的時間軸" : "Study and research on a time axis"}"><div class="tax">${years.map((y) => `<i style="--a:${px(y).toFixed(2)}%">${y}</i>`).join("")}<i class="now" style="--a:${px(NOW).toFixed(2)}%">${t("now", "現在")}</i></div>
${lane(0, "Study", "學歷")}${lane(1, "Research", "研究")}</div>
<div class="td">${order.slice().reverse().map((k) => pathItems.find((x) => x.k === k)).map((x) => `<div class="tdp${x.k === "caws" ? " on" : ""}" data-td="${x.k}"><div><time>${t(...x.when)}</time><h3>${t(...x.role)}</h3><p>${t(...x.place)}</p>${x.links.length ? `<div class="btns">${x.links.map(([ic, e, z, h]) => `<a class="btn sm" href="${h}"${isLocalPdf(h) ? " download" : ""}>${icon(ic, 16)}${t(e, z)}</a>`).join("")}</div>` : ""}</div>
<ul>${x.pts.map(([e, z]) => `<li>${t(e, z)}</li>`).join("")}</ul></div>`).join("")}</div>`;
/* .so = shown only in the static layout (no script), where the tab bar is hidden and every panel is open; .jo = a hint that only makes sense with the script */
const cvLabels = { path: t("Path", "經歷"), award: t("Awards", "獎項") };
const cvLabel = (k) => `<h3 class="so">${cvLabels[k]}</h3>`;
const cv = `<section id="cv"><div class="wrap">
<p class="eb">02 · ${t("Experience", "經歷")}</p>
<div class="sec-h"><div><h2>${t(`Field hydrology first, then ${em("agents")}`, `先跑野外水文，再做${em("代理")}`)}</h2><p class="sub">${t("Isotopes at a reservoir, groundwater on a coast, climate ensembles, then households and floods.", "從水庫的同位素、海岸的地下水、<span class=\"nb\">氣候模式系集</span>，到家戶與洪災。")}<span class="jo">${t(" Pick a stop.", "點一站看看。")}</span></p></div></div>
<div class="folder">${tabs("cv", Object.entries(cvLabels), zhPage ? "經歷分頁" : "Experience sections", " idx")}
<div class="blk sand cv">
<div data-panel="cv:path" class="on">${cvLabel("path")}${pathPanel}</div>
<div data-panel="cv:award">${cvLabel("award")}${awards.map((r) => ln(...r)).join("")}</div>
<div class="cvd"><span>${documents.title} · PDF</span><div class="btns">${cvLink("academic", "btn pri")}${cvLink("industry")}</div></div>
<p class="cv-publications"><a href="#research-conferences">${t("Talks and posters", "演講與海報")}</a><a href="${base}publications/">${t("Full research record", "完整研究紀錄")}</a></p>
</div></div></div></section>`;

/* ---------- activity ---------- */
const y0 = YEAR.days[0][0], y1 = YEAR.days[YEAR.days.length - 1][0], ymd = (d) => d.replace(/-0?/g, "/"), MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], mdy = (d) => `${MONS[+d.slice(5, 7) - 1]} ${+d.slice(8)}, ${d.slice(0, 4)}`;
/* static picture of each map (the daily SVG), shown only when the script that draws the live one does not run */
const mapImg = (name, height, en, zh) => `<img class="a5f" src="${A}/commit-maps/activity-${name}.svg" alt="${zhPage ? zh : en}" width="1240" height="${height}" loading="lazy" decoding="async">`;
const playBtn = `<button class="a5p" aria-pressed="false" aria-label="${zhPage ? "播放或暫停" : "Play or pause"}"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="pl" d="M5 2.500l9 5.500-9 5.500z"/><path class="pa" d="M3.500 2.500h3.200v11H3.500zM9.300 2.500h3.200v11H9.300z"/></svg></button>`;
const activity = `<section id="activity"><div class="wrap">
<p class="eb">04 · ${t("Activity", "動態")}</p>
<div class="sec-h"><div><h2>${t(`A year of commits, run like a ${em("reservoir")}`, `一年的 commit，當成一座${em("水庫")}來操作`)}</h2><p class="sub">${t("Each day’s commits fall as rain. The reservoir keeps about two weeks of them, and the fuller it gets, the more the gate lets out.", "每天的 commit 是雨量。水庫大約留住兩週的量，水位越高，閘門放得越多。")}</p></div></div>
<div class="folder">${tabs("ac", [["dam", t("The dam", "水壩")], ["snake", t("Snake", "貪吃蛇")]], zhPage ? "Commit 地圖" : "Commit map", " idx")}
<div id="act5" data-days='${JSON.stringify(YEAR.days)}'>
<div class="blk a5 on" data-panel="ac:dam" data-a5="dam"><div class="a5s" tabindex="0" role="application" aria-label="${zhPage ? "一年的 commit 注入水庫。用方向鍵逐日移動。" : "Dam filled by one year of commits. Arrow keys move through the days."}"><div class="a5c"></div><span class="a5ag">${icon("robot", 22)}</span><span class="a5call"></span>${playBtn}</div>${mapImg("dam", 532, "The past year of commits drawn as rain that fills a reservoir behind a dam, month by month.", "過去一年的 commit 畫成雨水，逐月注入水壩後方的水庫。")}</div>
<div class="blk a5" data-panel="ac:snake" data-a5="snake"><div class="a5s" tabindex="0" role="application" aria-label="${zhPage ? "一年的 commit 排成每日方格。用方向鍵操控貪吃蛇。" : "One year of commits as a grid of days. Arrow keys steer the snake."}"><div class="a5c"></div>${playBtn}</div>${mapImg("snake", 317, "The past year of commits as a grid with one square per day, and a snake that eats the squares from the quietest day to the busiest.", "過去一年的 commit 排成每日一格，貪吃蛇從最少的那天吃到最多的那天。")}</div>
</div></div>
<p class="tmn">${t("Public repositories only · ", "只算公開專案 · ")}<span id="a5range">${zhPage ? `${ymd(y0)} → ${ymd(y1)}` : `${mdy(y0)} → ${mdy(y1)}`}</span><span class="jo by-mouse">${t(" · hover, drag or use the arrow keys", " · 可以滑過、拖曳，或用方向鍵")}</span><span class="jo by-touch">${t(" · tap or drag the picture", " · 可以點一下或左右拖曳")}</span></p>
</div></section>`;

/* ---------- contact ---------- */
const cc = (cls, href, k, title, sub) => `<a class="blk cc ${cls}" href="${href}"><div class="tp"><span class="bi">${bi(k, 28)}</span><span class="go">↗</span></div><div><b>${title}</b><code>${sub}</code></div></a>`;
const contact = `<section id="contact"><div class="wrap">
<p class="eb">05 · ${t("Contact", "聯絡")}</p>
<div class="sec-h"><h2>${t(`Say ${em("hello")}`, `${em("聊聊")}吧`)}</h2></div>
<div class="cgrid">
${cc("pine w6 mail", "mailto:" + MAIL, "mail", MAIL, t("Internships, research, or the tools", "實習、研究，或這些工具"))}
${cc("", GHU, "github", github.label, "@WenyuChiou")}
${cc("", LI, "linkedin", linkedin.label, "in/wenyu-chiou")}
${cc("w4", SCH, "scholar", scholar.label, t("Papers and citations", "論文與引用"))}
${cc("w4", threads.href, "threads", threads.label, "@wenyu_chiou")}
${cc("w4", orcid.href, "orcid", orcid.label, "0009-0005-8006-1288")}
<div class="blk cc w12">
  <span class="bi">${bi("cv", 28)}</span>
  <div><b>${documents.title} · PDF</b><div class="btns contact-cv">${cvLink("academic")}${cvLink("industry")}</div></div>
</div>
</div></div></section>`;

/* links that leave the site open in a new tab without handing over the referrer, the same as on the inner pages */
const offSite = (html) => html.replace(/<a\b([^>]*?)\bhref="(https?:\/\/[^"]+)"([^>]*)>/g, (m, a, u, b) => /\btarget=/.test(a + b) || u.startsWith("https://wenyuchiou.github.io/") ? m : `<a${a}href="${u}"${b} target="_blank" rel="noopener noreferrer">`);
const primaryLinks = nav.map(({ href, label }) => `<a href="${base}${href.slice(1)}">${label}</a>`).join("");
const footerLinks = [["#cv", "Experience", "經歷"], ["#activity", "Activity", "動態"], ["#contact", "Contact", "聯絡"], [`${base}hire/`, "Recruiter brief", "招募摘要"]];
return offSite(`<a class="skip" href="#main">${zhPage ? "跳至主要內容" : "Skip to content"}</a>
<header class="nav"><a class="brand" href="#top" aria-label="${zhPage ? "回到頁首" : "Top"}">WC</a><nav aria-label="${zhPage ? "主要導覽" : "Primary"}"><div class="home-nav-links">${primaryLinks}</div><details class="home-menu"><summary>${menuLabel}</summary><div class="home-menu-panel">${primaryLinks}</div></details></nav><a id="lang" href="${zhPage ? "/" : "/zh/"}" hreflang="${zhPage ? "en" : "zh-Hant-TW"}" lang="${zhPage ? "en" : "zh-Hant-TW"}" aria-label="${zhPage ? "Switch to English" : "切換到繁體中文"}">${zhPage ? "EN" : "中文"}</a></header>
<main id="main">${hero}${mq}${research()}${cv}${projects}${activity}${contact}</main>
<footer><div class="wrap"><nav aria-label="${zhPage ? "其他頁面" : "More pages"}">${footerLinks.map(([href, en, zh]) => `<a href="${href}">${zhPage ? zh : en}</a>`).join("")}</nav><p>© 2026 Wenyu Chiou · ${t("Design method: unslop by Damir Sokolovsky (CC BY 4.0)", "設計方法：Damir Sokolovsky 的 unslop（CC BY 4.0）")}</p></div></footer>`);
}

module.exports = { renderHome };
