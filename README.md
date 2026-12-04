# Rayen Zalila — portfolio ("Compiled")

The personal site of Rayen Zalila, software engineering student at École Polytechnique de Sousse.
English and French, dark ("ink") and light ("paper") themes.

## The concept

The site is a program, and scrolling it compiles me. It opens on a source file, `rayen.zl`, and
each section is a stage of a compiler:

| #   | Stage   | Section                 | What it shows                                                  |
| --- | ------- | ----------------------- | -------------------------------------------------------------- |
| 00  | Source  | Hero                    | Name and role written in a tiny made-up language, typed live   |
| 01  | Lex     | About                   | The bio split into tokens that reassemble into prose           |
| 02  | Parse   | Stack                   | Skills as a syntax tree; hover a tool to see where it was used |
| 03  | Compile | Work                    | Projects as build artifacts, each with a short page            |
| 04  | Link    | Experience & leadership | A `git log` with branches for parallel roles                   |
| 05  | Run     | Contact                 | `$ ./rayen --hire`, a terminal that is the real contact form   |

The concept is real code, not decoration: the hero is highlighted by a small lexer
(`src/lib/lexer`), the ⌘K palette ranks content with a hand-written BM25 (`src/lib/bm25`), and
the skills tree is laid out from data (`src/lib/ast`).

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript (strict) · Tailwind CSS v4 · next-intl ·
GSAP + ScrollTrigger and Lenis (scroll), Motion (micro-interactions) · cmdk · react-hook-form +
zod · Resend (email) · optional Upstash Redis (rate limit) · Vercel Analytics + Speed Insights ·
Vitest + Playwright (with axe-core) · pnpm.

## Run it

Requires Node 20+ and pnpm (the version is pinned in `package.json`: run `corepack enable` once).

```bash
pnpm install
cp .env.example .env.local   # optional for local work, see below
pnpm dev                     # http://localhost:3000
```

| Command          | What it does                                                      |
| ---------------- | ----------------------------------------------------------------- |
| `pnpm dev`       | Dev server with hot reload                                        |
| `pnpm build`     | Production build                                                  |
| `pnpm start`     | Serve the production build                                        |
| `pnpm lint`      | ESLint                                                            |
| `pnpm typecheck` | Route types + `tsc --noEmit`                                      |
| `pnpm test`      | Unit tests (Vitest): lexer, BM25, AST, routes, contact, CV ↔ .tex |
| `pnpm test:e2e`  | Playwright on the production build (run `pnpm build` first)       |

The e2e suite starts its own `next start` on port 3200 and uses your installed Chrome. It covers
both locales, theme persistence, the palette, project pages, contact validation, axe (WCAG 2.2
AA) in both themes, a keyboard-only pass, reduced motion, no-JS rendering and overflow at
360 / 768 / 1280 / 1920 px.

## Environment variables

All optional locally: without the Resend variables, the contact form logs the message instead of
sending it.

| Variable                                              | Purpose                                                                                                             |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY`                                      | Resend API key (`re_…`) for the contact form                                                                        |
| `CONTACT_TO_EMAIL`                                    | Inbox that receives contact messages                                                                                |
| `CONTACT_FROM_EMAIL`                                  | Sender, e.g. `Rayen Zalila <hello@your-domain>` (a domain verified in Resend)                                       |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Shared rate limit across serverless instances; without them an in-memory limit is used                              |
| `NEXT_PUBLIC_SITE_URL`                                | Public origin for canonical URLs, hreflang, sitemap and share images. On Vercel it falls back to the production URL |
| `CONTACT_DRY_RUN`                                     | `1` = never send email (the e2e tests set it)                                                                       |

`.env.example` has the same list with comments. Never commit `.env.local`.

## Add a project

Everything comes from typed data, validated with zod at build time.

1. **Data.** Add an entry to `src/data/projects.ts`: `slug`, `name`, `monogram`, `oneLiner`,
   3–5 `features` (en + fr), `stack` (tool ids from `src/data/skills.ts`; add a tool there first
   if it's new), `role`, `roleShort`, `year`, `status` (`shipped` / `in-build` / `completed`),
   `targets` (`web` / `mobile` / `data`), `featured`, `codePublic` and `links`.
   Exactly three projects must be `featured: true`, or the build fails and says so.
2. **Images (optional).** Put screenshots in `public/work/<slug>/` and list them in `images`
   (gallery order) with width, height and alt text in both languages; the `shots()` helper does
   this for 1780×930 exports. `card: { cover, hover }` picks the card's two images (default: the
   first two). `video: { src, poster }` adds a demo video above the gallery. With no images, a
   generated pattern is used.
3. **Done.** The card, the project page `/en/work/<slug>` and `/fr/work/<slug>`, its share
   image, the sitemap, the palette search, the "used in" links of the skills tree and the 404
   routing (`src/lib/routes`) all pick the new slug up automatically.

Longer write-ups in MDX (`content/work/<slug>.<locale>.mdx`) are planned as an option in
CLAUDE.md but not set up: project pages are data-only for now.

## Update the CV

The CV exists three times, kept in sync: the LaTeX sources (`cv-source/*.tex`), the PDFs built
from them (`public/cv/rayen-zalila-cv-{en,fr}.pdf`), and `src/data/cv.ts`, which the `/cv` page
renders as an A4 sheet in the same style. To change it, edit the `.tex`, rebuild the PDF
(see `cv-source/README.md`), and make the same edit in `cv.ts`; `pnpm test` fails if the text
of the two differs. `/en/cv?lang=fr` shows the French CV inside the English site.

## Deploy (Vercel)

1. Push to GitHub, then on vercel.com: **Add New → Project → import the repo**. The defaults
   are right (framework Next.js, `pnpm install`, `pnpm build`).
2. **Settings → Environment Variables**: add the variables above for Production (and Preview if
   you want the form to work on previews).
3. **Settings → Domains**: add your domain and follow the DNS records Vercel shows.
4. **Analytics** and **Speed Insights** tabs: click Enable. The packages are already installed
   and mounted in the root layout.
5. Every push to `main` deploys to production; every other branch gets a preview URL.

## Project layout

```
src/app/[locale]/(site)/page.tsx     one-page compile journey
src/app/[locale]/work/[slug]/        project pages + share image
src/app/[locale]/cv/                 the CV sheet (?lang=en|fr), from src/data/cv.ts
src/app/[locale]/segfault/           the "segmentation fault" 404 (served by src/proxy.ts)
src/app/actions/contact.ts           contact Server Action
src/components/{chrome,sections,motion,ui}/
src/lib/{lexer,bm25,ast,routes,seo,contact,…}/
src/data/                            profile, skills, experience, projects, cv
cv-source/                           LaTeX sources of the PDFs in public/cv/
messages/{en,fr}.json                every UI string
e2e/                                 Playwright tests
```

## Credits

Fonts: Clash Display and General Sans (Fontshare, ITF Free Font License), Geist Mono (Vercel,
SIL OFL 1.1; subset for the web in `src/fonts`), Latin Modern for the CV sheet (GUST e-foundry,
GUST Font License; subset in `src/fonts/cv`). CV layout: Jake's Resume by Jake Gutierrez (MIT).
