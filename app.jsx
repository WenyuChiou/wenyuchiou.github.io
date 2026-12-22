import React, { useEffect, useRef, useState } from "react";
import { GUIDE_INTENTS } from "./portfolio-guide-data.js";
import { CV_FILES } from "./documents.js";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  Check,
  Compass,
  ChevronDown,
  ChevronRight,
  Download,
  Droplets,
  FileText,
  GitCompareArrows,
  Github,
  House,
  Linkedin,
  Mail,
  Presentation,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Waves,
  X,
} from "lucide-react";
import { CONTENT, counterpartPath, localizedPath } from "./content.js";
import { checkedAt as githubCheckedAt, repositories as githubRepositories } from "./data/github.json";
import { FIT_ROLE_PRESETS } from "./fit-data.js";
import { ProvenanceIsland } from "./features/provenance/island.jsx";
import workLinks from "./work-links.cjs";
import experienceData from "./home/experience.cjs";

const { workLinkKind, isLocalPdf, pdfOutline, previewOf, recordPreview } = workLinks;
const isExternal = (href) => /^(https?:)?\/\//.test(href);
const lp = (href, locale) => (href.startsWith("/assets/") ? href : href.startsWith("/") ? localizedPath(href, locale) : href);
const CASE_ROLE_LABELS = {
  en: { evaluation: "Evaluation", governance: "Governance", simulation: "Simulation" },
  "zh-TW": { evaluation: "評估", governance: "治理", simulation: "模擬" },
};
const ROLE_ICONS = { respondent: Users, household: House, llm: GitCompareArrows, research: BookOpenText };
const CASE_ROLES = {
  "human-grounded-llm-evaluation": { role: "evaluation", Icon: GitCompareArrows },
  floodabm: { role: "simulation", Icon: Waves },
};

function SmartLink({ href, locale, children, className, download = false, title, provenanceCase = false }) {
  const resolved = lp(href, locale);
  const external = isExternal(resolved);
  return (
    <a className={className} href={resolved} download={download || undefined} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined} title={title} data-provenance-case={provenanceCase || undefined}>
      {children}
    </a>
  );
}

function WorkResourceLink({ link, locale, workTitle }) {
  const kind = workLinkKind(link);
  if (kind === "pdf" || kind === "github") {
    return (
      <SmartLink className="icon-button resource-icon" href={link.href} locale={locale} title={link.label} download={isLocalPdf(link.href)}>
        {kind === "github" ? <Github aria-hidden="true" size={20} /> : (
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d={pdfOutline} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <text x="12" y="16" textAnchor="middle" fill="currentColor" fontSize="5.8" fontWeight="750">PDF</text>
          </svg>
        )}
        <span className="sr-only">{workTitle ? `${link.label} · ${workTitle}` : link.label}</span>
      </SmartLink>
    );
  }
  const Icon = kind === "slides" ? Presentation : ArrowUpRight;
  return (
    <SmartLink className="text-link" href={link.href} locale={locale}>
      {link.label}<Icon aria-hidden="true" size={16} />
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

function SectionHead({ eyebrow, title, intro, action, locale, id }) {
  return (
    <header className="section-head">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id}>{title}</h2>
        {intro ? <p className="section-intro">{intro}</p> : null}
      </div>
      {action ? (
        <SmartLink className="text-link section-action" href={action.href} locale={locale}>
          {action.label}<ArrowUpRight aria-hidden="true" size={16} />
        </SmartLink>
      ) : null}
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
      if (document.querySelector(".work-dropdown[open]")) return;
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
              if (item.id !== "work") return <li key={item.id}><a href={localizedPath(item.href, locale)} aria-current={isCurrent ? "page" : undefined}>{item.label}</a></li>;
              return (
                <li className="work-dropdown-item" key={item.id}>
                  <details className="work-dropdown" data-work-dropdown>
                    <summary aria-current={isCurrent ? "page" : undefined}>
                      <span>{item.label}</span><ChevronDown className="work-dropdown-chevron" aria-hidden="true" size={16} />
                    </summary>
                    <div className="work-dropdown-panel">
                      <SmartLink className="work-dropdown-all" href={item.href} locale={locale}>
                        <span>{content.labels.allWork}</span><ArrowUpRight aria-hidden="true" size={15} />
                      </SmartLink>
                      {content.flagship.items.map((project) => (
                        <SmartLink className="work-dropdown-project" href={project.href} locale={locale} key={project.slug}>
                          <span className="work-dropdown-index">{project.index}</span>
                          <span><strong>{project.title}</strong><small>{project.line}</small></span>
                        </SmartLink>
                      ))}
                    </div>
                  </details>
                </li>
              );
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

function Observatory({ content, locale }) {
  const O = content.observatory;
  return (
    <section id="observatory" className="section observatory" aria-labelledby="observatory-title">
      <div className="wrap">
        <SectionHead eyebrow={O.eyebrow} title={O.title} intro={O.intro} id="observatory-title" />
        <p className="interaction-hint">{O.hint}</p>
        <div className="stage-chain">
          {O.stages.map((stage, index) => (
            <details className="stage" id={`observatory-stage-${stage.id}`} name="observatory-stages" key={stage.id} open={index === 0}>
              <summary><span className="stage-number">{stage.number}</span><span className="stage-title">{stage.title}</span><ChevronRight className="stage-chevron" aria-hidden="true" size={18} /></summary>
              <div className="stage-body">
                <p className="stage-question">{stage.question}</p>
                <dl className="stage-evidence">
                  <div><dt>{O.fields.input}</dt><dd>{stage.input}</dd></div><div><dt>{O.fields.method}</dt><dd>{stage.method}</dd></div><div><dt>{O.fields.output}</dt><dd>{stage.output}</dd></div><div className="stage-risk"><dt>{O.fields.risk}</dt><dd>{stage.risk}</dd></div>
                </dl>
                <div className="stage-relevance"><span>{O.fields.teams}</span><p>{stage.relevance}</p></div>
                {stage.caseStudy && <SmartLink className="text-link" href={stage.caseStudy} locale={locale}>{content.labels.details}<ArrowUpRight aria-hidden="true" size={16} /></SmartLink>}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function RolesLegend({ content }) {
  const R = content.editorial.roles;
  return (
    <details className="roles-legend">
      <summary className="roles-title">{R.title}</summary>
      <dl className="roles-grid">
        {R.items.map((item) => {
          const Icon = ROLE_ICONS[item.id] || Users;
          return (
            <div className="role-item" key={item.id} data-color-role={item.colorRole}>
              <dt><span className="role-mark" aria-hidden="true"><Icon size={18} /></span><strong>{item.name}</strong></dt>
              <dd>{item.text}</dd>
            </div>
          );
        })}
      </dl>
      <p className="roles-note">{R.note}</p>
    </details>
  );
}

function FlagshipCards({ content, locale }) {
  const F = content.flagship;
  const E = content.editorial;
  return (
    <section id="selected-work" className="section flagship" aria-labelledby="flagship-title"><div className="wrap">
      <h2 id="flagship-title">{F.title}</h2>
      <div className="flagship-list">{F.items.map((item) => {
        const { role, Icon } = CASE_ROLES[item.slug];
        const source = content.evidenceSlices[item.slug]?.sources?.[0];
        const repository = content.caseStudies[item.slug]?.links.find((link) => link.href.startsWith("https://github.com/"));
        const preview = previewOf(item.href, locale);
        return (
        <article className={`flagship-record case-${role}${preview ? " has-preview" : ""}`} key={item.slug}>
          <header className="flagship-head">
            <span className="flagship-meta">{item.index}</span>
            <h3>{item.title}</h3>
            <span className="flagship-signal"><Icon aria-hidden="true" size={18} /><span>{CASE_ROLE_LABELS[locale]?.[role] || role}</span></span>
          </header>
          <dl className="flagship-facts">
            <div><dt>{E.whyLabel}</dt><dd>{item.line}</dd></div>
            <div><dt>{E.contributionShortLabel}</dt><dd>{item.outcome}</dd></div>
          </dl>
          <p className="flagship-links">
            <SmartLink className="text-link flagship-case-link" href={item.href} locale={locale}>{content.labels.details}<ArrowUpRight aria-hidden="true" size={16} /><span className="sr-only">: {item.title}</span></SmartLink>
            {repository ? <WorkResourceLink link={repository} locale={locale} workTitle={item.title} /> : null}
            {source ? <span className="flagship-source"><span>{E.sourceLabel}</span><WorkResourceLink link={source} locale={locale} workTitle={item.title} /></span> : null}
          </p>
          <details className={`flagship-entry case-${role}`} name="selected-work-projects">
            <summary className="flagship-trigger"><span>{E.expandLabel}</span><ChevronDown className="flagship-chevron" aria-hidden="true" size={18} /></summary>
            <div className="flagship-panel">
              <p>{item.role}</p><dl className="flagship-detail"><div><dt>{E.methodLabel}</dt><dd>{item.practice.join(" · ")}</dd></div><div><dt>{E.limitsLabel}</dt><dd>{E.limits[item.slug]}</dd></div></dl>
            </div>
          </details>
          {preview ? <Preview preview={preview} href={item.href} title={item.title} locale={locale} /> : null}
        </article>
      );})}</div>
      <div className="section-tail"><SmartLink className="text-link" href="/#household-spending" locale={locale}>{F.harnessLink}<ArrowRight aria-hidden="true" size={16} /></SmartLink></div>
    </div></section>
  );
}

function formatCount(value, locale) {
  if (value < 1000) return String(value);
  return `${Math.floor(value / 100) / 10}K`;
}

function OpenSource({ content, locale }) {
  const O = content.openSource;
  const F = O.fieldLabels;
  const starsOf = (repo) => githubRepositories[repo.key]?.stars ?? 0;
  const discovered = Object.entries(githubRepositories).filter(([key, repo]) => repo.discovered && !O.repos.some((item) => item.key === key)).map(([key, repo]) => ({ key, name: key, href: repo.url, desc: repo.description, descLang: "en" }));
  const repos = [...O.repos, ...discovered].toSorted((left, right) => starsOf(right) - starsOf(left));
  return (
    <section id="open-source" className="section open-source" aria-labelledby="oss-title"><div className="wrap">
      <SectionHead eyebrow={O.eyebrow} title={O.title} intro={O.intro} id="oss-title" />
      <p className="data-note stats-date">{O.statsAsOf} <time dateTime={githubCheckedAt}>{githubCheckedAt.slice(0, 10)}</time></p>
      <div className="repo-list">{repos.map((repo) => {
        const stats = githubRepositories[repo.key];
        const preview = previewOf(repo.key, locale);
        return (
          <article className={`repo-row${preview ? " has-preview" : ""}`} key={repo.key} id={`tool-${repo.key}`} data-repo-key={repo.key}>
            <h3><Github className="repo-glyph" aria-hidden="true" size={18} /><SmartLink className="repo-name-link" href={repo.href} locale={locale}>{repo.name}<ArrowUpRight aria-hidden="true" size={16} /></SmartLink></h3>
            <div className="repo-main">
              <p className="repo-desc" lang={repo.descLang}>{repo.desc}</p>
              <div className="repo-actions">
                {repo.start ? <details className="repo-details">
                  <summary>{O.detailsLabel}</summary>
                  <dl className="repo-fields">
                  {repo.audience ? <><div><dt>{F.audience}</dt><dd>{repo.audience}</dd></div><div><dt>{F.problem}</dt><dd>{repo.problem}</dd></div><div><dt>{F.contribution}</dt><dd>{repo.contribution}</dd></div></> : null}
                  <div><dt>{F.start}</dt><dd><SmartLink className="text-link" href={repo.start.href} locale={locale}>{repo.start.label}<ArrowUpRight aria-hidden="true" size={14} /></SmartLink></dd></div>
                  </dl>
                </details> : null}
                {repo.audience ? <button className="text-link guide-context-entry" type="button" data-guide-open="tools" data-guide-query={locale === 'zh-TW' ? `何時適合使用 ${repo.name}？` : `When should I use ${repo.name}?`}>{locale === 'zh-TW' ? '了解用途' : 'Find its use'}<ArrowRight aria-hidden="true" size={16} /></button> : null}
              </div>
            </div>
            {stats ? <p className="repo-stats"><strong>{formatCount(stats.stars, locale)}</strong> {content.labels.stars} <span aria-hidden="true">·</span> <span className="repo-forks">{formatCount(stats.forks, locale)} {content.labels.forks}</span></p> : null}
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


function EvidenceSlice({ content, locale, slug }) {
  const E = content.evidenceSlices[slug];
  const L = content.evidenceLabels;
  const fields = [[L.input, E.input], [L.validation, E.validation], [L.consequence, E.consequence]];
  return <section className="section evidence-slice" aria-labelledby="evidence-slice-title"><div className="wrap"><SectionHead eyebrow={L.eyebrow} title={L.title} id="evidence-slice-title" /><dl>{fields.map(([label, value], index) => <div key={label}><dt><span>0{index + 1}</span>{label}</dt><dd>{value}</dd></div>)}</dl><p className="evidence-sources"><strong>{L.sources}</strong>{E.sources.map((source) => <SmartLink href={source.href} locale={locale} className="text-link" key={source.href}>{source.label}<ArrowUpRight aria-hidden="true" size={14} /></SmartLink>)}</p></div></section>;
}



function Documents({ content }) {
  const { title, names } = content.documents;
  return <section className="section documents" aria-labelledby="documents-title">
    <div className="wrap documents-layout">
      <div><p className="eyebrow">PDF</p><h2 id="documents-title">{title}</h2></div>
      <ul className="document-list">{Object.entries(CV_FILES[content.locale]).map(([type, href]) => (
        <li key={type}>
          <a className="document-link" href={href} hrefLang={content.locale} type="application/pdf" download>
            <FileText aria-hidden="true" size={20} /><strong>{names[type]}</strong><Download aria-hidden="true" size={18} />
          </a>
        </li>
      ))}</ul>
    </div>
  </section>;
}

function Contact({ content, showBrief = true }) {
  const C = content.contact;
  return <section id="contact" className="contact-band" aria-labelledby="contact-title"><div className="wrap contact-layout"><div><p className="eyebrow">{C.eyebrow}</p><h2 id="contact-title">{C.title}</h2><p>{C.text}</p>{showBrief ? <SmartLink className="contact-brief-link" href="/about/#documents-title" locale={content.locale}>{content.editorial.aboutLink}<ArrowRight aria-hidden="true" size={15} /></SmartLink> : null}</div><div className="contact-actions"><a className="button button-light" href={`mailto:${C.email}`}><Mail aria-hidden="true" size={18} />{C.email}</a>{C.workAuth && <p>{C.workAuth}</p>}<ul>{C.links.map((link) => <li key={link.href}><SmartLink href={link.href} locale={content.locale}>{link.label}<ArrowUpRight aria-hidden="true" size={14} /></SmartLink></li>)}</ul></div></div></section>;
}

/* The homepage is static HTML written by home/render.cjs at build time (header, main and footer included);
   prerender.mjs hands it over on globalThis and the browser never re-renders it. */
function Home({ locale }) {
  return <div id="top" dangerouslySetInnerHTML={{ __html: globalThis.__HOME_HTML__?.[locale] || "" }} />;
}

function PageHero({ eyebrow, title, intro }) {
  return <header className="page-hero wrap"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{intro}</p></header>;
}

function Breadcrumbs({ content, locale, page }) {
  if (page === "home") return null;
  const parent = page.startsWith("case:")
    ? { label: content.workPage.title, href: "/work/" }
    : null;
  const current = page.startsWith("case:")
    ? content.caseStudies[page.slice(5)]?.title
    : ({ work: content.workPage.title, research: content.researchPage.title, publications: content.publicationsPage.title, hire: content.hire.navLabel, about: content.aboutPage.title })[page];
  return <nav className="breadcrumbs wrap" aria-label={locale === "zh-TW" ? "階層導覽" : "Breadcrumb"}><ol><li><SmartLink href="/" locale={locale}>{locale === "zh-TW" ? "首頁" : "Home"}</SmartLink></li>{parent ? <li><SmartLink href={parent.href} locale={locale}>{parent.label}</SmartLink></li> : null}<li aria-current="page">{current}</li></ol></nav>;
}

function WorkPage({ content, locale }) {
  const W = content.workPage;
  return <><PageHero eyebrow={W.eyebrow} title={W.title} intro={W.intro} /><FlagshipCards content={content} locale={locale} /><OpenSource content={content} locale={locale} /><Documents content={content} /><Contact content={content} /></>;
}

function ResearchPage({ content, locale }) {
  const R = content.researchPage;
  const targets = ["human-evidence", "llm-evaluation", "governance-repair", "external-feedback"];
  const roles = ["human", "model", "validation", "environment"];
  const icons = [Users, GitCompareArrows, ShieldCheck, Waves];
  return <><PageHero eyebrow={R.eyebrow} title={R.title} intro={R.intro} />
    <section className="section research-program" aria-label={R.eyebrow}>
      <div className="wrap research-map"><ol>{R.questions.map((item, index) => { const Icon = icons[index]; return <li data-color-role={roles[index]} key={item.title}><a href={`#observatory-stage-${targets[index]}`}><Icon aria-hidden="true" size={22} /><h2>{item.title}</h2><p>{item.text}</p></a></li>; })}</ol></div>
      <div className="wrap"><RolesLegend content={content} /></div>
    </section>
    <Observatory content={content} locale={locale} />
    <section className="section research-methods"><div className="wrap two-column">
      <div><h2>{R.methodsTitle}</h2><ul>{R.methods.map((item) => <li key={item}>{item}</li>)}</ul></div>
      <div className="limits-panel"><h2>{R.limitsTitle}</h2><ul>{R.limits.map((item) => <li key={item}>{item}</li>)}</ul></div>
    </div></section>
    <Contact content={content} /></>;
}

function PublicationsPage({ content, locale }) {
  const P = content.publicationsPage;
  const groups = P.groups.filter((group) => group.entries.length);
  return (
    <>
      <PageHero eyebrow={P.eyebrow} title={P.title} intro={P.intro} />
      <div className="wrap publication-groups">
        {groups.map((group, groupIndex) => (
          <section className="publication-group" id={group.anchor} key={group.title} aria-labelledby={`pub-group-${groupIndex}`}>
            <h2 id={`pub-group-${groupIndex}`}>{group.title}</h2>
            <ol>
              {group.entries.map((entry) => {
                const preview = recordPreview(entry.links, locale);
                return (
                <li key={entry.id} data-work={entry.id} className={preview ? "has-preview" : undefined}>
                  <span className="record-year">{entry.year}</span>
                  <article>
                    {entry.status && <p className="status-label">{entry.status}</p>}
                    <h3>{entry.title}</h3>
                    {entry.summary && <p>{entry.summary}</p>}
                    {entry.citation && <p>{entry.citation}</p>}
                    {entry.links.length > 0 && (
                      <p className="record-links">
                        {entry.links.map((link) => <WorkResourceLink key={link.href} link={link} locale={locale} workTitle={entry.title} />)}
                      </p>
                    )}
                  </article>
                  {preview && <Preview preview={preview} href={preview.href} isPdf={preview.isPdf} title={entry.title} locale={locale} />}
                </li>
                );
              })}
            </ol>
          </section>
        ))}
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
    <PageHero eyebrow={A.eyebrow} title={A.title} intro={A.bio[0]} />
    <section className="section about-body">
      <div className="wrap about-layout">
        <figure><img src="/assets/portrait.jpg" width="560" height="751" alt={content.editorial.portraitAlt} loading="eager" /><figcaption>{content.hero.eyebrow}</figcaption></figure>
        <div className="prose">{A.bio.slice(1).map((text) => <p key={text}>{text}</p>)}<SmartLink className="button button-outline about-brief-link" href="/hire/" locale={locale}>{content.hire.primaryLabel}<ArrowRight aria-hidden="true" size={16} /></SmartLink><a className="button button-outline about-brief-link" href="#documents-title">{content.documents.title}<FileText aria-hidden="true" size={16} /></a></div>
      </div>
    </section>
    <section className="section" id="experience" aria-labelledby="experience-title"><div className="wrap">
      <h2 id="experience-title">{A.experienceTitle}</h2>
      <PathList lane={1} locale={locale} />
      <p className="path-more"><SmartLink className="text-link" href="/publications/" locale={locale}>{A.publicationsLink}<ArrowRight aria-hidden="true" size={16} /></SmartLink><SmartLink className="text-link" href="/#research-conferences" locale={locale}>{A.talksLink}<ArrowRight aria-hidden="true" size={16} /></SmartLink></p>
    </div></section>
    <section className="section" aria-labelledby="education-title"><div className="wrap">
      <h2 id="education-title">{A.educationTitle}</h2>
      <PathList lane={0} locale={locale} />
    </div></section>
    <section className="section" aria-labelledby="recognition-title"><div className="wrap">
      <h2 id="recognition-title">{A.recognitionTitle}</h2>
      <ol className="path-list path-compact">{[...experienceData.service, ...experienceData.awards].map(([when, en, zh, placeEn, placeZh]) => <li key={en}><p className="path-when">{when.split("|").at(locale === "zh-TW" ? -1 : 0)}</p><div><h3>{locale === "zh-TW" ? zh : en}</h3><p className="path-place">{locale === "zh-TW" ? placeZh : placeEn}</p></div></li>)}</ol>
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
    role: CASE_ROLES[slug].role,
  }));
  projects.push({ ...H.harnessProject, href: "/#household-spending", role: "governance" });
  const emailHref = `mailto:${content.contact.email}`;
  const skillRoles = ["engineering", "model", "context", "environment"];
  return <div className="hire-page">
    <header className="hire-hero wrap">
      <div>
        <p className="eyebrow">{H.eyebrow}</p>
        <h1>{H.title}</h1>
        <p className="hire-intro">{H.intro}</p>
        <div className="hire-hero-actions">
          <a className="button button-dark" href={resumeHref} download><Download aria-hidden="true" size={17} />{H.resumeLabel}</a>
          <a className="button button-outline" href={emailHref}><Mail aria-hidden="true" size={17} />{H.emailLabel}</a>
          <a className="text-link" href="#selected-projects">{H.evidenceTitle}<ArrowRight aria-hidden="true" size={15} /></a>
        </div>
      </div>
      <figure><img src="/assets/agu2026-photo-portrait.webp" width="360" height="480" alt={content.hero.imageAlt} /><figcaption>{content.hero.imageCaption}</figcaption></figure>
    </header>
    <section className="section hire-profile" aria-labelledby="hire-role-title"><div className="wrap"><div className="hire-split hire-role"><div><p className="hire-number">01</p><h2 id="hire-role-title">{H.roleFitTitle}</h2></div><p>{H.roleFitText}</p></div><div className="hire-section-title hire-own-title"><p className="hire-number">02</p><h2 id="hire-own-title">{H.ownTitle}</h2></div><ol className="hire-ownership">{H.own.map((item, index) => <li data-color-role={["human", "validation", "system"][index]} key={item.title}><span>0{index + 1}</span><div><h3>{item.title}</h3><p>{item.text}</p></div></li>)}</ol></div></section>
    <section id="selected-projects" className="section hire-evidence" aria-labelledby="hire-evidence-title">
      <div className="wrap">
        <div className="hire-section-title"><p className="hire-number">03</p><h2 id="hire-evidence-title">{H.evidenceTitle}</h2><p>{H.evidenceIntro}</p></div>
        <div className="hire-projects">
          {projects.map(({ title, href, role, status, summary }) => (
            <article className={`hire-project case-${role}`} key={href}>
              <p className="case-status">{status}</p>
              <h3>{title}</h3>
              <p>{summary}</p>
              <SmartLink className="text-link" href={href} locale={locale}>{H.projectLink}<ArrowRight aria-hidden="true" size={15} /></SmartLink>
            </article>
          ))}
        </div>
      </div>
    </section>
    <section className="section hire-fit" aria-labelledby="hire-fit-title"><div className="wrap hire-fit-grid"><div><div className="hire-section-title"><p className="hire-number">04</p><h2 id="hire-fit-title">{H.fitTitle}</h2><p>{H.fitIntro}</p></div><dl className="hire-skills">{H.skillGroups.map((group, index) => <div data-color-role={skillRoles[index]} key={group.label}><dt>{group.label}</dt><dd>{group.items.join(" · ")}</dd></div>)}</dl></div><aside className="hire-availability" aria-labelledby="hire-availability-title"><p className="hire-number">05</p><h2 id="hire-availability-title">{H.availabilityTitle}</h2><ul>{H.availability.map((item) => <li key={item}><Check aria-hidden="true" size={18} />{item}</li>)}</ul></aside></div></section>
    <RecruiterFitExplorer content={content} locale={locale} resumeHref={resumeHref} />
    <section id="contact" className="section hire-contact" aria-labelledby="hire-contact-title"><div className="wrap hire-split"><div><p className="hire-number">07</p><h2 id="hire-contact-title">{H.contactTitle}</h2><p>{H.contactText}</p></div><div className="hire-contact-actions"><a className="button button-dark" href={resumeHref} download><Download aria-hidden="true" size={17} />{H.resumeLabel}</a><a className="button button-outline" href={emailHref}><Mail aria-hidden="true" size={17} />{H.emailLabel}</a><SmartLink className="button button-outline" href="https://www.linkedin.com/in/wenyu-chiou" locale={locale}><Linkedin aria-hidden="true" size={17} />{H.linkedinLabel}</SmartLink></div></div></section>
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
      <p className="eyebrow">{C.eyebrow}</p>
      <h1>{C.title}</h1>
      <p className="case-lede">{C.lede}</p>
      <ul>{C.scale.map((item) => <li key={item}>{item}</li>)}</ul>
      <p className="case-resources">{C.links.map((link) => <WorkResourceLink key={link.href} link={link} locale={locale} workTitle={C.title} />)}</p>
    </header>
    <section className="section case-overview"><div className="wrap two-column">
      <div data-case-why><h2>{labels.why}</h2><p>{C.problem}</p></div>
      <div data-case-how><h2>{labels.built}</h2><p>{C.role}</p></div>
    </div></section>
    <section className="section case-learned"><div className="wrap" data-case-contribution>
      <h2>{labels.changed}</h2><p>{C.learned}</p>
      <p>{C.relevance}</p>
    </div></section>
    <section className="section case-method"><div className="wrap two-column">
      <div><h2>{labels.roleMethod}</h2><ol>{C.method.map((item) => <li key={item}>{item}</li>)}</ol></div>
      <div className="limits-panel"><h2>{labels.validation}</h2><h3>{labels.validationShort}</h3><ul>{C.validation.map((item) => <li key={item}>{item}</li>)}</ul><h3>{labels.limitations}</h3><ul>{C.limitations.map((item) => <li key={item}>{item}</li>)}</ul></div>
    </div></section>
    <EvidenceSlice content={content} locale={locale} slug={slug} />
    <section className="section"><div className="wrap"><SectionHead eyebrow={labels.artifact} title={labels.inspect} intro={C.artifact} id="artifact-title" /><CaseInteraction type={C.interaction} content={content} /></div></section>
    <Contact content={content} />
  </article>;
}

function SiteFooter({ content, locale }) {
  return <footer className="site-footer"><div className="wrap"><div><strong>{content.name}</strong><p>{content.footer.line}</p><SmartLink href="/about/" locale={locale}>{content.editorial.aboutLink}<ArrowRight aria-hidden="true" size={14} /></SmartLink></div><p>{content.footer.note}<br />© 2026 Wenyu Chiou</p></div></footer>;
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
      <h2 id={titleId}>{N.title}</h2>
      <p>{N.intro}</p>
    </div></> : <h3 className="sr-only" id={titleId}>{content.hire.askTitle}</h3>}
    <div className="navigator-suggestions" aria-label={N.label}>
      {inline ? suggestions.map((suggestion, index) => <a href={lp(suggestionFallbacks[index], locale)} data-navigator-query={suggestion} key={suggestion}><span>{suggestion}</span><ArrowRight aria-hidden="true" size={16} /></a>) : GUIDE_INTENTS.map(intent => intent.href
        ? <a key={intent.id} href={lp(intent.href, locale)} data-guide-collaboration><span>{intent.label[locale]}</span><ArrowUpRight aria-hidden="true" size={16} /></a>
        : <button type="button" data-guide-intent={intent.id} aria-pressed="false" key={intent.id}><span>{intent.label[locale]}</span><ArrowRight aria-hidden="true" size={16} /></button>)}
    </div>
    {!inline && <fieldset className="guide-depth"><legend>{N.depthLabel}</legend><button type="button" data-guide-depth="beginner" aria-pressed="true">{N.beginner}</button><button type="button" data-guide-depth="method" aria-pressed="false">{N.method}</button></fieldset>}
    {!inline && <p className="guide-context" data-guide-context hidden />}
    <form className="navigator-form" role="search" action={lp("/work/", locale)} method="get">
      <label className="sr-only" htmlFor={queryId}>{N.label}</label>
      <input id={queryId} name="query" type="search" placeholder={N.placeholder} maxLength="180" autoComplete="off" aria-describedby={`${queryId}-privacy`} />
      <p className="navigator-privacy" id={`${queryId}-privacy`}>{N.privacy}</p>
      <button className="navigator-submit" type="submit"><Search aria-hidden="true" size={18} /><span>{N.submit}</span></button>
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
      {inline ? <div className="navigator-inline-panel" aria-labelledby={titleId}>{frame}</div> : <dialog className="navigator-dialog" id="portfolio-navigator-dialog" aria-labelledby={titleId}><header className="navigator-header"><p className="eyebrow">{N.eyebrow}</p><button className="icon-button navigator-close" type="button" data-navigator-close aria-label={N.close} title={N.close}><X aria-hidden="true" size={18} /></button></header>{frame}</dialog>}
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
  return <><SiteHeader content={content} locale={locale} page={page} basePath={basePath} /><main id="main"><Breadcrumbs content={content} locale={locale} page={page} />{body}</main><SiteFooter content={content} locale={locale} /></>;
}
