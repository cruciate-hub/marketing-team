# Marketing Team

Shared plugin marketplace and brand reference for social.plus. Skills load content live from this repo via a shallow git clone (`git clone --depth 1`) at the start of each session, so updates pushed here propagate to every teammate's next skill run — no plugin reinstall needed.

## Which plugin should I install?

This marketplace ships **two plugins** — install one, not both.

| Plugin | Who it's for | Skills | Install command |
|---|---|---|---|
| **`marketing-team`** | The marketing team — full kit | 23 skills (content, design, illustration, SEO, linking, publishing, media, formatting) | `/plugin install marketing-team@cruciate-hub` |
| **`brand-kit`** | Everyone else | 2 skills: `brand-messaging`, `design-system` | `/plugin install brand-kit@cruciate-hub` |

Both plugins read from the same source files (`brand-kit`'s skills are symlinks into `marketing-team`), so brand voice, terminology, and design tokens are always consistent across the company. See the [`brand-kit/`](./brand-kit) folder for that plugin's README and full install walkthrough.

## Installation

A click-by-click visual guide with annotated screenshots walks you through opening the marketplace, installing the right plugin for your role, and turning on auto-sync. Takes about two minutes — you only do this once.

<a href="./docs/install.md">
  <img alt="Open the install guide" src="https://img.shields.io/badge/%F0%9F%93%96%20Open%20the%20install%20guide-1f6feb?style=for-the-badge">
</a>

## How updates work

**Reference content** (markdown files in `messaging/`, `design-system/`, `emails/`): Edit on GitHub, changes are live for all team members on their next session — no version bump needed, no reinstall needed.

**Skill logic** (SKILL.md files in `marketing-team/skills/`): A change requires a `version` bump in the plugin's `.claude-plugin/plugin.json` (versions are single-sourced there; `marketplace.json` entries deliberately carry no version field). Teammates with auto-sync on (Steps 7–10 of the [install guide](./docs/install.md)) pick it up automatically at next Claude desktop startup. Anyone without auto-sync needs to run `/plugin marketplace update cruciate-hub` and `/plugin update <plugin>@cruciate-hub` once.

## Available skills (23)

### Content creation

| Skill | What it does |
|---|---|
| [**brand-messaging**](./marketing-team/skills/brand-messaging/SKILL.md) | Non-blog marketing content: feature pages, landing pages, homepage copy, product descriptions, release-note CMS items, taglines, pitch materials, investor copy, and brand voice audits. NOT for blog posts (use blog-seo-content for any topic). |
| [**blog-seo-content**](./marketing-team/skills/blog-seo-content/SKILL.md) | Blog posts (v2) in seven article types, each with its own template and compliance profile: opinion, original research, honest listicle (incl. vendor comparisons), trend, product deep-dive, product education, customer narrative. Written from Approved Content Queue rows; shared duplication check; deterministic compliance gate with 18 regression fixtures. |
| [**content-planner**](./marketing-team/skills/content-planner/SKILL.md) | First step of the content engine: turns one seed (keyword, phrase, prompt or idea) into candidate Glossary, Answer and Blog articles, checks them against the Content Queue for duplication and cannibalisation, and outputs paste-ready Queue rows plus a review report. Never writes or approves articles. |
| [**aeo-content**](./marketing-team/skills/aeo-content/SKILL.md) | /answers/ pages (v2): one page per specific buyer or developer question, written only from Approved Content Queue rows. Four templates (how-to, decision, explainer, playbook); shared duplication check (`scripts/intent_match.py`) and evidence bank (`messaging/evidence-bank.md`); deterministic compliance gate with regression tests. |
| [**glossary-content**](./marketing-team/skills/glossary-content/SKILL.md) | Glossary entries for `/glossary/` — six fixed sections, at least one table, answer-first definition, 500–900 words; deterministic compliance gate (`scripts/compliance.py`). Publishes via `webflow-publisher` once the Glossary field slugs are confirmed. |
| [**newsletters**](./marketing-team/skills/newsletters/SKILL.md) | Generates MailerLite-compatible HTML emails — product update emails, feature launch announcements, campaign emails, and one-off marketing emails. |
| [**case-study**](./marketing-team/skills/case-study/SKILL.md) | Customer stories and success case studies following the social.plus narrative structure. |
| [**press-release**](./marketing-team/skills/press-release/SKILL.md) | Newswire-ready press releases as `.docx` files for PR Newswire / Cision, embargoed announcements, and direct media pitches. |

### Design & analysis

| Skill | What it does |
|---|---|
| [**design-system**](./marketing-team/skills/design-system/SKILL.md) | The design system built from the live website: tokens, foundations (colors, typography, spacing, buttons, cards, imagery, logo, icons, accessibility, shadows and radius, and more) and the 41 section types with page recipes. |
| [**site-intelligence**](./marketing-team/skills/site-intelligence/SKILL.md) | Queries, audits, and analyzes the 10 website inventory files (marketing, industry, use cases, blog, glossary, answers, customer stories, release notes, product updates, webinars). |
| [**product-update-vs-website**](./marketing-team/skills/product-update-vs-website/SKILL.md) | Compares product release notes against live website content to find pages that need updating. |
| [**claude-design-to-webflow**](./marketing-team/skills/claude-design-to-webflow/SKILL.md) | Builds social.plus pages and sections in Webflow from Claude Design boards via the Webflow MCP: Webflow is king, five gates (brief, map, build, check, publish), a board-vs-staging check script (`scripts/check-board.mjs`), site conventions, 135 numbered pitfalls and a pre-mapped social.plus variable-ID catalog. |

### SEO & linking

| Skill | What it does |
|---|---|
| [**internal-linking-strategist**](./marketing-team/skills/internal-linking-strategist/SKILL.md) | Suggests SEO-grounded internal links for new content (invoked by `blog-seo-content` and `aeo-content`) and runs site-wide link audits. Uses a canonical anchor map and cannibalization warnings from `link-strategy.md`, with live page-fetch to verify insertion points. |
| [**link-building-vetter**](./marketing-team/skills/link-building-vetter/SKILL.md) | Vets incoming ABC link exchange requests against social.plus guidelines, scores them 1-10, and drafts response emails. |
| [**backlink-placement-finder**](./marketing-team/skills/backlink-placement-finder/SKILL.md) | Finds contextually relevant backlink placement opportunities on partner websites and drafts request emails. |

### Illustration & motion

| Skill | What it does |
|---|---|
| [**social-plus-illustration**](./marketing-team/skills/social-plus-illustration/SKILL.md) | The social.plus illustration system: dark, abstract, UI-led illustrations built in HTML/SVG from the design-system tokens for any surface (website, social, ads, decks, email). One accent per image chosen by meaning, grain only for editorial work, official third-party logos, a 10-idea ideation method and a review checklist. Foundation for blog-thumbnails and social-plus-motion. Built on claude.ai Design canvases. By Amadeus. |
| [**blog-thumbnails**](./marketing-team/skills/blog-thumbnails/SKILL.md) | Blog headers and thumbnails (exact Webflow sizes, WebP), in-blog charts, flows and diagrams from the article's own data, answer-page and glossary images, in the illustration system with grain. Two concepts per image after a variety check against recent thumbnails; `export_blog_images.py` writes the files webflow-publisher uploads (needs Playwright and Pillow). By Amadeus. |
| [**social-plus-motion**](./marketing-team/skills/social-plus-motion/SKILL.md) | Motion in the illustration system: seamless 4 to 8 second loops of a finished static (animated WebP/GIF) and 15 to 60 second explainers (Reels, TikTok, LinkedIn) from a blog post, with script, camera moves, kinetic type and subtle sound. Built with the Motion artifact type; `render_webp.py` and `contact_sheet.py` render and check frames (Playwright, Pillow, ffmpeg). By Amadeus. |

### Formatting & conversion

| Skill | What it does |
|---|---|
| [**legal-docs-formatter**](./marketing-team/skills/legal-docs-formatter/SKILL.md) | Converts legal documents (MSA, DPA, SLA, Terms, Privacy, etc.) into clean HTML ready to paste into a Webflow Rich Text Embed block on a 📜 Legals CMS item. |
| [**svg-icon-transformer**](./marketing-team/skills/svg-icon-transformer/SKILL.md) | Transforms SVG input into clean, accessible, inline-embed-ready icon markup with `1em` sizing and correct accessibility defaults. |
| [**video-to-gif-and-webp**](./marketing-team/skills/video-to-gif-and-webp/SKILL.md) | Creates or optimizes animated .webp and .gif files from YouTube videos, local video files, or existing animated images. Preset dimensions for webinars, product updates, customer stories, and email newsletters. |

### Publishing & CMS

| Skill | What it does |
|---|---|
| [**webflow-publisher**](./marketing-team/skills/webflow-publisher/SKILL.md) | Shared publishing engine for any Webflow CMS collection: converts a compliance-checked markdown draft to Webflow rich-text HTML (tables in an Embed block), resizes images to the collection's exact WebP sizes, validates everything side-effect-free (`--dry-run`), and creates/rewrites/refreshes items via the Data API v2. Field slugs and taxonomies are each content-type skill's own concern, not this skill's — every consuming skill (`blog-seo-content`, `glossary-content`, `aeo-content`) carries its own `webflow-fields.json`. Requires `WEBFLOW_API_TOKEN`. |
| [**blog-publisher**](./marketing-team/skills/blog-publisher/SKILL.md) | Blog adapter on top of `webflow-publisher`: reads a Google Doc listicle, normalizes it into the shared intermediate, adds internal links, matches a related webinar, resizes the master PNG to 3 WebP sizes and publishes (`--staged` to review first, `--update` to refresh images on an existing post). Same positional CLI as before. Requires `WEBFLOW_API_TOKEN`. |

## Repo structure

| Path | Purpose |
|---|---|
| [**brain.md**](./brain.md) | Main brain — cross-domain routing, precedence rules, compliance check |
| [**messaging/**](./messaging) | Brand messaging files — tone, terminology, positioning, narrative, boilerplates, UI micro-copy |
| [**design-system/**](./design-system) | The design system built from the live website: `tokens.css`, `foundations/`, `sections/` with recipes, and the capture scripts. [View the gallery live](https://cruciate-hub.github.io/marketing-team/design-system/sections/index.html) |
| [**assets/**](./assets) | Official logo SVGs |
| [**emails/**](./emails) | Email template reference, strategy guide, and HTML examples |
| [**website/**](./website) | Website content JSON + the internal-linking strategy. Live inventories are auto-committed by a Cloudflare Worker to the [`site-data`](https://github.com/cruciate-hub/marketing-team/tree/site-data) branch on every Webflow publish (skills overlay that branch at fetch time); the copies on `main` are a point-in-time snapshot |
| [**forms/**](./forms) | Master copy of the website's shared form code and spam guard (`forms.js`, pasted into Webflow's footer code), its blocked-domain list, tests, and the two Slater files that use it. See [forms/README.md](./forms/README.md) |
| [**marketing-team/**](./marketing-team) | `marketing-team` plugin — the 20 skill definitions that fetch from the folders above |
| [**brand-kit/**](./brand-kit) | `brand-kit` plugin — a 2-skill subset (`brand-messaging`, `design-system`), symlinked from `marketing-team/` so updates flow automatically |
| [**docs/**](./docs) | Per-skill companion docs + the click-by-click [install guide](./docs/install.md) |
| [**scripts/**](./scripts) | Fetch-block source of truth (`canonical-fetch-block-v2.md`), sync/drift tooling (`sync-fetch-blocks.py`, `audit-skills.sh`), and the webflow-publisher / blog-publisher helpers (`md_to_webflow_html.py`, `webflow-publisher.py`, `resize_images.py`, `gdoc_to_fielddata.py`, …) |
