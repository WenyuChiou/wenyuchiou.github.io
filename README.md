# wenyuchiou.github.io

Personal site of Wenyu Chiou — Ph.D. candidate, Civil & Environmental Engineering, Lehigh University.

Static bilingual site: React 18 prerendered to 16 English and Traditional Chinese routes with esbuild, no CDN dependencies (fonts and scripts self-hosted), and fail-closed content linting on every build.

## Build

```bash
npm ci
npm run build     # bundle -> prerender 16 routes -> sitemap/robots -> hash-stamp -> copy linter
npm test          # route/locale/metadata/fact/PDF checks
npm run qa:browser
npm run qa:lighthouse
```

The build **fails** if `scripts/check-copy.mjs` finds a banned pattern, drifted canonical fact, leaked placeholder, or status-language violation in source files, built HTML, or the four PDFs.

## Add a work

- Add one entry to [research-works.json](data/research-works.json). Use a new lowercase hyphenated `id` and choose `journals`, `manuscripts`, `preprints`, or `projects` for `category`. The Research record uses the entry's `title`, `year`, `status`, `citation`, and `links`.
- Give bilingual fields in the order `[English, Traditional Chinese]`. Add a `summary` to describe the research in the record and its homepage card. Include a `card` to show the work on the homepage. It can provide a shorter `title`, a shorter `summary`, and a few `findings`. Set `"onCard": true` on the links you also want on that card. Its bookmark uses the record's `id`.
- Each link has a bilingual `label` and an `href`. PDF file links and GitHub links get icons automatically. Use `"kind": "pdf"` for a publisher PDF whose URL has no file extension, or `"kind": "slides"` for a presentation link with a visible label. Keep local PDF files in `assets/`.
- Add seminars, posters and talks to [conferences.json](data/conferences.json). Start from an existing entry and supply its date, venue, and the materials you have. Use `seminars` for departmental talks and `talks` or `posters` for conference presentations. An optional `summary` pairs English and Chinese text. The homepage sorts all events by date. The research record groups seminars separately. Local PDFs get a download icon.
- Run `npm run build` and `npm test`, then check the English and Traditional Chinese pages.

## CV / resume PDFs

```bash
npm run pdf       # industry/academic x English/Traditional Chinese
```

Requires a local Chrome or Edge (auto-detected with an optional `CHROME_PATH` override). Edit `cv/academic.html` and `cv/academic.zh-TW.html` to update the public academic CVs. The build writes identical copies of the English CV to `assets/Wenyu_Chiou_Academic_CV_EN.pdf` and `assets/Wenyu_Chiou_Academic_CV.pdf` for the homepage, About page, and existing bookmarks. The print styles are shared by all four HTML sources. The build checks for 2–4 pages per academic CV and 1–2 per industry résumé.

## Serve locally

```bash
python -m http.server 4173 --bind 127.0.0.1
```

## Deployment

GitHub Pages deploys from the **`standalone-portfolio`** branch (not `main`).
Deploying = merging the reviewed feature branch into `standalone-portfolio` and pushing — **only with explicit owner approval**. Nothing in this repo auto-deploys.

## Layout

- `content.js` / `seo.js` — all site content + per-route metadata (single source of copy)
- `app.jsx` — page components (PAGES registry), hydrated per route via `data-page`
- `template.html` + `prerender.mjs` — static prerendering; `index.html` and `*/index.html` are **generated**
- `styles.css` — design tokens + components; self-hosted fonts in `assets/fonts/`
- `cv/` — CV/resume sources + PDF pipeline
- `scripts/check-copy.mjs` — fail-closed copy linter (runs inside every build)
