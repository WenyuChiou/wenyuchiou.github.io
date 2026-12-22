import React, { useEffect, useRef, useState } from "react";
import { GUIDE_DIRECT, GUIDE_INTENTS } from "./portfolio-guide-data.js";
import { NAVIGATOR_INDEX } from "./navigator-data.js";
import { CV_FILES } from "./documents.js";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  Compass,
  ChevronDown,
  ChevronRight,
  Droplets,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { CONTENT, counterpartPath, localizedPath } from "./content.js";
import { checkedAt as githubCheckedAt, repositories as githubRepositories } from "./data/github.json";
import { FIT_ROLE_PRESETS } from "./fit-data.js";
import { ProvenanceIsland } from "./features/provenance/island.jsx";
import workLinks from "./work-links.cjs";
import experienceData from "./home/experience.cjs";
import siteIcons from "./home/icons.cjs";

const { workLinkKind, isLocalPdf, pdfOutline, previewOf, recordPreview } = workLinks;
const { IC, BRAND } = siteIcons;
const isExternal = (href) => /^(https?:)?\/\//.test(href);
const lp = (href, locale) => (href.startsWith("/assets/") ? href : href.startsWith("/") ? localizedPath(href, locale) : href);
const CASE_ROLES = { "human-grounded-llm-evaluation": "evaluation", floodabm: "simulation" };
const TINTS = ["sage", "peach", "iris"];

/* "*word*" in a headline marks its accented word, as on the homepage */
const Rich = ({ text }) => text.split("*").map((part, index) => (index % 2 ? <em className="em" key={index}>{part}</em> : part));
const Arr = () => <span className="arr" aria-hidden="true">↗</span>;

/* The homepage's icons: line icons and brand marks from home/icons.cjs. */
function Ico({ name, size = 22 }) {
  const brand = BRAND[name];
  if (brand) return <svg className="ic bm" viewBox={`0 0 ${brand[0]} ${brand[0]}`} width={size} height={size} aria-hidden="true"><path d={brand[1]} /></svg>;
  return <svg className="ic" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC[name] }} />;
}

function SmartLink({ href, locale, children, className, download = false, title, provenanceCase = false }) {
  const resolved = lp(href, locale);
  const external = isExternal(resolved);
  return (
    <a className={className} href={resolved} download={download || undefined} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined} title={title} data-provenance-case={provenanceCase || undefined}>
      {children}
    </a>
  );
}

/* A PDF or a repository is a round icon, anything else a labelled button: the homepage's resourceLink(). */
function WorkResourceLink({ link, locale, workTitle, primary = false }) {
  const kind = workLinkKind(link);
  if (kind === "pdf" || kind === "github") {
    return (
      <SmartLink className={`btn icon-action resource-icon${primary ? " pri" : ""}`} href={link.href} locale={locale} title={link.label} download={isLocalPdf(link.href)}>
        {kind === "github" ? <Ico name="github" size={20} /> : (
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d={pdfOutline} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <text x="12" y="16" textAnchor="middle" fill="currentColor" fontSize="5.8" fontWeight="750">PDF</text>
          </svg>
        )}
        <span className="sr-only">{workTitle ? `${link.label} · ${workTitle}` : link.label}</span>
      </SmartLink>
    );
  }
  return (
    <SmartLink className={primary ? "btn pri" : "btn"} href={link.href} locale={locale}>
      {kind === "slides" ? <Ico name="board" size={18} /> : null}{link.label}{kind === "slides" ? null : <Arr />}{workTitle ? <span className="sr-only">: {workTitle}</span> : null}
    </SmartLink>
  );
}

/* What a record or a tool looks like. A PDF opens in a new tab; the icon beside it still downloads the file. */
function Preview({ preview, href, isPdf = false, title, locale }) {
  const zh = locale === "zh-TW";
  const label = isPdf ? (zh ? `在新分頁開啟 PDF：${title}` : `Open the PDF in a new tab: ${title}`) : (zh ? `前往 ${title}` : `Go to ${title}`);
  const target = lp(href, locale), newTab = isPdf || isExternal(target);
  return (
    <a className="preview" href={target} aria-label={label} target={newTab ? "_blank" : undefined} rel={newTab ? "noreferrer" : undefined}>
      <img src={preview.src} width={preview.width} height={preview.height} alt="" loading="lazy" decoding="async" />
    </a>
  );
}

function SectionHead({ eyebrow, title, intro, id }) {
  return (
    <header className="section-head">
      {eyebrow ? <p className="eb">{eyebrow}</p> : null}
      <h2 id={id}><Rich text={title} /></h2>
      {intro ? <p className="section-intro">{intro}</p> : null}
    </header>
  );
}

function SiteHeader({ content, locale, page, basePath }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      if (document.querySelector(".navigator-dialog[open]")) return;
      setOpen(false);
      menuRef.current?.focus();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);
  const otherLocale = locale === "en" ? "zh-TW" : "en";
  const otherPath = counterpartPath(basePath, locale);
  return (
    <header className="site-header">
      <a className="skip-link" href="#main">{content.skip}</a>
      <div className="header-inner">
        <div className="nav-pill">
        <a className="brand" href={localizedPath("/", locale)} aria-label={content.name}>
          <span className="brand-mark" aria-hidden="true">{content.initials}</span>
        </a>
        <button ref={menuRef} className="menu-button" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="primary-navigation" aria-label={open ? content.labels.close : content.labels.menu} data-open-label={content.labels.menu} data-close-label={content.labels.close}>
          <span>{content.labels.menu}</span>
          <ChevronDown className="menu-open-icon" aria-hidden="true" size={16} />
          <ChevronDown className="menu-close-icon" aria-hidden="true" size={16} />
        </button>
        <nav id="primary-navigation" className={open ? "primary-nav is-open" : "primary-nav"} aria-label={locale === "zh-TW" ? "主要導覽" : "Primary"}>
          <ul>
            {content.nav.map((item) => {
              const isCurrent = page === item.id || (page.startsWith("case:") && item.id === "work");
              return <li key={item.id}><a href={localizedPath(item.href, locale)} aria-current={isCurrent ? "page" : undefined}>{item.label}</a></li>;
            })}
          </ul>
        </nav>
        <a className="locale-link" href={otherPath} hrefLang={otherLocale} lang={otherLocale === "en" ? "en" : "zh-Hant-TW"} aria-label={otherLocale === "en" ? "Switch to English" : "切換到繁體中文"}>{content.switchLabel}</a>
        </div>
        <PortfolioNavigator content={content} locale={locale} header />
      </div>
    </header>
  );
}

/* What happens to a proposed action, drawn as the check itself: rules in the middle, three ways out. */
function GateFigure({ gate }) {
  return (
    <div className="gate">
      <p className="gate-box"><Ico name="robot" size={30} />{gate.from}</p>
      <span className="gate-line" aria-hidden="true" />
      <p className="gate-box gate-rules"><Ico name="gate" size={30} />{gate.rules}</p>
      <span className="gate-line" aria-hidden="true" />
      <ul>{["pass", "repair", "stop"].map((way) => <li className={`gate-${way}`} key={way}>{gate[way]}</li>)}</ul>
    </div>
  );
}

const STEP_LOOK = { "human-evidence": ["sand", "human"], "llm-evaluation": ["iris", "robot"], "governance-repair": ["peach", "gate"], "behavioral-simulation": ["sage", "env"], "external-feedback": ["sun", "map"] };

function ResearchStep({ step, number, locale }) {
  const preview = recordPreview(step.links, locale);
  const title = step.question.replaceAll("*", "");
  return (
    <article className={`blk rcard step tint-${STEP_LOOK[step.id][0]}`} id={`observatory-stage-${step.id}`}>
      {step.also?.map((id) => <span className="anchor" id={`observatory-stage-${id}`} key={id} />)}
      <div>
        <p className="step-label"><Ico name={STEP_LOOK[step.id][1]} size={26} />{number} · {step.label}</p>
        <h2><Rich text={step.question} /></h2>
        <p className="what">{step.answer}</p>
        <ul className="chips">{step.methods.map((method) => <li className="chip" key={method}>{method}</li>)}</ul>
        {step.links.length ? <div className="btns">{step.links.map((link, index) => <WorkResourceLink key={link.href} link={link} locale={locale} workTitle={title} primary={!index} />)}</div> : null}
      </div>
      {step.gate ? <GateFigure gate={step.gate} /> : preview ? <Preview preview={preview} href={preview.href} isPdf={preview.isPdf} title={title} locale={locale} /> : null}
    </article>
  );
}


function FlagshipCards({ content, locale }) {
  const F = content.flagship;
  return (
    <section id="selected-work" className="section flagship" aria-labelledby="flagship-title"><div className="wrap">
      <SectionHead eyebrow={`01 · ${content.workPage.researchEyebrow}`} title={F.title} id="flagship-title" />
      <div className="leaf tint-leaf">{F.items.map((item) => {
        const preview = previewOf(item.href, locale);
        return (
        <article className={`blk rcard flagship-record case-${CASE_ROLES[item.slug]}`} key={item.slug}>
          <div>
            <p className="chip">{item.title}</p>
            <h3>{item.line}</h3>
            <p className="what">{item.outcome}</p>
            <div className="btns flagship-links">
              <SmartLink className="btn pri" href={item.href} locale={locale}>{F.readCase}<Arr /><span className="sr-only">: {item.title}</span></SmartLink>
              {item.links.map((link) => <WorkResourceLink key={link.href} link={link} locale={locale} workTitle={item.title} />)}
            </div>
          </div>
          {preview ? <Preview preview={preview} href={item.href} title={item.title} locale={locale} /> : null}
        </article>
      );})}</div>
      <p className="more"><SmartLink className="btn" href="/#household-spending" locale={locale}>{F.moreCase}<Arr /></SmartLink></p>
    </div></section>
  );
}


/* every tracked repository, most starred first; the ones without written copy use their GitHub description */
function listedTools(content) {
  const written = content.openSource.repos;
  const starsOf = (repo) => githubRepositories[repo.key]?.stars ?? 0;
  const discovered = Object.entries(githubRepositories).filter(([key, repo]) => repo.discovered && !written.some((item) => item.key === key)).map(([key, repo]) => ({ key, name: key, href: repo.url, desc: repo.description, descLang: "en" }));
  return [...written, ...discovered].toSorted((left, right) => starsOf(right) - starsOf(left));
}

const GUIDE_ICONS = { research: "human", observatory: "gate", tools: "robot", documents: "paper", contact: "mail", publications: "book" };
const TOOL_ICONS = { "awesome-agentic-ai-zh": "map", "agent-board": "board", "agent-collab-skills": "robot", "codex-delegate": "robot", "zotero-skills": "paper" };

function OpenSource({ content, locale }) {
  const O = content.openSource;
  return (
    <section id="open-source" className="section open-source" aria-labelledby="oss-title"><div className="wrap">
      <SectionHead eyebrow={`02 · ${O.eyebrow}`} title={O.title} id="oss-title" />
      <p className="data-note stats-date">{O.statsAsOf} <time dateTime={githubCheckedAt}>{githubCheckedAt.slice(0, 10)}</time></p>
      <div className="repo-list">{listedTools(content).map((repo, index) => {
        const stats = githubRepositories[repo.key];
        const preview = previewOf(repo.key, locale);
        const start = repo.start && repo.start.href !== repo.href ? repo.start : null;
        return (
          <article className={`blk repo-row tint-${index ? TINTS[(index - 1) % TINTS.length] : "sun"}`} key={repo.key} id={`tool-${repo.key}`} data-repo-key={repo.key}>
            <div className="repo-main">
              <h3><span className="repo-glyph"><Ico name={TOOL_ICONS[repo.key] ?? "book"} size={26} /></span>{repo.name}</h3>
              <p className="repo-desc" lang={repo.descLang}>{repo.desc}</p>
              {stats ? <p className="repo-stats"><strong>{stats.stars.toLocaleString("en-US")}</strong> {content.labels.stars}</p> : null}
              <div className="btns">
                <SmartLink className="btn pri" href={repo.href} locale={locale}><Ico name="github" size={18} />{O.openRepository}<span className="sr-only">: {repo.name}</span></SmartLink>
                {start ? <SmartLink className="btn" href={start.href} locale={locale}>{start.label}<Arr /></SmartLink> : null}
              </div>
            </div>
            {preview ? <Preview preview={preview} href={repo.href} title={repo.name} locale={locale} /> : null}
          </article>
        );
      })}</div>
    </div></section>
  );
}

function SystemConsequenceMap({ flow, activeStage = 0, compact = false }) {
  const humanActive = Math.min(activeStage, 2);
  const environmentActive = activeStage < 2 ? -1 : Math.min(activeStage - 2, 2);
  return (
    <figure className={`system-map${compact ? " is-compact" : ""}`} aria-labelledby="system-map-title system-map-desc">
      <figcaption>
        <strong id="system-map-title">{flow.title}</strong>
        <span id="system-map-desc">{flow.description}</span>
      </figcaption>
      <div className="system-map-canvas">
        <svg viewBox="0 0 1000 360" preserveAspectRatio="none" aria-hidden="true">
          <defs><marker id="system-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" /></marker></defs>
          <path className={`system-path is-human${activeStage <= 2 ? " is-active" : ""}`} d="M180 82H820" markerEnd="url(#system-arrow)" />
          <path className={`system-path is-environment${activeStage >= 2 ? " is-active" : ""}`} d="M180 278H820" markerEnd="url(#system-arrow)" />
          <path className={`system-path is-impact${activeStage >= 3 ? " is-active" : ""}`} d="M820 105C930 145 930 215 820 255" markerEnd="url(#system-arrow)" />
          <path className={`system-path is-feedback${activeStage === 4 ? " is-active" : ""}`} d="M180 255C70 215 70 145 180 105" markerEnd="url(#system-arrow)" />
        </svg>
        <div className="system-lane system-lane-human">
          <p><Users aria-hidden="true" size={18} />{flow.humanLabel}</p>
          <ol>{flow.human.map((label, index) => <React.Fragment key={label}><li className={humanActive === index ? "is-active" : ""}><span>0{index + 1}</span><strong>{label}</strong></li>{index < flow.human.length - 1 ? <ArrowRight className="system-node-arrow" aria-hidden="true" size={18} /> : null}</React.Fragment>)}</ol>
        </div>
        <div className="system-lane system-lane-environment">
          <p><Droplets aria-hidden="true" size={18} />{flow.environmentLabel}</p>
          <ol>{flow.environment.map((label, index) => <React.Fragment key={label}><li className={environmentActive === index ? "is-active" : ""}><span>0{index + 1}</span><strong>{label}</strong></li>{index < flow.environment.length - 1 ? <ArrowRight className="system-node-arrow" aria-hidden="true" size={18} /> : null}</React.Fragment>)}</ol>
        </div>
      </div>
      <p className="system-feedback"><RotateCcw aria-hidden="true" size={17} />{flow.feedback}</p>
    </figure>
  );
}


function Documents({ content }) {
  const { title, names } = content.documents;
  return <section className="section documents" aria-labelledby="documents-title"><div className="wrap">
    <div className="blk sand cvd">
      <h2 id="documents-title">{title}</h2>
      <ul className="document-list">{Object.entries(CV_FILES[content.locale]).map(([type, href], index) => (
        <li key={type}><a className={`btn document-link${index ? "" : " pri"}`} href={href} hrefLang={content.locale} type="application/pdf" download><Ico name="paper" size={18} />{names[type]}</a></li>
      ))}</ul>
    </div>
  </div></section>;
}

const LINK_ICONS = { "github.com": "github", "www.linkedin.com": "linkedin", "scholar.google.com": "scholar", "orcid.org": "orcid", "www.threads.com": "threads" };

function Contact({ content }) {
  const C = content.contact;
  return <section id="contact" className="section" aria-labelledby="contact-title"><div className="wrap">
    <div className="blk pine hello">
      <div>
        <h2 id="contact-title"><Rich text={C.title} /></h2>
        <a className="hello-mail" href={`mailto:${C.email}`}>{C.email}<Arr /></a>
        <p className="mut">{C.text}</p>
      </div>
      <div className="links">{C.links.map(({ href, label }) => <SmartLink className="ib" href={href} locale={content.locale} title={label} key={href}><Ico name={LINK_ICONS[new URL(href).hostname]} /><span>{label}</span></SmartLink>)}</div>
    </div>
  </div></section>;
}

/* The homepage is static HTML written by home/render.cjs at build time (header, main and footer included);
   prerender.mjs hands it over on globalThis and the browser never re-renders it. */
function Home({ locale }) {
  return <div id="top" dangerouslySetInnerHTML={{ __html: globalThis.__HOME_HTML__?.[locale] || "" }} />;
}

function PageHero({ title, lead, children }) {
  return <header className="page-hero wrap"><h1><Rich text={title} /></h1><p className="lead">{lead}</p>{children}</header>;
}

function Breadcrumbs({ content, locale, page }) {
  if (!page.startsWith("case:")) return null;
  const parent = { label: content.workPage.title, href: "/work/" };
  const current = content.caseStudies[page.slice(5)]?.title;
  return <nav className="breadcrumbs wrap" aria-label={locale === "zh-TW" ? "階層導覽" : "Breadcrumb"}><ol><li><SmartLink href="/" locale={locale}>{locale === "zh-TW" ? "首頁" : "Home"}</SmartLink></li><li><SmartLink href={parent.href} locale={locale}>{parent.label}</SmartLink></li><li aria-current="page">{current}</li></ol></nav>;
}

function WorkPage({ content, locale }) {
  const W = content.workPage;
  return <><PageHero title={W.headline} lead={W.lead.replace("{tools}", countWord(listedTools(content).length, locale))} /><FlagshipCards content={content} locale={locale} /><OpenSource content={content} locale={locale} /><Documents content={content} /><Contact content={content} /></>;
}

function countWord(value, locale) {
  return (locale === "zh-TW" ? null : ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][value]) ?? String(value);
}

function ResearchPage({ content, locale }) {
  const R = content.researchPage;
  return <><PageHero title={R.headline} lead={R.lead}>
      <nav className="step-nav" aria-label={locale === "zh-TW" ? "研究步驟" : "Research steps"}>{R.steps.map((step, index) => <a className={`btn tint-${STEP_LOOK[step.id][0]}`} href={`#observatory-stage-${step.id}`} key={step.id}><Ico name={STEP_LOOK[step.id][1]} size={20} />{index + 1} · {step.label}</a>)}</nav>
    </PageHero>
    <section className="section research-steps" aria-label={R.title}><div className="wrap">{R.steps.map((step, index) => <ResearchStep step={step} number={index + 1} locale={locale} key={step.id} />)}</div></section>
    <Contact content={content} /></>;
}

const GROUP_TINTS = ["sage", "sage", "iris", "iris", "peach", "peach"];

function PublicationsPage({ content, locale }) {
  const P = content.publicationsPage;
  return (
    <>
      <PageHero title={P.headline} lead={P.lead} />
      <div className="publication-groups">
        {P.groups.map((group, groupIndex) => group.entries.length ? (
          <section className="section publication-group" id={group.anchor} key={group.title} aria-labelledby={`pub-group-${groupIndex}`}><div className="wrap">
            <h2 id={`pub-group-${groupIndex}`}>{group.title}</h2>
            <ol className={`leaf tint-${GROUP_TINTS[groupIndex]}`}>
              {group.entries.map((entry) => {
                const preview = recordPreview(entry.links, locale);
                return (
                <li key={entry.id} data-work={entry.id} className="blk record">
                  <article>
                    <p className="chips"><span className="chip">{entry.year}</span>{entry.status ? <span className="chip">{entry.status}</span> : null}</p>
                    <h3>{entry.title}</h3>
                    {entry.summary && <p>{entry.summary}</p>}
                    {entry.citation && <p className="cite">{entry.citation}</p>}
                    {entry.links.length > 0 && (
                      <div className="btns record-links">
                        {entry.links.map((link) => <WorkResourceLink key={link.href} link={link} locale={locale} workTitle={entry.title} />)}
                      </div>
                    )}
                  </article>
                  {preview && <Preview preview={preview} href={preview.href} isPdf={preview.isPdf} title={entry.title} locale={locale} />}
                </li>
                );
              })}
            </ol>
          </div></section>
        ) : null)}
      </div>
      <Contact content={content} />
    </>
  );
}

/* Study or research, newest first, from the same records as the homepage time axis. */
function PathList({ lane, locale }) {
  const pick = ([en, zh]) => (locale === "zh-TW" ? zh : en);
  const items = experienceData.experience.filter((item) => item.lane === lane).toSorted((left, right) => right.a - left.a);
  return <ol className="path-list">{items.map((item) => <li key={item.k} data-path={item.k}>
    <p className="path-when">{pick(item.when)}</p>
    <div><h3>{pick(item.role)}</h3><p className="path-place">{pick(item.place)}</p><ul>{item.pts.map((point) => <li key={point[0]}>{pick(point)}</li>)}</ul></div>
  </li>)}</ol>;
}

function AboutPage({ content, locale }) {
  const A = content.aboutPage;
  return <>
    <header className="wrap about-body">
      <div className="about-intro">
        <h1>{A.title}</h1>
        <p className="lead">{A.bio[0]}</p>
        {A.bio.slice(1).map((text) => <p className="about-text" key={text}>{text}</p>)}
        <div className="btns"><a className="btn pri" href="#documents-title"><Ico name="paper" size={18} />{content.documents.title}</a><SmartLink className="btn" href="/hire/" locale={locale}>{content.hire.primaryLabel}<Arr /></SmartLink></div>
      </div>
      <figure className="blk"><img src="/assets/portrait.jpg" width="560" height="751" alt={content.editorial.portraitAlt} loading="eager" /><figcaption>{content.hero.eyebrow}</figcaption></figure>
    </header>
    <section className="section" id="experience" aria-labelledby="experience-title"><div className="wrap">
      <h2 id="experience-title">{A.experienceTitle}</h2>
      <div className="blk sand"><PathList lane={1} locale={locale} />
        <div className="btns"><SmartLink className="btn" href="/publications/" locale={locale}>{A.publicationsLink}<Arr /></SmartLink><SmartLink className="btn" href="/#research-conferences" locale={locale}>{A.talksLink}<Arr /></SmartLink></div>
      </div>
    </div></section>
    <section className="section" aria-labelledby="education-title"><div className="wrap">
      <h2 id="education-title">{A.educationTitle}</h2>
      <div className="blk tint-sage"><PathList lane={0} locale={locale} /></div>
    </div></section>
    <section className="section" aria-labelledby="recognition-title"><div className="wrap">
      <h2 id="recognition-title">{A.recognitionTitle}</h2>
      <div className="blk"><ol className="path-list path-compact">{[...experienceData.service, ...experienceData.awards].map(([when, en, zh, placeEn, placeZh]) => <li key={en}><p className="path-when">{when.split("|").at(locale === "zh-TW" ? -1 : 0)}</p><div><h3>{locale === "zh-TW" ? zh : en}</h3><p className="path-place">{locale === "zh-TW" ? placeZh : placeEn}</p></div></li>)}</ol></div>
    </div></section>
    <Documents content={content} /><Contact content={content} />
  </>;
}

function RecruiterFitExplorer({ content, locale, resumeHref }) {
  const F = content.hire.fitExplorer;
  return <section id="fit-explorer" className="section recruiter-fit" aria-labelledby="fit-explorer-title"><div className="wrap"><div className="hire-section-title"><p className="hire-number">06</p><h2 id="fit-explorer-title">{F.title}</h2><p>{F.intro}</p></div><div className="fit-explorer-shell" data-recruiter-fit-explorer data-locale={locale} data-resume-href={resumeHref} data-email-href={`mailto:${content.contact.email}`} data-linkedin-href="https://www.linkedin.com/in/wenyu-chiou"><form data-fit-form><fieldset><legend>{F.roleLabel}</legend><div className="fit-role-options">{Object.entries(FIT_ROLE_PRESETS).map(([id, preset], index) => <label data-color-role={["model", "validation", "environment"][index]} key={id}><input type="radio" name="rolePreset" value={id} data-fit-role defaultChecked={index === 0} /><span>{preset.title[locale]}</span></label>)}</div></fieldset><label className="fit-jd-label" htmlFor="fit-job-description"><span>{F.jdLabel}</span><span><span data-fit-count>0</span> / 8,000</span></label><textarea id="fit-job-description" data-fit-jd rows="8" maxLength="8000" placeholder={F.jdPlaceholder} autoComplete="off" /><div className="fit-submit-row"><button className="button button-dark" type="submit" data-fit-submit><Sparkles aria-hidden="true" size={17} />{F.submit}</button><p><ShieldCheck aria-hidden="true" size={17} />{F.privacy}</p></div><div className="fit-turnstile" data-fit-turnstile /></form><div className="fit-analysis-status" role="status" aria-live="polite"><span className="fit-status-pulse" aria-hidden="true" /><span data-fit-status>{F.ready}</span></div><div className="fit-report" data-fit-result hidden /><noscript><p className="fit-noscript">{F.noScript}</p></noscript></div></div></section>;
}

function HirePage({ content, locale }) {
  const H = content.hire;
  const resumeHref = CV_FILES[locale].industry;
  const projects = content.flagship.items.map(({ slug, title, href }) => ({
    ...H.projectSummaries[slug],
    title,
    href,
    role: CASE_ROLES[slug],
  }));
  projects.push({ ...H.harnessProject, href: "/#household-spending", role: "governance" });
  const emailHref = `mailto:${content.contact.email}`;
  const skillRoles = ["engineering", "model", "context", "environment"];
  return <div className="hire-page">
    <header className="hire-hero wrap">
      <div>
        <p className="eb">{H.eyebrow}</p>
        <h1>{H.title}</h1>
        <p className="hire-intro lead">{H.intro}</p>
        <div className="hire-hero-actions">
          <a className="btn pri" href={resumeHref} download><Ico name="paper" size={18} />{H.resumeLabel}</a>
          <a className="btn" href={emailHref}><Ico name="mail" size={18} />{H.emailLabel}</a>
          <a className="btn" href="#selected-projects">{H.evidenceTitle}<Arr /></a>
        </div>
      </div>
      <figure><img src="/assets/agu2026-photo-portrait.webp" width="360" height="480" alt={content.hero.imageAlt} /><figcaption>{content.hero.imageCaption}</figcaption></figure>
    </header>
    <section className="section hire-profile" aria-labelledby="hire-role-title"><div className="wrap"><div className="hire-role"><div><p className="hire-number">01</p><h2 id="hire-role-title">{H.roleFitTitle}</h2></div><p>{H.roleFitText}</p></div><div className="hire-section-title hire-own-title"><p className="hire-number">02</p><h2 id="hire-own-title">{H.ownTitle}</h2></div><ol className="hire-ownership">{H.own.map((item, index) => <li className={`blk tint-${TINTS[index]}`} key={item.title}><h3>{item.title}</h3><p>{item.text}</p></li>)}</ol></div></section>
    <section id="selected-projects" className="section hire-evidence" aria-labelledby="hire-evidence-title">
      <div className="wrap">
        <div className="hire-section-title"><p className="hire-number">03</p><h2 id="hire-evidence-title">{H.evidenceTitle}</h2><p>{H.evidenceIntro}</p></div>
        <div className="hire-projects">
          {projects.map(({ title, href, role, status, summary }) => (
            <article className={`blk hire-project case-${role}`} key={href}>
              {status ? <p className="chip">{status}</p> : null}
              <h3>{title}</h3>
              <p>{summary}</p>
              <SmartLink className="btn" href={href} locale={locale}>{H.projectLink}<Arr /><span className="sr-only">: {title}</span></SmartLink>
            </article>
          ))}
        </div>
      </div>
    </section>
    <section className="section hire-fit" aria-labelledby="hire-fit-title"><div className="wrap hire-fit-grid"><div><div className="hire-section-title"><p className="hire-number">04</p><h2 id="hire-fit-title">{H.fitTitle}</h2><p>{H.fitIntro}</p></div><dl className="blk hire-skills">{H.skillGroups.map((group, index) => <div data-color-role={skillRoles[index]} key={group.label}><dt>{group.label}</dt><dd>{group.items.join(" · ")}</dd></div>)}</dl></div><aside className="blk tint-sun hire-availability" aria-labelledby="hire-availability-title"><p className="hire-number">05</p><h2 id="hire-availability-title">{H.availabilityTitle}</h2><ul>{H.availability.map((item) => <li key={item}>{item}</li>)}</ul></aside></div></section>
    <RecruiterFitExplorer content={content} locale={locale} resumeHref={resumeHref} />
    <section id="contact" className="section hire-contact" aria-labelledby="hire-contact-title"><div className="wrap"><div className="blk pine hire-split"><div><p className="hire-number">07</p><h2 id="hire-contact-title">{H.contactTitle}</h2><p>{H.contactText}</p></div><div className="hire-contact-actions"><a className="btn pri" href={resumeHref} download><Ico name="paper" size={18} />{H.resumeLabel}</a><a className="btn" href={emailHref}><Ico name="mail" size={18} />{H.emailLabel}</a><SmartLink className="btn" href="https://www.linkedin.com/in/wenyu-chiou" locale={locale}><Ico name="linkedin" size={18} />{H.linkedinLabel}</SmartLink></div></div></div></section>
  </div>;
}

function PathwayExplorer({ content }) {
  const [lens, setLens] = useState("overall");
  const labels = content.interactions.pathways;
  const options = [["overall", labels.overall], ["owners", labels.owners], ["renters", labels.renters]];
  return <div className="interactive-artifact pathway-artifact"><div className="segmented-control" role="group" aria-label={labels.controlLabel}>{options.map(([id, label]) => <button key={id} type="button" aria-pressed={lens === id} onClick={() => setLens(id)}>{label}</button>)}</div><p className="artifact-note">{labels.note}</p><div className={`pathway-diagram lens-${lens}`} role="img" aria-label={`${labels.input}, ${labels.constructs}, ${labels.pathways}, ${labels.stability}`}>{[labels.input, labels.constructs, labels.pathways, labels.stability].map((label, index) => <React.Fragment key={label}><div><span>0{index + 1}</span><strong>{label}</strong></div>{index < 3 ? <ChevronRight aria-hidden="true" /> : null}</React.Fragment>)}</div><p className="artifact-result" aria-live="polite"><strong>{labels.lensLabel}</strong>{labels.views[lens]}</p></div>;
}

function FloodTimeline({ content }) {
  const [tenure, setTenure] = useState("owner");
  const labels = content.interactions.timeline;
  return <div className="interactive-artifact timeline-artifact"><div className="segmented-control" role="group" aria-label={labels.controlLabel}>{[["owner", labels.owner], ["renter", labels.renter]].map(([id, label]) => <button key={id} type="button" aria-pressed={tenure === id} onClick={() => setTenure(id)}>{label}</button>)}</div><p className="artifact-note">{labels.note}</p><SystemConsequenceMap flow={content.provenance.flow} activeStage={tenure === "owner" ? 4 : 3} /><ol className={`feedback-timeline is-${tenure}`}>{[labels.start, labels.choice, labels.hazard, labels.finance, labels.repeat].map((label, index) => <li data-color-role={["context", "human", "environment", "validation", "system"][index]} key={label}><span>0{index + 1}</span><strong>{label}</strong>{index === 4 ? <RotateCcw aria-hidden="true" size={18} /> : <ChevronRight aria-hidden="true" size={18} />}</li>)}</ol><p className="artifact-result" aria-live="polite"><strong>{labels.lensLabel}</strong>{labels.views[tenure]}</p></div>;
}

function GovernanceTrace({ content }) {
  const [repaired, setRepaired] = useState(false);
  const labels = content.interactions.governance;
  const steps = [labels.proposal, labels.parse, labels.physical, labels.financial, labels.behavioral, labels.audit, labels.update];
  return <div className="interactive-artifact governance-artifact"><div className="segmented-control" role="group" aria-label={labels.controlLabel}><button type="button" aria-pressed={!repaired} onClick={() => setRepaired(false)}>{labels.first}</button><button type="button" aria-pressed={repaired} onClick={() => setRepaired(true)}>{labels.repaired}</button></div><p className="artifact-note">{labels.note}</p><ol className={repaired ? "governance-trace is-repaired" : "governance-trace"}>{steps.map((step, index) => { const failed = !repaired && index === 3; const blocked = !repaired && index > 3; return <li key={step} className={failed ? "is-failed" : blocked ? "is-blocked" : "is-passed"}>{failed ? <AlertTriangle aria-hidden="true" /> : blocked ? <X aria-hidden="true" /> : <Check aria-hidden="true" />}<span>{step}</span></li>; })}</ol><div className={repaired ? "trace-result is-accepted" : "trace-result is-rejected"}>{repaired ? <ShieldCheck aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}<div><strong>{repaired ? labels.accepted : labels.blocked}</strong><p>{repaired ? labels.passed : labels.failed}</p></div></div></div>;
}

function CaseInteraction({ type, content }) {
  const lens = type === "pathways" ? "evaluation" : type === "timeline" ? "simulation" : "governance";
  const context = type === "pathways" ? <PathwayExplorer content={content} /> : type === "timeline" ? <FloodTimeline content={content} /> : <GovernanceTrace content={content} />;
  return <><div id="decision-provenance" data-provenance-explorer><ProvenanceIsland content={content} initialLens={lens} /></div><details className="case-research-context"><summary>{content.locale === "zh-TW" ? "研究脈絡與方法" : "Research context and method"}</summary>{context}</details></>;
}

function CaseStudyPage({ content, locale, slug }) {
  const C = content.caseStudies[slug];
  const labels = content.caseLabels;
  return <article className="case-study">
    <header className="case-hero wrap">
      <p className="eb">{C.eyebrow}</p>
      <h1>{C.title}</h1>
      <p className="case-lede lead">{C.lede}</p>
      <ul className="chips">{C.scale.map((item) => <li className="chip" key={item}>{item}</li>)}</ul>
      <div className="btns case-resources">{C.links.map((link) => <WorkResourceLink key={link.href} link={link} locale={locale} workTitle={C.title} />)}</div>
    </header>
    <section className="section case-overview"><div className="wrap">
      <div className="blk tint-sage case-finding" data-case-contribution><h2>{labels.changed}</h2><p>{C.learned}</p></div>
      <div className="two-column">
        <div className="blk" data-case-why><h2>{labels.why}</h2><p>{C.problem}</p></div>
        <div className="blk" data-case-how><h2>{labels.built}</h2><p>{C.role}</p></div>
      </div>
    </div></section>
    <section className="section case-method"><div className="wrap two-column">
      <div className="blk"><h2>{labels.roleMethod}</h2><ol>{C.method.map((item) => <li key={item}>{item}</li>)}</ol></div>
      <div className="blk"><h2>{labels.validation}</h2><h3>{labels.validationShort}</h3><ul>{C.validation.map((item) => <li key={item}>{item}</li>)}</ul><h3>{labels.limitations}</h3><ul>{C.limitations.map((item) => <li key={item}>{item}</li>)}</ul></div>
    </div></section>
    <section className="section"><div className="wrap"><SectionHead eyebrow={labels.artifact} title={labels.inspect} intro={C.artifact} id="artifact-title" /><CaseInteraction type={C.interaction} content={content} /></div></section>
    <Contact content={content} />
  </article>;
}

const FOOTER_LINKS = [["/#cv", "Experience", "經歷"], ["/#activity", "Activity", "動態"], ["/#contact", "Contact", "聯絡"], ["/hire/", "Recruiter brief", "招募摘要"]];

function SiteFooter({ locale }) {
  const zh = locale === "zh-TW";
  return <footer className="site-footer"><div className="wrap"><nav aria-label={zh ? "其他頁面" : "More pages"}>{FOOTER_LINKS.map(([href, en, name]) => <SmartLink href={href} locale={locale} key={href}>{zh ? name : en}</SmartLink>)}</nav><p>© 2026 Wenyu Chiou · {zh ? "設計方法：Damir Sokolovsky 的 unslop（CC BY 4.0）" : "Design method: unslop by Damir Sokolovsky (CC BY 4.0)"}</p></div></footer>;
}

function PortfolioNavigator({ content, locale, inline = false, header = false }) {
  const N = content.navigator;
  const suggestions = inline ? content.hire.suggestions : N.suggestions;
  const suggestionFallbacks = inline ? ["/work/human-grounded-llm-evaluation/", "/research/#observatory-stage-governance-repair", "/work/"] : [];
  const titleId = inline ? "recruiter-navigator-title" : "navigator-title";
  const queryId = inline ? "recruiter-navigator-query" : "navigator-query";
  const ai = { nvidia: locale === "zh-TW" ? "AI 摘要（附來源）" : "AI summary with sources" };
  const frame = <div className="navigator-frame">
    {!inline ? <><div className="navigator-intro">
      <h2 id={titleId}><Rich text={N.title} /></h2>
      <p>{N.intro}</p>
    </div></> : <h3 className="sr-only" id={titleId}>{content.hire.askTitle}</h3>}
    <div className="navigator-suggestions" aria-label={N.label}>
      {inline ? suggestions.map((suggestion, index) => <a href={lp(suggestionFallbacks[index], locale)} data-navigator-query={suggestion} key={suggestion}><span>{suggestion}</span><ArrowRight aria-hidden="true" size={16} /></a>) : GUIDE_INTENTS.map(intent => intent.href
        ? <a key={intent.id} href={lp(intent.href, locale)} data-guide-collaboration><span>{intent.label[locale]}</span><ArrowUpRight aria-hidden="true" size={16} /></a>
        : <button type="button" className="btn" data-guide-intent={intent.id} aria-pressed="false" key={intent.id}><Ico name={GUIDE_ICONS[intent.id]} size={20} /><span>{intent.label[locale]}</span></button>)}
      {!inline && GUIDE_DIRECT.filter(item => item.shortcut).map(item => <a className="btn" href={lp(NAVIGATOR_INDEX.records.find(record => record.id === item.page).href, locale)} data-guide-shortcut={item.page} key={item.page}><Ico name={GUIDE_ICONS[item.page]} size={20} /><span>{item.shortcut[locale]}</span></a>)}
    </div>
    {!inline && <fieldset className="guide-depth"><legend>{N.depthLabel}</legend><button type="button" className="btn" data-guide-depth="beginner" aria-pressed="true">{N.beginner}</button><button type="button" className="btn" data-guide-depth="method" aria-pressed="false">{N.method}</button></fieldset>}
    {!inline && <p className="guide-context" data-guide-context hidden />}
    <form className="navigator-form" role="search" action={lp("/work/", locale)} method="get">
      <label className="sr-only" htmlFor={queryId}>{N.label}</label>
      <input id={queryId} name="query" type="search" placeholder={N.placeholder} maxLength="180" autoComplete="off" aria-describedby={`${queryId}-privacy`} />
      <p className="navigator-privacy" id={`${queryId}-privacy`}>{N.privacy}</p>
      <button className="btn pri navigator-submit" type="submit"><Ico name="robot" size={20} /><span>{N.submit}</span></button>
    </form>
    <div className="navigator-turnstile" data-turnstile-container />
    <div className="navigator-feedback" aria-live="polite"><span data-navigator-status>{N.ready}</span><span data-navigator-mode /></div>
    <div className="navigator-answer" data-navigator-answer hidden />
    {!inline && <><div className="guide-explanation" data-guide-sections hidden /><button type="button" className="text-link guide-next-view" data-guide-view hidden>{N.viewAction}<ArrowRight aria-hidden="true" size={18} /></button><h3 className="guide-evidence-heading" data-guide-evidence-heading>{N.evidence}</h3></>}
    {!inline && <p className="guide-reading-intro" data-guide-intro />}
    <ol className="navigator-results" data-navigator-results />
  </div>;
  return (
    <div
      className={inline ? "recruiter-navigator" : header ? "portfolio-navigator navigator-header-entry" : "portfolio-navigator"}
      data-portfolio-navigator
      data-locale={locale}
      data-inline={inline ? "true" : "false"}
      data-loading={N.loading}
      data-verifying={N.verifying}
      data-matching={N.matching}
      data-local={N.local}
      data-semantic={N.semantic}
      data-fallback={N.fallback}
      data-unsupported={N.unsupported}
      data-ready={N.ready}
      data-direct={N.direct}
      data-open={N.open}
      data-generated-ready={N.generatedReady}
      data-result-label={N.resultLabel}
      data-nvidia={ai.nvidia}
      data-why={N.why}
      data-how={N.how}
      data-contribution={N.contribution}
      data-context-label={N.contextLabel}
      data-boundaries={N.boundaries}
      data-source-label={N.source}
    >
      {!inline ? <button className="navigator-launch" type="button" data-navigator-launch aria-haspopup="dialog" aria-controls="portfolio-navigator-dialog" aria-label={`${N.launchShort}: ${N.launch}. ${N.launchScope}`} title={`${N.launch}: ${N.launchScope}`}>
        {header ? <Compass aria-hidden="true" size={18} /> : <Search aria-hidden="true" size={18} />}
        <span className="navigator-launch-copy"><strong>{N.launch}</strong><small>{N.launchScope}</small></span>
        <span className="navigator-launch-short" aria-hidden="true">{N.launchShort}</span>
      </button> : null}
      {inline ? <div className="navigator-inline-panel" aria-labelledby={titleId}>{frame}</div> : <dialog className="navigator-dialog" id="portfolio-navigator-dialog" aria-labelledby={titleId}><header className="navigator-header"><p className="eb">{N.eyebrow}</p><button className="btn icon-action navigator-close" type="button" data-navigator-close aria-label={N.close} title={N.close}><X aria-hidden="true" size={18} /></button></header>{frame}</dialog>}
    </div>
  );
}

export function App({ page = "home", locale = "en", basePath = "/" }) {
  const content = CONTENT[locale] || CONTENT.en;
  let body;
  if (page === "home") return <Home locale={locale} />;
  if (page === "work") body = <WorkPage content={content} locale={locale} />;
  else if (page === "research") body = <ResearchPage content={content} locale={locale} />;
  else if (page === "publications") body = <PublicationsPage content={content} locale={locale} />;
  else if (page === "hire") body = <HirePage content={content} locale={locale} />;
  else if (page === "about") body = <AboutPage content={content} locale={locale} />;
  else if (page.startsWith("case:")) body = <CaseStudyPage content={content} locale={locale} slug={page.slice(5)} />;
  else throw new Error(`Unknown page: ${page}`);
  return <><SiteHeader content={content} locale={locale} page={page} basePath={basePath} /><main id="main"><Breadcrumbs content={content} locale={locale} page={page} />{body}</main><SiteFooter locale={locale} /></>;
}
