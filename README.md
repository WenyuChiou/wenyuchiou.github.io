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

## What updates itself, and what to edit

| Content | How it updates | Where |
| --- | --- | --- |
| Stars and forks of my projects | Daily | `data/github.json` |
| Pull requests merged into other projects | Daily; a new project appears by itself with the pull request's title | `data/github.json`; optional summary in `home/prs.cjs` |
| A new public project of mine with 30+ stars and a GitHub description | Daily; joins the Work page | Optional bilingual copy: `openSource.repos` in `content.en.js` and `content.zh-TW.js`, then remove `"discovered": true` in `data/github.json` |
| Activity maps | Daily | `assets/commit-maps/` |
| Papers, preprints, research projects | By hand | `data/research-works.json` |
| Talks, posters, seminars | By hand | `data/conferences.json` |
| Experience, awards, service | By hand | `home/experience.cjs` |
| CV and résumé | By hand, then `npm run pdf` | `cv/*.html` |

The daily jobs are `refresh-website-github-stats.yml` and `refresh-commit-maps.yml`. Scheduled workflows run from the copy on `main`, so a change to either file has to reach `main` as well. A failed refresh publishes nothing and leaves the previous numbers online.

## Add a work

- Add one entry to [research-works.json](data/research-works.json). Use a new lowercase hyphenated `id` and choose `journals`, `manuscripts`, `preprints`, or `projects` for `category`. The Research record uses the entry's `title`, `year`, `status`, `citation`, and `links`.
- Give bilingual fields in the order `[English, Traditional Chinese]`. Add a `summary` to describe the research in the record and its homepage card. Include a `card` to show the work on the homepage. It can provide a shorter `title`, a shorter `summary`, and a few `findings`. Set `"onCard": true` on the links you also want on that card. Journal articles and manuscripts appear under Papers, and preprints and projects under Side Projects; `"tab": "papers"` in the `card` puts a preprint under Papers. Its bookmark uses the record's `id`.
- Each link has a bilingual `label` and an `href`. PDF file links and GitHub links get icons automatically. Use `"kind": "pdf"` for a publisher PDF whose URL has no file extension, or `"kind": "slides"` for a presentation link with a visible label. Keep local PDF files in `assets/`.
- Add seminars, posters and talks to [conferences.json](data/conferences.json). Start from an existing entry and supply its date, venue, and the materials you have. Use `seminars` for departmental talks and `talks` or `posters` for conference presentations. An optional `summary` pairs English and Chinese text. The homepage sorts all events by date. The research record groups seminars separately. Local PDFs get a download icon.
- Give each new PDF or tool a preview picture: `node scripts/make-preview.mjs assets/poster.pdf /assets/poster.pdf poster-name` (first page), or `node scripts/make-preview.mjs picture.png repo-name repo-name en` for a tool. The script writes `assets/previews/` and `data/previews.json`.
- Run `npm run build` and `npm test`, then check the English and Traditional Chinese pages.

## CV / resume PDFs

```bash
npm run pdf       # industry/academic x English/Traditional Chinese
```

Requires a local Chrome or Edge (auto-detected with an optional `CHROME_PATH` override). Edit `cv/academic.html` and `cv/academic.zh-TW.html` to update the public academic CVs. The build writes identical copies of the English CV to `assets/Wenyu_Chiou_Academic_CV_EN.pdf` and `assets/Wenyu_Chiou_Academic_CV.pdf` for the homepage, About page, and existing bookmarks. `assets/Wenyu_Chiou_AI_Research_Resume.pdf` is an older address that opens the current English industry résumé. The public files carry no phone number, and the build stops if one appears. The print styles are shared by all four HTML sources. The build checks for 2–4 pages per academic CV and 1–2 per industry résumé.

## Serve locally

```bash
python -m http.server 4173 --bind 127.0.0.1
```

## Deployment

GitHub Pages deploys from the **`standalone-portfolio`** branch (not `main`).
Deploying = merging the reviewed feature branch into `standalone-portfolio` and pushing — **only with explicit owner approval**. Only the daily number refresh publishes by itself.

## Layout

- `content.js` / `seo.js` — all site content + per-route metadata (single source of copy)
- `app.jsx` — page components (PAGES registry), hydrated per route via `data-page`
- `template.html` + `prerender.mjs` — static prerendering; `index.html` and `*/index.html` are **generated**
- `styles.css` — design tokens + components; self-hosted fonts in `assets/fonts/`
- `cv/` — CV/resume sources + PDF pipeline
- `scripts/check-copy.mjs` — fail-closed copy linter (runs inside every build)
