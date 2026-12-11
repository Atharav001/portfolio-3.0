# Atharav Narang — Portfolio 3.0

The personal portfolio of Atharav Narang, a computer science student at Manipal Institute of Technology, Bengaluru, who builds retrieval, multimodal and agentic AI systems and measures whether they work.

**[Live site](https://atharav001.vercel.app)** · [LinkedIn](https://www.linkedin.com/in/atharav-narang-132b74273/) · [GitHub](https://github.com/Atharav001)

![Portfolio preview](public/og-image.jpg)

---

## What's on the site

- **Loading screen**: plain HTML in `index.html`, so it shows from the first paint. A ring gauge lights up around a live count, then becomes the hero's 3D ring: the ring waits underneath, face on and the same size, and swings into place. It plays on a fresh visit or reload (not when returning from a case study, and not with reduced motion) and never lasts past 3.4 s plus its exit.
- **Hero**: a frame layout. The statement *"I build AI systems and measure whether they actually work"* sits on top (its full stop lands last and sends out a slow ping); the name, availability and the three actions run along the bottom edge; the middle holds the signal.
- **Signal**: the hero's centrepiece draws the headline. Tangled strands come in from the left, pass through a ring (*measure*) and leave as clean, even lines. The ring follows the pointer. There are six ring designs: **to switch, change one word in [`src/rings/config.js`](src/rings/config.js)** (see [the guide](src/rings/README.md)). It is drawn in the tubes' own WebGL scene (`src/lib/heroSignal.js`), so it shares the cursor's material, lights and palette; where the tubes are off (phones, reduced motion) a 2D canvas draws the same geometry.
- **Selected work**: a sticky section title on the left and three glass project cards on the right, each with its own accent colour and an animated pipeline diagram. A "More projects" grid follows later. Every card links to a full case study.
- **Case studies** (`/projects/*.html`): static, crawlable pages generated at build time from `src/data/projects.js`. Each covers the problem, the decision, how it works, key details and measured results, with limitations stated plainly. All content is checked against each project's own README.
- **Experience**: a scroll-drawn timeline whose tip burns like a fuse (canvas particle fire in ember colours, tuned separately for each theme). Each milestone catches fire, flares and smoulders as you scroll. Skills each link to the project that proves them.
- **Beyond code**: sports and an edge-to-edge photo strip from hackathons and meetups.
- **Contact**: a liquid-glass email panel that copies the address on click, plus resume and social links.
- **Ask Atharav AI**: a retrieval-augmented assistant that answers questions about the work.

## Interaction details

- **Tubes cursor**: `tubes1` from *threejs-components* (vendored). It follows the pointer more tightly than the library default. On the dark theme it renders as softly lit ribbons with a faint bloom; on the light theme it renders without bloom as satin ribbons in deeper colours. It starts blue; click empty space to go through ten colour sets (`src/lib/palettes.js`).
- **When the pointer leaves**: with the hero on screen, the tubes slip in behind the tangled strands and drift there quietly; elsewhere on the page they draw a slow infinity; when the pointer returns they run back to it (`src/lib/cursor.js`). Near the ring they pass behind it rather than through it.
- **Motion layer**: Lenis smooth scrolling, masked line and word reveals, a progressive blur-up reveal on project images, and a circular View Transitions theme switch. Hovers stay calm: colour changes and a short arrow nudge, nothing that jumps.
- **Themes**: *Ink* (blue-black, warm white type) and *Paper* (warm oat, near-black type), both with faint warm and cool colour fields and film grain. Four accents (orange, periwinkle, amber, teal) are spread across the projects and sections, so no single tint dominates.
- **Type**: exactly four sizes (small, body, title, display), each step at least 1.2× the one below. Set in Geist, with Geist Mono for figures.
- **Accessibility and performance**: everything decorative respects `prefers-reduced-motion`. The WebGL effect is skipped on touch and small screens, with Data Saver on, and on devices with 2 GB of memory or less.

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | React 19, Vite 8, Framer Motion 12, Lenis, Lucide icons, vanilla CSS with design tokens (`src/tokens.css`, `src/fonts.css`) |
| Graphics | Three.js (via `threejs-components` tubes), 2D canvas particles, SVG liquid-glass displacement filter |
| Case-study pages | Node build scripts that render static HTML, JSON-LD and a sitemap from the project data |
| Assistant | Vercel serverless function, Google Gemini, Supabase `pgvector`, Upstash Redis rate limiting |
| Images | `sharp` scripts for responsive WebP/JPEG variants and generated project visuals |
| Hosting | Vercel |

## Project structure

```text
api/chat.js                 Serverless endpoint for the assistant (validation, rate limits, daily cap)
public/                     Static assets, case-study CSS/JS, theme bootstrap, OG image, fonts, resume
src/
  App.jsx                   Page composition
  components/               Navbar, Hero, Projects, Experience, Contact,
                            CosmicBackground (tubes), TimelineFire, ChatWidget, …
  lib/loader.js             Runs the loading screen (markup in index.html)
  lib/intro.js              Shared loading screen → hero hand-off
  lib/cursor.js             Where the tubes cursor goes
  lib/palettes.js           The cursor's colour sets; the first is the default
  lib/signal.js             Geometry of the hero's signal
  lib/heroSignal.js         Draws it in the tubes scene (WebGL)
  rings/                    The hero's rings: config.js picks one, designs/ holds them
  tokens.css, fonts.css     Palette, type scale and typeface
  data/projects.js          Single source of project and case-study content
  vendor/tubes/             Vendored tubes effect (see NOTICE.md)
scripts/
  build-seo.mjs             Renders /projects/*.html, sitemap.xml and llms.txt after `vite build`
  render-case-study.mjs     Case-study page template
  check-seo.mjs             Validates generated pages, canonicals, structured data and assets
  make-project-cards.mjs    Designed project visuals (triage, deep research, TabVault)
  make-build-cards.mjs      "More projects" images shaped to their card slots
  make-og-image.mjs         1200×630 social preview
  optimize-images.mjs       Responsive WebP/JPEG variants
  ingest.mjs                Builds the assistant's knowledge base in Supabase
design-src/                 Source screenshots used by the image scripts
vercel.json                 Security headers and Content-Security-Policy
```

## Getting started

```bash
git clone https://github.com/Atharav001/portfolio-3.0.git
cd portfolio-3.0
npm install
npm run dev
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Production build plus static case-study pages and sitemap |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |
| `npm run seo:check` | Validate the generated pages after a build |

Regenerate visuals after changing project content with `node scripts/make-project-cards.mjs`, `node scripts/make-build-cards.mjs` and `node scripts/make-og-image.mjs`.

## Environment variables

The site runs without any keys; only the assistant needs them. Copy `.env.example` to `.env` for local work and set the same values in Vercel:

| Variable | Purpose |
| --- | --- |
| `GOOGLE_AI_API_KEY` | Gemini API key |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Read-only access to the knowledge base |
| `SUPABASE_SERVICE_ROLE_KEY` | Local ingestion only; never set in Vercel |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Per-visitor rate limiting |
| `ALLOWED_ORIGIN` | Origin check for the chat endpoint |
| `CHAT_GLOBAL_DAILY_LIMIT` | Optional daily cap on model calls (default 300) |

Never commit `.env` files.

## Security and privacy

- A strict Content-Security-Policy (`script-src 'self'`, no inline scripts) and security headers are set in `vercel.json`.
- Fonts are self-hosted, so there are no third-party font requests.
- Visitor text is inserted literally into prompts and screened before it reaches the model. Spending is capped per visitor and per day, and raw errors are never logged.
- The assistant uses a read-only database key.

## Credits

- **Tubes cursor effect:** `tubes1` from [`threejs-components`](https://www.npmjs.com/package/threejs-components) by Kevin Levron (ISC), bundling [three.js](https://threejs.org) (MIT). See [`src/vendor/tubes/NOTICE.md`](src/vendor/tubes/NOTICE.md).
- **Thinking orb** in the assistant: [`thinking-orbs`](https://github.com/jakubantalik/thinking-orbs) by Jakub Antalík.
- **Geist** and **Geist Mono** typefaces (SIL OFL 1.1), self-hosted. See `public/fonts/LICENSE-geist.txt`.
- **Libraries:** React, Vite, Framer Motion, Lenis, Lucide, DOMPurify, Supabase JS, Google Gen AI SDK, sharp.

## License

MIT © [Atharav Narang](https://github.com/Atharav001)
