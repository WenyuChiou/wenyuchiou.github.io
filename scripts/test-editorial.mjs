import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CONTENT, PAGE_DEFINITIONS } from '../content.js';

test('a published GitHub snapshot cannot move backwards or be rewritten at the same timestamp', (t) => {
  const data = JSON.parse(readFileSync('data/github.json', 'utf8'));
  const dir = mkdtempSync(join(tmpdir(), 'portfolio-snapshot-'));
  const file = join(dir, 'previous.json');
  t.after(() => { unlinkSync(file); rmdirSync(dir); });
  function compare(previous) {
    writeFileSync(file, JSON.stringify(previous));
    return spawnSync(process.execPath, ['scripts/verify-site.mjs', '--previous-github', file], { encoding: 'utf8' });
  }
  assert.equal(compare(data).status, 0);
  const changed = structuredClone(data);
  Object.values(changed.repositories)[0].stars += 1;
  const collision = compare(changed);
  assert.equal(collision.status, 1);
  assert.match(collision.stderr, /same timestamp/);
  const later = compare({ ...data, checkedAt: new Date(Date.parse(data.checkedAt) + 1000).toISOString() });
  assert.equal(later.status, 1);
  assert.match(later.stderr, /as recent/);
});
import profileLinks from '../data/profile-links.json' with { type: 'json' };
import { NAVIGATOR_INDEX } from '../navigator-data.js';
import { LEGACY_REDIRECTS } from '../seo.js';
import { GUIDE_EVIDENCE } from '../guide-evidence.js';
import { FEATURE_CONTENT } from '../feature-content.js';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const { TILE, TOP, TINTS, ratio } = createRequire(import.meta.url)('../home/tiles.cjs');
test('homepage tiles keep their text at 4.5:1 or better', () => {
  for (const [background, ...inks] of [TILE, TOP, ...TINTS]) for (const ink of inks) assert.ok(ratio(background, ink) >= 4.5, `${background} ${ink}`);
});

test('both locales keep four primary destinations and two application contexts', () => {
  for (const content of Object.values(CONTENT)) {
    assert.deepEqual(content.nav.map(item => item.href), ['/work/', '/research/', '/publications/', '/about/', '/about/#documents-title']);
    assert.equal(content.editorial.contexts.length, 2);
    assert.equal(content.hero.primary.href, '#selected-work');
    assert.equal(content.hero.secondary.href, '#decision-provenance');
    assert.doesNotMatch(JSON.stringify(content.hero), /937|52,141|\bCPT\b/);
    assert.deepEqual(Object.keys(content.editorial.limits), content.flagship.items.map(item => item.slug));
  }
  assert.equal(PAGE_DEFINITIONS.length * 2, 16);
});

test('the homepage is complete without JavaScript and loads only its own stylesheet and script', () => {
  for (const prefix of ['', 'zh/']) {
    const html = readFileSync(`${prefix}index.html`, 'utf8');
    for (const id of ['research', 'cv', 'projects', 'activity', 'contact']) assert.ok(html.includes(`<section id="${id}">`), `${prefix}index.html: section ${id}`);
    for (const page of ['work/', 'work/floodabm/', 'research/', 'publications/', 'hire/', 'about/']) assert.ok(html.includes(`href="/${prefix}${page}"`), `${prefix}index.html: link to ${page}`);
    assert.ok(html.includes(`href="${prefix ? '/' : '/zh/'}" hreflang=`), 'language switch links to the other homepage');
    assert.match(html, /<link rel="stylesheet" href="\/assets\/home\/home\.css\?v=[a-f0-9]{8}">/);
    assert.match(html, /<script defer src="\/assets\/home\/home\.js\?v=[a-f0-9]{8}"><\/script>/);
    assert.match(html, /rel="preload" href="\/assets\/fonts\/bricolage-grotesque-latin-wght-normal\.woff2" as="font"/);
    assert.doesNotMatch(html, /href="\/(styles|editorial)\.css|interactions\.css|inner\.css/);
    assert.doesNotMatch(html, /class="recruiter-fit-teaser"/);
  }
  for (const page of ['work/', 'zh/work/floodabm/', 'about/']) {
    const html = readFileSync(`${page}index.html`, 'utf8');
    assert.match(html, /href="\/editorial\.css\?v=[a-f0-9]+"/);
    assert.match(html, /href="\/assets\/home\/inner\.css\?v=[a-f0-9]{8}"/);
    assert.doesNotMatch(html, /home\.css|class="theme-button/);
  }
});

test('the homepage and About show all public profiles in both languages', () => {
  const profiles = Object.values(profileLinks);
  assert.deepEqual(profiles.map(({ label }) => label), ['GitHub', 'LinkedIn', 'Google Scholar', 'ORCID', 'Threads']);
  for (const prefix of ['', 'zh/']) {
    for (const page of ['index.html', 'about/index.html']) {
      const file = prefix + page;
      const html = readFileSync(file, 'utf8');
      const contact = html.match(/<section id="contact"[\s\S]*?<\/section>/)?.[0] ?? '';
      const links = [...contact.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
      for (const { label, href } of profiles) {
        const matches = links.filter(([, url]) => url.replaceAll('&amp;', '&') === href);
        assert.equal(matches.length, 1, file + ': one matching link to ' + label + ' (' + href + ')');
        assert.ok(matches[0][2].includes(label), file + ': visible label for ' + label);
      }
    }
  }
});

test('recruiter and publications destinations remain in the prerendered site', () => {
  for (const prefix of ['', 'zh/']) {
    const html = readFileSync(`${prefix}about/index.html`, 'utf8');
    assert.match(html, /\/hire\//);
    assert.match(html, /\/publications\//);
    assert.doesNotMatch(html, /\bCPT\b/);
  }
});

test('unapproved articles are withdrawn without claiming authorship or breaking old links', () => {
  assert.ok(!NAVIGATOR_INDEX.records.some(record => record.id === 'articles'));
  const sitemap = readFileSync('sitemap.xml', 'utf8');
  assert.doesNotMatch(sitemap, /\/articles\//);
  const withdrawn = Object.entries(LEGACY_REDIRECTS).filter(([path]) => path.includes('/articles/'));
  assert.equal(withdrawn.length, 8);
  for (const [path, target] of withdrawn) {
    const html = readFileSync(`${path.slice(1)}index.html`, 'utf8');
    assert.match(html, /name="robots" content="noindex,follow"/);
    assert.ok(html.includes(`content="0;url=${target}"`));
    assert.doesNotMatch(html, /TechArticle|article-byline|article-body/);
  }
  for (const prefix of ['', 'zh/']) {
    const html = readFileSync(`${prefix}index.html`, 'utf8');
    assert.doesNotMatch(html, /href="[^"]*\/articles\/|In preparation|Research prototype · archived/);
  }
});

test('case introductions give the finding, then why and how, before technical exhibits', () => {
  for (const prefix of ['', 'zh/']) {
    for (const slug of ['human-grounded-llm-evaluation', 'floodabm']) {
      const html = readFileSync(`${prefix}work/${slug}/index.html`, 'utf8');
      const why = html.indexOf('data-case-why');
      const how = html.indexOf('data-case-how');
      const contribution = html.indexOf('data-case-contribution');
      assert.ok(contribution > 0 && why > contribution && how > why);
      assert.ok(how < html.indexOf('id="artifact-title"'));
      assert.ok(html.indexOf('class="btns case-resources"') > 0 && html.indexOf('class="btns case-resources"') < contribution);
      if (slug === 'floodabm') {
        const hero = html.slice(html.indexOf('class="case-hero'), contribution);
        assert.match(hero, /937/);
        assert.match(hero, /52,141/);
        assert.match(hero, /href="https:\/\/github\.com\/WenyuChiou\/FLOODABM"/);
      }
      assert.doesNotMatch(html, /In preparation|Research prototype · archived|研究原型 · 已封存|撰寫中|準備釋出/);
    }
    const evaluation = readFileSync(`${prefix}work/human-grounded-llm-evaluation/index.html`, 'utf8');
    const visibleCopy = evaluation.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, ' ');
    assert.doesNotMatch(visibleCopy, /\b937\b/);
    assert.match(evaluation, prefix ? /投保意願/ : /willingness to buy insurance/);
    assert.match(evaluation, prefix ? /不代表因果/ : /not causal effects/);
  }
});

test('the WAGF page is taken down: no route, no sitemap entry, its old address and the old article redirect to the Research stage, no built page links to it', () => {
  assert.ok(!PAGE_DEFINITIONS.some(page => page.id === 'case:wagf' || page.path.includes('wagf')), 'case:wagf route must not exist');
  for (const content of Object.values(CONTENT)) assert.ok(!content.flagship.items.some(item => item.slug === 'wagf'));
  const sitemap = readFileSync('sitemap.xml', 'utf8');
  assert.ok(!sitemap.includes('/work/wagf/'));
  for (const prefix of ['', 'zh/']) {
    const stub = readFileSync(`${prefix}work/wagf/index.html`, 'utf8');
    assert.match(stub, /<meta name="robots" content="noindex,follow">/);
    assert.ok(!stub.includes('id="root"') && !stub.includes('app.bundle'), 'the old address must be a redirect stub, not a page');
  }
  for (const [from, to] of [
    ['/work/wagf/', '/research/#observatory-stage-governance-repair'],
    ['/zh/work/wagf/', '/zh/research/#observatory-stage-governance-repair'],
    ['/articles/why-governed-agents-need-validators-before-state-changes/', '/research/#observatory-stage-governance-repair'],
    ['/zh/articles/why-governed-agents-need-validators-before-state-changes/', '/zh/research/#observatory-stage-governance-repair']
  ]) {
    assert.equal(LEGACY_REDIRECTS[from], to);
    assert.ok(readFileSync(`${from.slice(1)}index.html`, 'utf8').includes(`url=${to}"`));
  }
  const offenders = [];
  const walk = dir => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', '.git', '.ai', 'worker'].includes(entry.name)) continue;
      const full = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'index.html' && readFileSync(full, 'utf8').includes('work/wagf')) offenders.push(full);
    }
  };
  walk('.');
  assert.deepEqual(offenders, []);
});

test('every internal link that names a section lands on a page and an anchor that exist', () => {
  const pageFile = path => (path === '/' ? 'index.html' : `${path.slice(1)}${path.endsWith('/') ? '' : '/'}index.html`);
  const cache = new Map();
  const idsOf = file => {
    if (!cache.has(file)) cache.set(file, new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map(match => match[1])));
    return cache.get(file);
  };
  const missing = [];
  const check = (href, from, origin = '/') => {
    const [path, hash] = href.split('#');
    if (/^(https?:|mailto:)/.test(path) || (hash && hash.startsWith('trace='))) return;
    const file = pageFile(path || origin);
    let ids;
    try { ids = idsOf(file); } catch { missing.push(`${from}: ${href} has no page ${file}`); return; }
    if (hash && !ids.has(hash)) missing.push(`${from}: ${href} has no id "${hash}" in ${file}`);
  };
  const zh = href => (href.startsWith('/zh/') ? href : href === '/' ? '/zh/' : `/zh${href}`);
  const internal = [
    ...NAVIGATOR_INDEX.records.map(record => [record.href, `navigator record ${record.id}`]),
    ...GUIDE_EVIDENCE.map(record => [record.href, `guide evidence ${record.id}`]),
    ...Object.entries(FEATURE_CONTENT.en.provenance.lenses).map(([id, lens]) => [lens.caseHref, `workbench lens ${id}`]),
  ].filter(([href]) => href.startsWith('/'));
  assert.ok(internal.length >= 10, 'the data sources must still expose their internal links');
  for (const [href, from] of internal) { check(href, from); check(zh(href), `${from} (zh)`); }
  for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) check(to, `redirect ${from}`);
  const walk = dir => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', '.git', '.ai', 'worker', 'docs', 'outputs'].includes(entry.name)) continue;
      const full = dir === '.' ? entry.name : `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'index.html') {
        const origin = `/${full.slice(0, -'index.html'.length)}`;
        for (const match of readFileSync(full, 'utf8').matchAll(/href="([^"]*#[^"]+)"/g)) check(match[1], `built page ${full}`, origin);
      }
    }
  };
  walk('.');
  assert.deepEqual(missing, []);
});

test('the homepage collapses tab panels only where its script runs, and the page policy allows every inline script by hash', () => {
  const css = readFileSync('assets/home/home.css', 'utf8');
  assert.ok(css.includes('.scripted [data-panel]:not(.on){display:none!important}'), 'panel hiding is scoped to .scripted');
  assert.doesNotMatch(css, /(^|[},])\[data-panel\]:not\(\.on\)\{display:none/, 'no unscoped rule hides inactive panels');
  assert.match(readFileSync('assets/home/home.js', 'utf8'), /classList\.add\("js","scripted"\)/);
  for (const prefix of ['', 'zh/']) {
    const html = readFileSync(`${prefix}index.html`, 'utf8');
    const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
    const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
    const flag = inline.filter(code => code.includes('"scripted"'));
    assert.equal(flag.length, 1, `${prefix}index.html: one inline script marks the page as scripted`);
    assert.ok(html.indexOf(flag[0]) < html.indexOf('/assets/home/home.css'), 'the mark is set before the stylesheet applies');
    assert.match(flag[0], /DOMContentLoaded[\s\S]*classList\.contains\("js"\)\|\|r\.classList\.remove\("scripted"\)/, 'the mark is withdrawn when the homepage script did not run');
    for (const code of inline) assert.ok(policy.includes(`'sha256-${createHash('sha256').update(code).digest('base64')}'`), `${prefix}index.html: inline script is allowed by its hash`);
    assert.doesNotMatch(policy, /'unsafe-inline'/);
    assert.equal((html.match(/<h3 class="so">/g) || []).length, 2, 'two static labels for the experience panels');
    assert.equal((html.match(/<b class="so">/g) || []).length, 4, 'four static labels for the research-loop captions');
    assert.deepEqual([...html.matchAll(/ data-td="([a-z]+)"/g)].map(match => match[1]), ['caws', 'phd', 'ra', 'ncdr', 'ms', 'sinica', 'bs'], 'timeline stops are written newest first, the order the static layout shows');
    for (const name of ['dam', 'snake']) assert.match(html, new RegExp(`<img class="a5f" src="/assets/commit-maps/activity-${name}\\.svg" alt="[^"]{20,}" width="1240" height="\\d+" loading="lazy"`));
  }
  for (const page of ['work/', 'zh/about/']) assert.doesNotMatch(readFileSync(`${page}index.html`, 'utf8'), /"scripted"/, 'inner pages carry no homepage flag');
});

test('the research page shows the field visit photos, and no published photo carries where it was taken', () => {
  for (const [file, words] of [['research/index.html', 'Passaic River Basin, NJ · May 2026'], ['zh/research/index.html', 'Passaic 河流域勘查 · 2026 年 5 月']]) {
    const html = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.match(html, /<img src="\/assets\/field-visit-2026\.webp" width="960" height="720" alt="[^"]{15,}"/);
    assert.ok(html.includes(words), `${file}: the photo needs its place and date`);
    assert.equal((html.match(/<img src="\/assets\/kuma-[a-z-]+-2026\.webp" width="960" height="720" loading="lazy" alt="[^"]{15,}"/g) || []).length, 3, `${file}: three Kuma River photos, each described`);
  }
  for (const name of ['field-visit-2026.webp', 'kuma-flood-mark-2026.webp', 'kuma-new-lots-2026.webp', 'kuma-dam-2026.webp', 'agu2026-photo.webp', 'agu2026-photo-portrait.webp', 'portrait.jpg']) {
    const bytes = readFileSync(new URL(`../assets/${name}`, import.meta.url));
    assert.ok(!bytes.includes('EXIF') && !bytes.includes('Exif\0\0'), `${name}: remove the camera and location data`);
  }
});

test('the tool cards fill every row for any number of tools, and only the later ones shrink on phones', () => {
  const source = readFileSync('app.jsx', 'utf8').match(/function toolShapes\(count\) \{[\s\S]*?\n\}/)[0];
  const toolShapes = new Function(`${source}; return toolShapes;`)();
  const width = { wide: 6, half: 3, third: 2 };
  for (let count = 0; count <= 24; count += 1) {
    const shapes = toolShapes(count);
    assert.equal(shapes.length, count);
    let used = 0;
    for (const shape of shapes) { used += width[shape]; assert.ok(used <= 6, `${count} tools: a card does not fit its row`); if (used === 6) used = 0; }
    assert.equal(used, 0, `${count} tools: the last row has a gap`);
  }
  for (const page of ['work/index.html', 'zh/work/index.html']) {
    const rows = [...readFileSync(page, 'utf8').matchAll(/<article class="blk repo-row ([^"]*)"/g)].map(match => match[1].split(' '));
    assert.deepEqual(rows.map(names => names[0]), toolShapes(rows.length).map(shape => `is-${shape}`));
    assert.deepEqual(rows.map(names => names.includes('is-small')), rows.map((_, index) => index > 2));
  }
});

test('no text is set smaller than 13 pixels', () => {
  const styles = ['home/css', 'features/provenance', 'features/editorial'].flatMap(folder => readdirSync(folder).filter(name => name.endsWith('.css')).map(name => `${folder}/${name}`));
  for (const file of styles) {
    const css = readFileSync(file, 'utf8');
    const sizes = [...css.matchAll(/(?:font-size:\s*|font:\s*(?:[a-z]+ )?\d{3} )(\d*\.?\d+)(px|rem)/g)].map(([rule, size, unit]) => ({ rule, pixels: Number(size) * (unit === 'rem' ? 16 : 1) }));
    assert.deepEqual(sizes.filter(({ pixels }) => pixels > 0 && pixels < 13).map(({ rule }) => rule), [], `${file} has text that is too small to read`);
  }
});
