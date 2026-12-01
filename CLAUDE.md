# CLAUDE.md — Rayen Zalila · Portfolio

This file is the project bible. Read it fully before every task. If a request conflicts with it, ask me before deviating.

## Who this is for

- Owner: **Rayen Zalila**, 3rd-year Software Engineering student (Licence en Génie Logiciel), École Polytechnique de Sousse, Tunisia.
- Positioning: **software engineer only.** No graphic design, video, trading or social-media work anywhere on the site.
- **This is a general portfolio**, not built for one job, one company or one application. Anyone (clients, companies, schools, other developers) should get it at a glance.
- No single project or employer dominates. Every project gets the same weight and format.
- Goal: a visitor understands in 10 seconds that I'm a strong software engineer, and in 1 minute sees what I can build. **Show, don't tell:** visuals, stack and links over long text. No storytelling, no long write-ups.
- I'm still learning parts of this stack. When you make a non-obvious technical choice, explain it in 2–3 lines. Ask me questions when content or direction is unclear — never invent facts about me.

## The concept: "Compiled"

The portfolio is a program, and scrolling it compiles me.

- The site opens on a source file, `rayen.zl`, showing my name and role as code. As you scroll, the page runs through the stages of a compiler, and each stage is a section:

| #   | Stage   | Section                 | Metaphor                                                                                                                                          |
| --- | ------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 00  | Source  | Hero                    | My identity written as source code in a fake mini-language ("zl")                                                                                 |
| 01  | Lex     | About                   | A short intro split into highlighted tokens (`IDENT Rayen`, `NUMBER 21`, `STRING "Sousse"`, `KEYWORD builds`) that reassemble into readable prose |
| 02  | Parse   | Stack                   | Skills drawn as an Abstract Syntax Tree: root → domains → tools; hover a node to see the projects that use it                                     |
| 03  | Compile | Work                    | Projects are "build artifacts": each card shows build status, stack, a visual, and opens a short project page                                     |
| 04  | Link    | Experience & leadership | A `git log`-style timeline: commits = roles, branches = parallel roles, tags = milestones                                                         |
| 05  | Run     | Contact                 | A terminal prompt `$ ./rayen --hire` that becomes the real contact form                                                                           |

- The concept is not decoration: the hero tokenizer is a real tiny lexer written in TypeScript, the command palette search really ranks the site's content, and the skills tree is generated from data, not hand-drawn.
- A **pipeline progress rail** (Lex → Parse → Compile → Link → Run) is the main navigation and shows where you are.
- An **IDE-style status bar** sits at the bottom of the screen: current stage, line/col (= scroll position), local time in Sousse, language toggle, theme toggle, motion toggle, and a green "● open to opportunities" status.
- Do NOT copy layouts from other portfolios (no book/chapter metaphor, no dashboard board, no robot hero). The compiler concept must stay consistent everywhere, including the 404 page, loading states and the footer.

## Layout reference: `design/mockup.html` (follow it exactly)

`design/mockup.html` is the approved mockup of the homepage. **Reproduce its structure exactly**: same section order, same components in each section, same hierarchy and placement:

1. Sticky top bar: `<rz/>` mark · stage rail (00 source → 05 run) · ⌘K button · `./hire --rayen` CTA
2. 00 Source hero: giant name + subtitle + 2 CTAs on the left, `rayen.zl` editor with highlighted code and build log on the right
3. Stage divider line ("✓ source loaded ── next: lex")
4. 01 Lex: token chips + bio paragraphs + "view as tokens" toggle on the left, `symbol_table` card on the right
5. 02 Parse: skills tree (root → 6 domains → tools) with the "used in" side panel
6. 03 Compile: filter chips, 3 featured artifact cards, then the "other artifacts" table
7. 04 Link: `git log --experience` rows with branch graph, hash, dates, role, diff lines
8. 05 Run: big heading, terminal-style form on the left, contact links column on the right
9. Footer (`exit 0`) and the sticky IDE status bar at the bottom
   The mockup is static and uses stand-in fonts. Keep its layout, and add on top of it the real fonts, animations, interactions, i18n and responsiveness described in this file. Open it in the browser and compare section by section at the end of every task. Don't add, remove or reorder sections unless I ask.

## Visual identity (fresh — no Rayvn branding, no mascot, no raven)

**Themes:** dark "Ink" (default) and light "Paper". Respect `prefers-color-scheme` on first visit, then remember the choice.

**Colour tokens** (define as CSS variables, map in Tailwind):

- Ink theme: `--bg #0C0C0E`, `--surface #141418`, `--surface-2 #1C1C22`, `--line #2A2A33`, `--text #ECE9E2`, `--muted #8A8794`
- Paper theme: `--bg #F4F2EC`, `--surface #FFFFFF`, `--surface-2 #EAE7DF`, `--line #D6D2C8`, `--text #141418`, `--muted #6B6875`
- `--signal #FF4D2E` (vermilion) — the one accent: CTAs, active stage, cursor caret, focus rings
- Syntax colours, used as the _only_ secondary colours and always with meaning (token types, categories):
  `--kw #B48CFF` (keyword), `--str #7FD48A` (string), `--num #FFB547` (number), `--fn #5EC8FF` (function), `--cm #6E6B78` (comment)
- Every text/background pair must pass WCAG AA. Check the light theme separately and darken syntax colours there if needed.

**Typography:**

- Display: **Clash Display** (Fontshare, self-hosted) — huge, tight tracking, used sparingly.
- Body: **General Sans** (Fontshare, self-hosted).
- Code/labels/UI chrome: **Geist Mono** (`geist` package).
- Load with `next/font/local`, `display: swap`, subset to Latin + Latin-ext (French accents).
- Scale: fluid `clamp()` sizes; hero name ~10vw on desktop, sized like the mockup and capped by its column width so it never crowds the editor (the editor stays full strength, never dimmed).

**Look & feel:** precise, engineered, calm. Thin 1px lines, a faint 8px baseline grid visible in the background, monospace labels like `// 03 — compile`, line numbers in the gutter of sections. Generous whitespace. No glassmorphism, no purple-blue gradients, no generic stock 3D blobs, no emojis in UI.

## Motion rules

- Libraries: **GSAP + ScrollTrigger** for scroll choreography, **Motion (framer-motion)** for component micro-interactions, **Lenis** for smooth scrolling.
- Every animation must have a purpose (show a stage of compilation, give feedback, guide the eye).
- Respect `prefers-reduced-motion` AND the status-bar motion toggle: when off, show final states instantly, no scroll-jacking, no Lenis.
- Never block content behind an animation; the page must be fully readable with JS disabled (server-rendered text).
- Target 60fps; animate only `transform` and `opacity`; no layout thrash.

## Tech stack

- **Next.js (latest stable, App Router) + TypeScript (strict)** — `src/` directory.
- **Tailwind CSS v4** with tokens from CSS variables.
- **next-intl** for i18n — locales `en` (default) and `fr`, routes `/en/...` and `/fr/...`, all UI strings in `messages/en.json` and `messages/fr.json`. No hard-coded user-facing strings.
- **Content:** short project pages generated from typed data, with optional MDX in `content/work/{slug}.{en|fr}.mdx` only if I want extra text, plus typed data files in `src/data/` (profile, skills, experience, projects). Validate with **zod**.
- **Forms:** react-hook-form + zod, Next.js Server Action, email via **Resend**, honeypot + simple rate limiting.
- **Command palette:** `cmdk`.
- **Icons:** `lucide-react`.
- **Analytics:** `@vercel/analytics` + `@vercel/speed-insights`.
- **Deploy:** Vercel.
- **Quality:** ESLint + Prettier, `pnpm` as package manager, Playwright for a few smoke tests.

## Adding a dependency (do it fully — I must never see "Module not found")

Whenever you add (or remove) a package:

1. Run `pnpm add <pkg>` (`pnpm add -D` for types/tooling) **in this project folder**, never a temp folder, so it lands in `package.json`, `pnpm-lock.yaml` and this project's `node_modules`.
2. Check it's really installed: `node_modules/<pkg>/package.json` exists.
3. Restart the dev server yourself: stop whatever listens on `:3000` (only if it's this project's `next dev`), delete `.next`, start `pnpm dev` again.
4. Open the page in the browser and confirm it loads with no build error before saying you're done.

## Content rules

- Only real facts I gave you or that are in `src/data/`. If something is missing, leave a clearly marked `TODO(rayen):` and tell me.
- Tone: confident, concrete, short sentences. Numbers and decisions over adjectives. No "passionate developer" clichés.
- Every project page is short and visual: **one-line pitch → screenshots/gallery → what it does (3–5 key features) → stack → my role → links**. No problem/solution stories, no "what broke" sections, no long write-ups. Don't ask me for stories.
- French copy must be natural French, not a literal translation.
- Keep the interview short: per project I only need name, one-liner, features, stack, role, year, links, images. If something's missing, mark TODO(rayen) and move on.

## Starting content (confirm/extend with me)

Projects (equal weight, no fixed order — I'll pick which 3 are featured):

1. **Freeness app** — mobile (React Native, Expo) + web (React, Vite) for a recruitment platform, Supabase backend, TypeScript. Onboarding, community, CV builder. Just a project card like the others. Do NOT mention the Google Play rejection.
2. **Unilane** — my own product: a study-abroad copilot for Tunisian students (step-by-step path, university & scholarship catalogue). Next.js + Tailwind, Express, PostgreSQL on Neon with row-level security, Google sign-in, TypeScript. Status: in development, not public yet — show it as "in build", no live link.
3. **Vitanova** — full-stack French e-commerce site for natural supplements: vanilla PHP, MySQL, HTML/CSS/JS.
4. **BI pipeline** — Business Intelligence project with MariaDB + Power BI.

Experience & leadership:

- Freeness.tn — Frontend Development Intern (Jun–Sep 2026); Business Development Manager, part-time (Oct 2026 – present).
- AIESEC Hadrumet (frame as leadership & team management) — Team Leader, incoming Global Volunteer (Jan–Dec 2026, team of 5); Organizing Committee President, local conference (Dec 2025 – Feb 2026, committee of 15); OCVP Marketing, local conference (Aug – Oct 2025, team of 3).
- École Polytechnique de Sousse — Licence en Génie Logiciel (expected 2027).
  Do NOT add coursework topics (compilers, search engines, etc.) as projects. Only the projects listed here or ones I give you.

## Project folder

- The project lives in my folder **`Portfolio-Website`**. Scaffold the app directly inside it (current directory), never in a new subfolder. Keep `CLAUDE.md` at the root.
- npm package names can't have capital letters, so set `"name": "portfolio-website"` in package.json. If create-next-app refuses the folder name, scaffold in a temp folder and move the files in.

## Project structure (target)

```
src/
  app/[locale]/(site)/page.tsx          # one-page compile journey
  app/[locale]/work/[slug]/page.tsx     # short project pages
  app/[locale]/not-found.tsx            # "segmentation fault" 404
  app/api/... or actions/               # contact server action
  components/{chrome,sections,ui,motion}/
  lib/{lexer,bm25,ast,i18n,seo}/
  data/                                 # typed content
content/work/*.mdx
messages/{en,fr}.json
public/cv/rayen-zalila-cv-{en,fr}.pdf
```

## Git workflow (automatic — I don't need to ask)

At the end of EVERY task, once the definition-of-done checks below pass, commit and push on your own:

- **First task only:** if there's no git repo yet, run `git init`, create a proper `.gitignore` (node_modules, .next, .env*, except .env.example), and make the first commit. If no remote exists, check whether the GitHub CLI (`gh`) is installed and logged in. If it is, create a **public** repo named `Portfolio-Website` with `gh repo create` and push. If it isn't, give me the exact steps to install it or create the repo on github.com, then push once I confirm.
- **Every task after that:** `git add -A`, make one commit with a clear Conventional Commit message (e.g. `feat(hero): add compile sequence and mini-lexer`, `fix(nav): active stage on mobile`), then `git push` to the current branch.
- Only commit when lint, typecheck and build pass. If something is still broken, fix it first. If you can't fix it, don't commit — tell me what's wrong.
- Never commit secrets: `.env`, `.env.local`, API keys or tokens. Check `git status` before committing.
- If a push fails (auth, conflict, no network), don't force-push. Tell me the error and how to fix it.
- At the end of your summary, give me the commit message and confirm the push succeeded.

## Definition of done (every task)

- `pnpm lint`, `pnpm typecheck` and `pnpm build` pass with zero errors.
- Works at 360px, 768px, 1280px, 1920px. No horizontal scroll.
- Keyboard: everything reachable, visible focus ring in `--signal`, skip-to-content link.
- Both themes and both languages checked.
- Reduced-motion path checked.
- Tell me in 3–5 bullets what you changed and anything I need to provide.
