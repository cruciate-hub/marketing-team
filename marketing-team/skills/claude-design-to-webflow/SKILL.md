---
name: claude-design-to-webflow
description: Builds social.plus website pages and sections in Webflow (via the Webflow MCP) from Claude Design canvas boards, Claude artifacts or pasted HTML/CSS, and iterates on Claude-built Webflow sections. Use whenever a design or prototype has to become a live Webflow page or section, a section must match a board, a page is rebuilt or restyled in Webflow, components, classes, variables, embeds, custom code, assets or fonts are created or changed through the API, a build is checked against its board on staging, or a Webflow gotcha appears (whtml-builder quirks, framed sections and frame lines, publish lag, freeform-code errors, class-list replacement, Designer-only limits). Webflow is king: the site's components, class chains and variables win over the board. Page designs come from Claude Design, never Figma-to-Webflow. Not for CMS content (webflow-publisher) or blog posts (blog-publisher).
---

# Claude Design → Webflow

The only Webflow build skill for social.plus website pages. Before it: `brand-messaging` / `site-intelligence` (words), `design-system` on a Claude Design canvas (design), the illustration and motion skills (visuals). After it: Stefan publishes to production.

## Principles

**Ground rule: native first.** Every look is built with native Webflow styles, classes, variables, states and assets before any custom code. When the API can't reach something Webflow does natively (the Checked state of a custom checkbox, Designer-only settings), the answer is a short Designer step for Stefan, not an embed. Code is the last resort, only for what Webflow cannot express at all, and it needs Stefan's OK (Stefan, 19 Nov 2026; checkbox example in Pitfall 138). Native also means **visible in the Designer**: write every property the way the Style panel writes it, so Stefan can find and edit it there. Before writing a property, read an existing site class that uses it and copy its property names. Gap is always the pair `grid-column-gap` + `grid-row-gap`; never bare `gap`, `row-gap` or `column-gap` (Pitfall 156).

1. **Webflow is king.** Webflow's components, class chains, variables, gutters and type scale are the source of truth. The board adapts to Webflow; never change a Webflow variable or shared class to match a board (Pitfall 134).
2. **Reuse first.** Existing component → existing class chain → new native class (Stefan's OK first) → code last. Never hand-build what a component already does (Pitfalls 64, 70, 131).
3. **Measured, not eyeballed.** `scripts/check-board.mjs` compares board and staging. "Done" means its report is in your message (Pitfalls 124, 125, 133).
4. **"Publish" means staging** (`.webflow.io`). Production only when Stefan says "publish to the real website", after warning that it pushes every unpublished change on the site.
5. **Style embeds sit next to what they style.** CSS that native styles truly can't express (`:has()`, keyframes; not checked states, which Webflow's custom checkbox has natively), with Stefan's OK, goes in a small `<style>` HtmlEmbed inside or beside its section, scoped to that section's classes. Several small embeds are fine; one page-wide embed or page head code is not. Never for layout a native class can do. List each embed in the report.
6. **Raise every drift.** Wherever Webflow wins over the board, put it on a "Webflow won" list and ask Stefan for OK to update the Claude Design board(s) and the design system (`design-system/`, Claude Design card notes) to match. Never silently, never the reverse.
7. **Ask, never decide alone.** Any choice with more than one reasonable answer that changes what Stefan gets is his to make: original page or copy, which pages, new class or component, replacing or keeping a section, where something lives. Copying an existing section means the same component with only the asked difference, never extra links, text or elements (Pitfall 140). Ask in one line before acting, with your recommendation first. Deciding it yourself and mentioning it afterwards is a no-go (Stefan, 19 Nov 2026; Pitfall 139).

## The five gates

Work in this order. Each gate must pass before the next step. If one fails, stop and fix it or ask.

### 1. Brief
- [ ] Target page confirmed with Stefan (id and slug), and it's staging. Ask him, before building, whether the build goes on the original page or on a copy; never pick it yourself (Principle 7, Pitfall 139). A copy page stays a copy until Stefan says otherwise.
- [ ] Board read fresh with `Artifact read` right now (not from memory, not an earlier read). Read all its comment threads too, and make sure every request in them is applied on the board before building (Pitfall 155). Note the version the read or the last publish reports; if there is none, the read time.
- [ ] Board sections listed in order, each with what it shows.
- [ ] Webflow MCP ready: send `session_id: "start"` on the first call and reuse the issued `ses_` id; choose one `agent_id` (model|harness|suffix) for the whole task. `webflow_guide_tool` once (its output is large: save it and grep it), `data_agent_instructions_tool search_instructions`.
- [ ] Does the target page already hold a build? Then map and restyle what is there (Pitfall 88) and run the check against it first; never rebuild it blind.

### 2. Map
- [ ] For each board section: the Webflow component or existing section it maps to, and its exact class chain. Sources: the section's `## Webflow note` in `design-system/sections/**/section.md` (public repo: your checkout, or `git clone --depth 1 https://github.com/cruciate-hub/marketing-team.git /tmp/cruciate-hub-marketing-team`, or `git -C` that folder `pull` if it exists), then `data_component_tool query_components` (keywords: section, logo, card, button, icon, form), then an existing page's `query_elements children_depth:-1`. A note without a chain: take the chain from a page that uses it and add it to the note. Never a nearby site section because it looks similar (Pitfall 124).
- [ ] Framed sections use the full chain `section padding_Y background-color_dark border-top c-framed` (Pitfall 132; `site-conventions.md` rule 4).
- [ ] New classes, variables or components: none, or each named with its reason and approved by Stefan.
- [ ] Every board element whose closest component looks different (a text link vs a pill button) is raised with Stefan before building; his pick goes onto the board too (Pitfall 154).
- [ ] Roles file for the check written, starting from `scripts/examples/pricing.roles.json` as a template (one role per section, in order, plus the elements that carry the look; `references/check-board.md`).

### 3. Build
- [ ] Structure with `data_whtml_builder`, existing class names only, no `css` param; styles with `data_style_tool`, colours and fonts bound to variables, sizes in rem.
- [ ] Buttons, links, icons, nav, footer, logo wall and other recurring sections are component instances.
- [ ] Spacing comes from the site, not the board's gap: a text stack (eyebrow, heading, paragraph, button group) gets **no gap**, because the site's text classes already space it with their bottom margins (12/12/24px). Add a gap only where the site's margins don't space the items (icon rows, card grids, stacks of non-text elements), and name it in the report. Never translate a board's `gap` into Webflow 1:1 (Pitfalls 152, 156).
- [ ] Text uses the site's global tag styles: `h1`-`h6` and `p` get no class. Supporting text uses `text-size-small` (or `-tiny` / `-large`), never another component's class (Pitfall 149). Add a class to a text element only for something the tag style can't give (a utility like `text-size-small`, or a width cap with `max-CH-<n>`), and name it in the report (Pitfall 136).
- [ ] Before editing a shared class or component: list every page it reaches (`includeInstanceCount`, `query_styles`) and say so. Never experiment on a shared component or Collection List (Pitfall 90).
- [ ] Before a large change: snapshot what you replace (element tree, embed code, freeform code) to a local file, as the rollback.
- [ ] Images: uploaded to the asset library (WebP, sized for their slot, about 2x), bound by asset id; decorative images `alt=""`, content images a real alt.
- [ ] Fix the whtml quirks right after each call: links, raw `href`/`rel`, `focusable`, `for=""`, buttons turned into links, images (Pitfalls 23, 66, 74, 101, 127; `api-and-code.md`).

### 4. Check
- [ ] Before publishing: `query_styles` every new or edited class with `include_properties` and every breakpoint; any bare `gap`, `row-gap` or `column-gap` is a FAIL, as is a gap on a text stack. Fix, then publish (Pitfall 156).
- [ ] Publish to staging, then confirm it landed (new class or text in the fetched page).
- [ ] Run `node scripts/check-board.mjs` at 1440/800/390. No FAIL left unexplained; each Webflow-owned difference is a NOTE in `known` and on the "Webflow won" list.
- [ ] Run `node scripts/framed-scan.mjs <every page of the set>` at its default 1440/1024/800/390: no text closer than 12px to a frame line, no button touching the bottom line, no large image stopping just short of the section line, no sideways scroll. A FAIL here is what Stefan otherwise finds on his phone (Pitfalls 192, 193).
- [ ] Run `node scripts/section-spacing.mjs <every page of the set> --ref <finished sibling page>` at 1440/800/390: no heading section with content 3-31px from its edge, top and bottom within 24px of each other (a framed grid flush on the line excepted), the usual gap equal to the reference. Fix the cause (spacer, leftover margin, missing padding class), never pad on top of padding. Table of before/after in the report (Pitfall 200).
- [ ] A page in a set of sibling pages (industries, SDKs, /vs/): every fix, image and copy check goes to all of them in the same turn, and the scan runs on all of them (Pitfall 194).
- [ ] Copy: every component prop compared with the design's text (Figma frame or board), verbatim; wording from another page of the set is a FAIL (Pitfall 195).
- [ ] Images on a dark section that show a baked card or box (a lighter rectangle edge to edge on the phone): re-export from the design without the background, colour-to-alpha the card colour, and check on magenta (Pitfall 191).
- [ ] Never report "done" or ask Stefan to review before this gate ran. A full-page screenshot is not the check: crop each section, compare with the board at each width, and check every grid's column count at 800 against the board's `--cells-tablet` (Pitfalls 145, 146). Webflow's `safe-publish` checks changes and metadata, not layout.
- [ ] Measure spacing: in every container, sibling distance (`next.top - prev.bottom`) equals the board, and is put in the report as board vs staging per container (e.g. hero 12/12/24 vs 12/12/24). Where staging is wider, a gap is stacking on the margins: remove the gap, don't lower it; site text classes add their own bottom margins on top of gaps and padding (Pitfall 152). Hover the clickable cards: no image keeps a baked-in background (Pitfall 153).
- [ ] Measure alignment in repeated cards: equal offsets for dividers and copy blocks in every card (Pitfall 147). Custom lists: no bullet from the global `li` style (Pitfall 148).
- [ ] The same check on every page the built page links to (its contact and form pages); `scrollWidth === innerWidth` at 1440 and 390 (Pitfalls 143, 144).
- [ ] Every avatar, customer logo, pill, icon and small text matched to the newest page that has it, no legacy styling left (Pitfall 141).
- [ ] Look at the side-by-side images yourself, section by section, including every line and "+" marker. Tick a per-section list of every framed detail on the board: inner rules and their "+", 1px dividers instead of gaps, radius 0 on cells, images and their wrappers, icon tile size, transparent image backgrounds (Pitfalls 187, 188, 191).
- [ ] Accessibility: the script's axe check passes (no serious or critical). Webflow's `accessibility-audit` skill is an optional extra where installed.
- [ ] iPhone: load the page in Playwright WebKit with `devices['iPhone 13']`; no sideways scrollers that can also scroll vertically, touch swipes step once, backdrop-blur hovers checked mid-fade (Pitfalls 165-167).

### 5. Publish and record
- [ ] Before any publish: compare the site's `lastUpdated` with `lastPublished`; name unpublished changes you didn't make.
- [ ] Staging publish only. Production only on "publish to the real website".
- [ ] Replacing an existing page (e.g. the homepage): move the contents onto that page, never swap pages; back it up first and compare page code, SEO, OG and schema on every page involved before saying done (Pitfalls 163, 164).
- [ ] "Webflow won" list raised with Stefan for the board and the design system.
- [ ] Lessons added as new pitfall numbers (plus a one-liner in the index at the end of `pitfalls.md`), in `design-system/feedback.md` where it is a design rule (or, without the repo, sent to Stefan to add).

## Report format

1. What was built: page, sections, element ids, components used.
2. Check result: `report.md` summary line (FAIL / WARN / NOTE / PASS) and every FAIL or WARN left, with its reason.
3. Embeds and new classes, each with what it does and why.
4. "Webflow won" list, with the question about updating the board and the design system.
5. What you could not verify (e.g. a real form submission behind Turnstile, iOS Safari).

## Subagents

Brief them with `references/subagent-brief.md` (it carries the gates), and check their result yourself before you report it.

## Pitfalls by topic (numbers in `references/pitfalls.md`, which never change)

- **Board and design source:** 59-62, 86, 88, 124-126, 134, 135, 139, 154, 155, 173, 195, 196, 198, 199
- **Components, classes and variables:** 189, 170, 171, 149, 140, 136, 137, 2, 6, 41, 18, 20, 22, 52, 53, 56, 64, 65, 67, 70-73, 89, 90, 97, 122, 123, 130, 131, 185, 194
- **Framed sections and frame lines:** 80-87, 91-95, 132, 133, 184, 187, 188, 190, 192, 193, 197
- **whtml, element and API quirks:** 9, 23-29, 37, 42, 46, 47, 51, 54, 66, 68, 69, 74, 76, 78, 98-101, 114, 127
- **CSS and layout traps:** 1, 4, 5, 7, 8, 16, 17, 30, 35, 36, 55, 58, 96, 105-107, 109, 110, 113, 128, 129, 146-148, 152, 153, 156, 165, 166, 172, 174, 186
- **Custom code and scripts:** 3, 11-15, 33, 40, 43, 49, 50, 104, 119, 167
- **Nav and menus:** 26, 27, 34, 38, 39, 44
- **CMS:** 89, 99, 102, 111, 116-118, 120, 121, 169
- **Assets, icons and fonts:** 24, 48, 112, 115, 151, 168, 191, 198
- **Accessibility and semantics:** 75, 76, 79, 108, 115
- **Checking and verification:** 200, 19, 21, 31, 32, 45, 57, 60, 63, 77, 87, 103, 125, 133, 141, 142, 143, 144, 145, 150, 175
- **Publishing:** 10, 21, 163, 164, 176, 178
- **Board process (canvas before Webflow):** 177, 179, 180, 181, 182, 183

## References

- `references/site-conventions.md`: site rules 1-8 (components, links, SVGs, framed grids, variables, class system, embeds, gate), core principle, build gates, native vs code, breakpoints, responsive and components, the detailed checklist.
- `references/api-and-code.md`: the Webflow MCP tool stack and capabilities, whtml, custom code (freeform, embeds, registered scripts), assets and fonts, third-party embeds, genuine 1:1 baking, the token-efficient workflow, staging verification, the build playbook, publish settings.
- `references/check-board.md`: the board check, roles files, self-test, fallback by hand.
- `references/subagent-brief.md`: the brief template.
- `references/pitfalls.md`: every pitfall, with the one-line index at the end.
- `references/worked-examples.md`: before/after examples. `references/variable-ids.md`: variable ids (load only when binding).
