# Pitfalls & anti-patterns — full catalog

Load this when debugging a specific symptom or planning a migration in detail. SKILL.md groups the numbers by topic; the one-line index is at the end of this file ("Index"). Numbers never change: new pitfalls get the next number, a replaced one is marked "superseded by N".

---

## Part 1 — Claude-prototype anti-patterns (recognize on the way IN)

What Claude's HTML/CSS prototypes emit constantly. Spot them as you read the prototype, plan the migration as you write it out.

| # | Pattern | Migration |
|---|---|---|
| A1 | **Section-root mega-rule** mixing `--var:` defs and real properties | Split: code keeps the `--var:` lines (descendants inherit); native gets the properties. → worked-examples A |
| A2 | **`all: unset`** on every interactive element | Wipes inherited props + beats native by cascade. Prefer specific native resets (`background:transparent; border-width:0; padding:0; font:inherit`), or keep in code and lose Style-panel control for that class. → Pitfall 7 |
| A3 | **Hardcoded brand hex** (`#3B41EC`, gradients) | Bind to a brand variable (`variable_as_value`) natively; in code wrap as `var(--token, #hex)` with the literal fallback. |
| A4 | **Custom @media breakpoints** (1200/980/720/560/520) | Webflow's are 1920/1440/1280/992/768/480. Round to nearest + move into Style-panel breakpoint values, OR keep the block in code. Per-block call. → Pitfall 5 |
| A5 | **JS-injected static content** (`insertAdjacentHTML`, `innerHTML`) | Designer can't see runtime-injected DOM. Rebuild static visuals as native elements (Embed for inline SVG, Image, Heading/Div). Keep JS only for behavior. → Pitfall 3 |
| A6 | **`:nth-child(N)`** for a specific position | API supports only `odd/even/first/last`. Refactor to distinct classes (`.jp-light-red`) for Style-panel control, or keep in code. |
| A7 | **`color-mix(in srgb, currentColor X%, transparent)`** | The Designer serializer mangles it to `pxpxpx black` on save. Keep in code only. → Pitfall 4 |
| A8 | **Class-fixer IIFE** that `classList.add()` by DOM index | Designer shows those classes as orphan/unused though they work at runtime. Prefer classes in HTML directly; drop the fixer. → Pitfall 12 |
| A9 | **Mobile horizontal overflow** from an unconstrained child (wide table/embed, `width:100vw` in a padded box, absolute element) | Fix the actual child (`max-width:100%; overflow-x:auto` on the wide element) via a site-head rule. Do NOT reach for `body{overflow-x:hidden}` — it silently kills `position:sticky`. Set preemptively; don't wait for QA on the `.io` URL. → Pitfall 17 |
| A10 | **Claude Design canvas export** (`.dc.html`) — all 7-ish page frames sit side-by-side, near-100% **inline-styled**; the shared `<style>` block is negligible | The "categorize the stylesheet's rules" plan assumes a stylesheet; here the work is **inline styles → class system**. Read frame-by-frame via the `<!-- PAGINA … -->` banners / `data-screen-label`; lock a shared class contract (shared names + per-page prefixes) BEFORE building so parallel section-builds don't collide. Ignore prototype-only mechanics (pan/zoom `support.js`, `data-comment-anchor`, Tweaks props, the grey frame caption). |

---

## Part 2 — Migration pitfalls (symptom → cause → fix)

### 1. Code rules silently override native records
**Symptom:** you set a value in the Style panel but the page renders the old one.
**Cause:** Site/Page custom code loads AFTER Webflow's compiled CSS; equal specificity → code wins by order.
**Fix:** when migrating a rule to native, DELETE it from code. Never keep duplicates "for safety" — they break Style-panel adjustability.

### 2. Native records for classes no element uses
**Symptom:** "X styles not associated with any page elements."
**Cause:** the prototype referenced classes the real elements never got.
**Fix:** before `create_style`, verify usage: `data_element_tool query_elements` → `element_filter.style: "name"`. If `total_matches: 0`, don't create it.

### 3. JS-injected content is invisible to the Designer
**Symptom:** element renders live but Designer's tree/Style panel can't reach it.
**Fix:** rebuild static content as native elements (Embed for inline SVG, Image, Heading/Paragraph/Div). Use JS ONLY for behavior.

### 4. `color-mix()` (and `calc()`/`clamp()`) corrupted on save → `pxpxpx black`
**Cause:** the Designer serializer mangles `color-mix(in srgb, currentColor X%, transparent)` when the property is re-saved through the Style panel.
**Fix:** static colors → plain rgba/hex; dynamic per-state tints → keep `color-mix()` in code. **Cleanest native path:** create a **variable** whose `custom_value` is the `color-mix()`/`calc()`/`clamp()` expression (`data_variable_tool` accepts these as custom values), then bind the property to that variable with `variable_as_value` — the raw expression lives in the variable, untouched by the property serializer. If you must store it directly on a property, set it once via the API and never edit that property in the Style panel again.

### 5. Custom breakpoints don't map to Webflow's
**Cause:** Claude emits `1200/720/520`; Webflow's are `1920/1440/1280/992/768/480`.
**Fix:** round to native + move to Style-panel breakpoint values (lose precision, gain adjustability), OR keep the `@media` in code (keep precision, lose adjustability). Native breakpoint IDs + widths: `xxl` ≥1920, `xl` ≥1440, `large` ≥1280, `main` = base/desktop (≥992), `medium` ≤991, `small` ≤767, `tiny` ≤479. **Styles cascade DOWN** (main→medium→small→tiny): set at `small` and it also applies at `tiny` unless overridden. In em: `48em`=768px, `47.9375em`=767px, `61.9375em`=991px, `29.9375em`=479px.

### 6. Combo-class cascade is brittle
**Cause:** two single-class records fighting for one property at equal specificity (0,1,0); compiled order decides.
**Fix:** base props on ONE (generic) class; the combo overrides only the variant property. If both must set it, force via a higher-specificity descendant code rule.

### 7. `all: unset` beats native
**Fix:** prefer specific native resets. If truly needed (third-party UI), keep in code and accept that one class isn't Style-panel adjustable.

### 8. Duplicated `--variable` definitions
**Fix:** define each custom property in exactly ONE place — the section-root code rule; descendants inherit. Always `var(--brand-token, literal-fallback)`.

### 9. Query timeouts / "check the Designer MCP app" — but only for Designer-bridge tools
**Reality:** the **Data API tools (`data_*`) are headless** — `data_style_tool`, `data_element_tool`, `data_element_settings_tool`, `data_component_tool`, `data_scripts_tool`, `data_pages_tool`, `data_sites_tool`, `data_variable_tool` all work with **no Designer tab open**. Only **Designer-bridge tools** (`designer_tool`, `element_snapshot_tool`, live canvas ops) need the Designer tab active + focused. So: don't ask the user to open the Designer for style/element/code/publish work. If a Designer-bridge call times out with "check the Webflow Designer MCP app," THAT is when the tab must be focused.
**If a Data API query is slow/large:** query narrowly — `name_path` filter, and add `include_breakpoints`/`include_properties` only when you actually need them (breakpoint queries are the data-heavy ones).

### 10. Forgetting to publish — native changes don't show
**Fix:** native style edits + embed edits + freeform code all ship at publish time. Publish to staging: `data_sites_tool publish_site` with `publishToWebflowSubdomain: true`, `customDomains: []`. Production custom domain only when Stefan says "publish to the real website" (a full publish pushes ALL pending changes, not just yours) (updated 19 Nov 2026).

### 11. Freeform-code setters REPLACE the entire block — read-then-modify-then-write
The whole custom-code surface is API read/write, and the write side is destructive if you skip the read:
- **Site & Page freeform Head/Footer:** `data_scripts_tool` → `get_site_freeform_code` / `set_site_freeform_code`, `get_page_freeform_code` / `set_page_freeform_code` (location `head` | `footer`). The `set_*` calls **replace the whole block — they do not append**. A careless `set_site_freeform_code` wipes existing schema, analytics, and reveal systems in one call. Always `get_*` first, merge your change into the current block locally, then write the merged block back; snapshot the original to a local file before any large rewrite and verify the untouched bytes survived (→ Pitfall 33 for the byte-for-byte ritual).
- **HTML Embeds (the `<style>`/`<script>` blocks inside components or pages):** they're `HtmlEmbed` elements with the same replace semantics. Read/write their code with `data_element_settings_tool` → `get_settings` / `set_settings`, key **`code`** (`static_text.value` = the full `<style>…</style>` or `<script>…</script>` string). Find the embed element first: `data_element_tool query_elements` with `element_filter.type: "HtmlEmbed"` (scope to a component with `scope_component_id`).
- **Registered scripts** (App-added) are a separate surface: `register_inline_script` / `add_site_script` / `add_page_script` / `get_registered_scripts` — read Pitfall 43 before defaulting to them.

### 12. Class-fixer JS still does runtime adds — Designer can't see them
**Fix:** restructure so classes live in the HTML; drop the fixer. If kept, document which classes it adds; don't trust the Style Selectors panel for them.

### 13. Custom JS runs before Webflow's runtime
**Symptom:** `Webflow is undefined`, or interactions break on the published page (fine in the canvas).
**Fix:** wrap IIFEs that need the runtime in `Webflow.push()`:
```js
window.Webflow = window.Webflow || [];
window.Webflow.push(() => { /* your IIFE body */ });
```
Locally the `||= []` shim makes `.push()` a harmless array push; in production Webflow invokes it when ready.

### 14. Designer canvas renders animations differently than the published page
**Fix:** detect the canvas and short-circuit to a static final frame:
```js
const inDesigner = document.documentElement.classList.contains('w-editor') || window.self !== window.top;
if (inDesigner) { setActive(0); return; }
```

### 15. An embed that holds a `<script>` isn't previewed in the Designer: keep `<style>` and `<script>` in separate embeds
**Symptom:** a design that relies on embed CSS looks broken in the Designer canvas (a send button without its arrow, padding missing) but is fine on the published page.
**Cause:** the canvas does preview a `<style>`-only embed. An embed that also contains a `<script>` isn't previewed, so none of its CSS reaches the canvas (pricing chat, 19 Nov 2026: one embed held both).
**Fix:** one embed for `<style>`, a separate embed right after it for `<script>`, both next to the section they serve. Anything a native style can express (backgrounds, padding, hover) goes native first, so it also shows in the Style panel. For elements hidden by code at runtime, still add the hide natively too (native `visibility:hidden`, revealed by a higher-specificity code rule like `.is-open{visibility:visible}`), never native `display:none` if code toggles `visibility`.

### 16. Containing-block traps for `position:fixed`
**Symptom:** a `position:fixed` panel (mobile sheet, dropdown) mispositions or gets clipped.
**Cause:** any ancestor with `transform`, `filter`, `backdrop-filter`, `perspective`, or `will-change:transform` becomes the containing block for fixed descendants (they anchor to it, not the viewport). `overflow-x:auto` on an ancestor also clips both axes.
**Fixes:** move the blur off the wrapper onto a `::before` pseudo (`.wrapper::before{backdrop-filter:blur(7px)}`) so the wrapper isn't a containing block; keep floating panels OUT of an `overflow-x:auto` scroller (or make the open panel `position:fixed`). iOS Safari is stricter here (see Pitfall 19).

### 17. `body{overflow-x:hidden}` silently breaks sticky
**Symptom:** you add `overflow-x:hidden` to html/body to kill sideways scroll and the sticky nav stops sticking.
**Cause:** `overflow` on the document root turns the body into the scroll container, so `position:sticky`/`fixed` lose their viewport reference.
**Fix:** never scroll-lock via `overflow:hidden` on html/body. Fix the overflowing CHILD instead (Anti-pattern A9). **When you DO want a horizontal-overflow guard on body AND a sticky nav, use `overflow-x: clip` (not `hidden`)** — `clip` prevents sideways scroll WITHOUT establishing a scroll container, so `position:sticky` keeps working. That's the clean coexistence fix (→ Pitfall 30). For scroll-lock while a menu is open, use `touch-action:none` + a `passive:false` wheel listener that `preventDefault`s outside the menu (or a scoped `body:has(#menu-toggle:checked){overflow:hidden}`) — the document keeps its scroll position and sticky keeps working.

### 18. Shared-class / shared-embed blast radius
**Symptom:** you edited one page's nav and every product page changed.
**Cause:** in Webflow, a class or an embed (as a nested component like "Nav/Sub/CSS") is often shared across many components/pages. `data_style_tool` and `data_element_settings_tool` edits hit the CLASS/COMPONENT, i.e. every instance at once.
**Fix:** before editing a shared class/embed, check reach — `data_component_tool` with `includeInstanceCount`, and note the class isn't page-local. This is usually a FEATURE (one edit, consistent everywhere) but say so to the user, and scope anything that must stay per-breakpoint with the right `breakpoint_id` or a `matchMedia` guard in JS.

### 19. Chromium-only testing = an iOS-Safari blind spot
**Reality:** the in-app browser is Chromium; it will NOT reproduce Safari-only bugs. The frequent ones: `position:fixed` inside a `transform`ed+`overflow` ancestor mispositions or doesn't paint; opacity/`[data-animate]` reveal animations can fail to fire in a fixed/transform sheet, leaving content invisible.
**Fixes to apply preemptively:** prefer `position:absolute` anchored to a positioned ancestor over `fixed`-inside-transform; scope reveal-animations' initial `opacity:0` to `@media (min-width:48em)` so mobile content is never hidden behind an animation that might not run. Then flag it for a real-device retest. **Partial self-check:** a **headless WebKit engine** (e.g. Playwright's WebKit — browsers cache locally) reproduces many of these render quirks that the in-app Chromium browser cannot, and needs no physical device. Not identical to iOS Safari, but strong for containing-block / paint / lazy-load quirks; still flag the residual risk for a real device.

### 20. No bulk component-instance delete
**Symptom:** you want to remove a redundant component that has many instances.
**Reality:** `unregister_component` errors while the component is in use ("remove all instances first"), and there is NO bulk-delete-instances API — only per-page `remove_element`. Sweeping dozens of instances across 100+ pages via the API is disproportionate and error-prone.
**Fix:** for bulk removal, the Webflow **Designer's right-click → Delete Component** removes the definition + every instance atomically and is undoable (Cmd+Z). Surface this to the user — it's ~1 click per component vs a huge API sweep. Only you-the-agent hitting the API can't do it in one shot; the human can.

### 21. Publish propagation lag on the CDN
**Symptom:** right after `publish_site`, the live page still shows the OLD styles even with a cache-busting query param.
**Cause:** the compiled CSS/HTML takes ~1 navigation cycle (seconds to ~1 min) to propagate to the edge; the page-CSS file is content-hashed (`site.webflow.<pageId>.<hash>.opt.min.css`) so a stale HTML still points at the old hash.
**Fix:** after publishing, re-navigate the page once or twice; confirm propagation by checking the CSS filename hash changed, or by fetching the CSS and grepping for your new rule, or by asserting a computed style/marker in the DOM. Don't screenshot-verify until you've confirmed the new bundle is live.

---

## Part 3 — `data_whtml_builder` & headless-build gotchas (the fastest path has sharp edges)

### 22. whtml combo-class CSS silently splits into an orphan global + an empty combo
**Symptom:** a fragment with `class="bb-section bb-home-hero"` and CSS `.bb-home-hero{…}` renders fine, but the Designer shows TWO records — an unattached global `.bb-home-hero` holding the properties, and an *empty* combo `.bb-section.bb-home-hero` on the element. The datamodel is polluted; a Style-panel edit on the combo does nothing.
**Cause:** a single-class selector doesn't match the combo the element actually carries; whtml creates the global for the CSS and an empty combo for the class pairing.
**Fix:** write the selector as the **full chained selector** — `.bb-section.bb-home-hero{…}` — so the properties land directly on the combo record. Validated to depth 3 (`.bb-section.is-dark.bb-home-reviews`). Same rule for any combo you build via whtml.

### 23. whtml drops `target="_blank"`; `href`/`rel` survive only as raw attributes
> **Partly superseded by 74 (19 Nov 2026):** set the link with `open_in_new_tab:true` and **no `rel`**; a `rel` renders as a stray `<link>` element. Same fix as 66.

**Symptom:** external links open in the same tab; `set_link` on a DropdownLink errors; `query_elements` shows the link as `linkType:"none"`.
**Cause:** whtml doesn't translate `target`/`rel` into the element's link *setting*; it leaves `href`/`rel` behind as plain HTML attributes (which don't drive Webflow's link behavior).
**Fix:** set the real link via `data_element_settings_tool set_settings` key **`link`** (mode `url` + `open_in_new_tab:true` + `rel`), then `data_element_tool remove_attribute ["href","rel"]` to clear the leftover attributes. `set_link` (element tool) works on Link/Button/TextLink but NOT on DropdownLink — use the settings key there.

### 24. whtml won't bind `<img src>` to the asset library
**Symptom:** an `<img>` in the fragment shows a "does not exist in asset library" warning and renders blank/broken, even when `src` is the canonical `cdn.prod.website-files.com/...` URL from `create_asset`.
**Cause:** whtml matches images by asset-library membership, not by URL; a raw CDN URL isn't recognized as an asset reference.
**Fix:** upload first (`data_assets_tool create_asset` → presigned-S3 POST), then `set_image_asset` on the Image element by **asset ID** after the fragment lands. The `alt` from the `<img>` tag is preserved.

### 25. Writing a DOM `#id` can fail on whtml-built / component-nested elements
**Symptom:** `data_element_settings_tool set_dom_id` (or a `domId` setting write) errors with a "component map" conflict; a poisoned source element then fails EVERY subsequent write.
**Cause:** the id-write path conflicts on certain element provenances (whtml-built, or nested in a component tree). Not universal — it works on many elements — but it recurs on exactly the elements you'd anchor to.
**Fix:** if it errors, delete + rebuild the element clean and retry once; if it still fails, hand the user a one-time Designer step (select the section → set the ID) so the in-page/anchor link resolves. Surface this as a manual to-do rather than silently shipping a dead anchor.
**Same conflict hits `set_attributes`** (e.g. tagging a container with `data-gsap-transition`), especially right after building the element or after **parallel writes on the same page**. So: **serialize mutations on one page** — don't run element builds and attribute writes concurrently. If an element stays unwritable even sequentially, the map is poisoned for that element; add the attribute once in the Designer (Settings → custom attribute), or rebuild the element fresh.

### 26. No Navbar element type, and the DropdownToggle subtree refuses `set_text`
**Symptom:** `data_element_builder` has no `Navbar` type; `set_text` on a block inside a `DropdownToggle` returns "this element doesn't support text" — and when you create such a block via `element_builder`, it silently keeps the placeholder ("This is some text inside of a div block.").
**Fix (nav):** build the mobile menu JS-free — a checkbox-hack (`input[type=checkbox]` + `label`, both via `BY_CUSTOM_TAG`) with toggle CSS (`:checked ~ .menu{…}`) in an HtmlEmbed (those selectors can't be native Style records), or use the native **Dropdown** element (tap works via webflow.js). **Fix (toggle label):** set the toggle's text by inserting a `<div>Label</div>` **whtml child** (whtml writes text at creation, bypassing `set_text`), then remove the placeholder block. Always re-read `textContent` to confirm.

### 27. Dropdown hover-to-open is not an element setting
**Symptom:** `get_settings` on a DropdownWrapper exposes only `domId`/`tag`/`visibility`/`attributes` — no "open on hover" toggle.
**Fix:** add `data-hover="true"` + `data-delay="300"` as custom **attributes** (webflow.js reads them off the DOM on the published site) and add a CSS `:hover` fallback (with a small `::before` gap-bridge) in an embed for desktop. Tap-to-open still works natively; no custom JS needed.

### 28. The Body element accepts no class
**Symptom:** `set_style` on the page's Body errors "this element doesn't support styles" (Body exposes only `domId`).
**Fix:** to restyle the body, edit the **`body` tag Style record** itself — `data_style_tool update_style style_name:"body"` (global, all pages; also where you neutralize a template's `padding-top` etc.). For a **per-page** body background (e.g. one dark page in a light site), add a page-scoped `<style>` embed (`body{background:var(--token)}`) since you can't scope the global tag style to one page; note it so the user can later move it onto Body in the Designer.

### 29. `update_page_settings` and link read-backs mislead
**Symptom (a):** setting SEO title via `update_page_settings` also renames the page's Navigator/display name. **Symptom (b):** `query_elements` reports a correctly page-bound link as `linkType:"none"`. **Symptom (c):** form-input `placeholder` won't set through the API.
**Fixes:** (a) pass `title` (the display name) in the **same** `update_page_settings` call as `seo.title`, so it isn't overwritten. (b) trust `data_element_settings_tool get_settings` `all_raw_settings` — it shows the real `source_type:page` binding; `query_elements`' `linkType` is unreliable for page/prop links. (c) placeholders are a Designer-only field right now → leave a manual to-do.

---

## Part 4 — sticky/animation & reveal gotchas (added after a full multi-page build)

### 30. Sticky nav vs the body horizontal-overflow guard → `overflow-x: clip`
**Symptom:** you set the nav to `position:sticky; top:0` and it doesn't stick — it scrolls away.
**Cause:** an ancestor with `overflow` other than `visible` becomes the scroll container for its sticky descendants. `body{overflow-x:hidden}` (a common guard against sideways scroll) is exactly that.
**Fix:** change the guard to **`overflow-x: clip`**. `clip` still prevents horizontal scrolling but does NOT establish a scroll container, so `position:sticky` works. (Well supported since 2022.) Keep `overflow-y` at its default `visible`. The nav itself: `position:sticky; top:0; z-index:100; background: <token>` + a hairline bottom border reads clean over scrolling content.

### 31. Scroll-reveal that never fires for above-the-fold content (ScrollTrigger)
**Symptom:** a GSAP/ScrollTrigger reveal (`autoAlpha:0→1` on `start:"top 95%"`, `once:true`) leaves the hero and other in-view-on-load content **permanently hidden**; below-the-fold reveals may work.
**Cause:** an element already scrolled past its start on load may never get an "enter" event (or a `ScrollTrigger.refresh()` re-applies the start state), so the reveal tween never plays — and it's stuck at `autoAlpha:0` behind the pre-paint visibility gate.
**Fix:** drive the reveal with an **IntersectionObserver** (fires reliably for elements intersecting on load) and let it trigger the GSAP tween:
```js
const io = new IntersectionObserver((es)=>es.forEach(e=>{ if(!e.isIntersecting) return;
  const t=e.target.children.length?[...e.target.children]:[e.target];
  gsap.to(t,{autoAlpha:1,y:0,duration:.6,stagger:.08,ease:'power2.out',overwrite:'auto'}); io.unobserve(e.target); }),
  {rootMargin:'0px 0px -8% 0px', threshold:.06});
groups.forEach(g=>{ gsap.set(targetsOf(g),{autoAlpha:0,y:20}); io.observe(g); });
setTimeout(()=>groups.forEach(revealAll), 4000); // FAILSAFE: never leave content hidden
```
Always ship the failsafe + a `prefers-reduced-motion` short-circuit (add a class that releases the gate) + keep the pre-paint hide keyed to an **attribute present in the HTML** (e.g. `[data-reveal] > *{visibility:hidden}`), not a JS-added class, to avoid a flash.

### 32. The in-app preview browser doesn't fire IntersectionObserver or scroll reveals
**Symptom:** after wiring reveals, the preview pane shows sections "stuck hidden" and `getComputedStyle(...).visibility === 'hidden'` even for the hero — but the code is correct.
**Cause:** the pane renders in a non-painting/background tab where IntersectionObserver callbacks and scroll-driven triggers don't run. It's a measurement artifact, not a site bug.
**Fix:** verify reveal/scroll animations in a **headless WebKit** run (Playwright): load, wait, assert `visibility`/`opacity`, scroll to below-fold elements and re-assert, screenshot for the human proof. (Also the Safari-render partial check — see Pitfall 19.) Don't diagnose "stuck hidden" from the pane.

### 33. Read (and reuse) the existing site freeform code before writing your own
**Symptom:** you `set_site_freeform_code` and overwrite an existing schema block / analytics / an already-wired GSAP reveal system; or you add a SECOND animation layer that fights the first.
**Cause:** `set_site_freeform_code` / `set_page_freeform_code` **REPLACE** the whole block, and many Webflow templates already ship a reveal system (e.g. GSAP+ScrollTrigger keyed to a `[data-…-transition]` attribute) plus schema/`::selection`/font-smoothing in the head.
**Fix:** `get_site_freeform_code` FIRST; preserve everything and append. If a reveal system already exists, **activate it** (tag the right wrappers) rather than adding your own — one source of motion. When you must improve it (e.g. add the missing reduced-motion guard, or swap ScrollTrigger→IntersectionObserver per Pitfall 31), edit that block in place and keep its fallbacks (`gsap-not-found`, `noscript`).
**Verify a large re-send byte-for-byte.** Appending to a freeform block or an `HtmlEmbed` means re-sending its *entire* existing content, and one wrong character in ~10KB of working nav JS kills that component on every page it ships to. Don't trust the retype: (1) **before** editing, fetch the live page and extract the existing `<script>`/`<style>` block to a file *mechanically* (regex over the fetched HTML — no transcription involved), (2) `node --check` it, (3) make the edit, (4) after publishing, extract again and diff against the saved file — the untouched part must come back **identical**, and a length difference alone tells you something drifted. Two further safety properties worth knowing: freeform/embed edits only reach the site on **publish**, so you can write → read back → verify → and only then publish; and appending *after* the existing block (rather than merging into it) keeps the original bytes contiguous and the diff trivial.

### 34. Premium mobile menu, JS-free (extends Pitfall 26)
**Pattern:** a full-screen overlay menu that reads as "designed," not a default dropdown: checkbox-hack (`input#toggle` + `label`), overlay `position:fixed; inset:0` with `opacity/visibility` transitions; large serif links that **stagger** via per-child `transition-delay` (nth-child or a `--i` var); the hamburger→X morph on 3 `<span>` bars; scroll-lock via `body:has(#toggle:checked){overflow:hidden}`; the primary CTA pinned at the bottom; and a `@media (prefers-reduced-motion:reduce)` branch that drops the transforms/stagger. Panel ~200-350ms, icon morph ~150-250ms. All CSS in the nav component's HTML embed → site-wide via the component.

---

## Part 5 — native Webflow Navbar & embed-layout traps (added after a native-navbar build)

### 35. Webflow `.w-container` clearfix `::before`/`::after` become flex items
**Symptom:** you set a NavbarContainer / Container to `display:flex; justify-content:space-between`, margins are `0`, only two real children are in flow (e.g. logo + hamburger), yet they render **centered** instead of pinned left/right. `getComputedStyle` confirms `justify-content:space-between` — the paradox.
**Cause:** Webflow's built-in `.w-container` ships a clearfix — `::before` and `::after` with `content:" "; display:table`. Inside a flex container those two zero-width pseudo-elements become **flex items**; with `space-between` there are now four items (`::before`, logo, hamburger, `::after`) and the pseudos seize the outer slots, pushing the real content toward the middle (the logo lands ~⅓ in, not at the edge). The measurement is genuinely paradoxical — margins 0, two real children, `space-between`, yet centered.
**Fix:** `#nav > div::before, #nav > div::after{display:none}` — the clearfix is useless in a flex row. Two neighbours of the same trap: `#nav > div` **also matches the sibling `.w-embed` `<style>` div** (both are direct children of the NavbarWrapper), so when you measure "the row" you may grab the wrong one; and `.w-container` carries Webflow's own **`max-width:728px` at ≤991**, the source of a mystery 728-px row width and a ~2 px off-centre when you expected full width. Override `max-width` when the nav must span like a wider content container. **Better — avoid the trap at the source:** use a plain **Block/Div** for the inner wrapper instead of the built-in **NavbarContainer** (`.w-container`); a Block has no clearfix `::before/::after`, so there's nothing to `display:none` and no 728-px cap to fight.

### 36. An embed's ID-selector layout silently overrides the Designer Style panel
**Symptom:** the user reduces padding on the nav's class (`.nav-container`) in the Style panel and "it doesn't even work" — the published site ignores every value.
**Cause:** the styling embed owns that box-model with an ID-scoped selector — `#nav > div{padding:…}` is specificity **(1 id, 0, 1 type)**, which outranks the element's class (`.nav-container` = 0,1,0). Same root as Pitfall 1 (code beats native), but here it's the *user's own Designer edits* that die, so the editor itself looks broken. (The class may not even exist on the published site yet — a Designer-only, unpublished class the embed was always going to override.)
**Fix:** decide who owns the box-model. Either (a) keep padding/margin/width in **native classes** (Style-panel-editable) and put only the un-native parts (the `:has()` overlay, the clearfix fix) in the embed; or (b) own it fully in the embed and tell the user that class won't move it. To align a nav with page content, don't hardcode a gutter — **match the content container's responsive padding at each breakpoint** inside the embed (worked example G), so the nav tracks the content automatically and no Style-panel edit is needed.

### 37. Component-nested HtmlEmbed: `get`/`set_settings` needs `scope_component_id` + an object `element_id`
**Symptom:** `get_settings` / `set_settings` on an `HtmlEmbed` inside a component returns **"Element not found"**, even though `get_all_elements` (with `scope_component_id`) just listed that exact element id.
**Cause:** the lookup for an element inside a component definition must be routed into that component's tree, and `element_id` must be the **object** form — a bare string or `{id}` is rejected (the tool asks for `component` + `element`).
**Fix:** pass `element_id:{component:<compId>, element:<elId>}` **and** `scope_component_id:<compId>` on the same action. The embed code lives under key **`code`**, value group `static_text` (`value` = the whole `<style>…</style>` / `<script>…</script>` string). Snapshot the current `code` to a local file first; after a large rewrite read it back and **hash-compare** to your file. Keep the `<style>` string free of literal double-quotes/backslashes (percent-encode data-URIs — `%22`, `%3C`, `%20` — and use single quotes in `content:''`) and it stays JSON-safe as a single-line tool argument, no escaping.

### 38. Native Webflow Navbar — you style one the user placed; you can't build it (extends Pitfall 26)
**Symptom:** you want a native nav but `data_element_builder` has no `NavbarLink` / `NavbarMenu` / `NavbarButton` type; and a freshly-dropped Navbar can be invisible to the Data API while it's still wrapped in a component.
**Flow:** the native Navbar is a fixed element family — `NavbarWrapper (#id, .w-nav) > NavbarContainer (.w-container) > NavbarBrand / NavbarMenu(NavbarLink…) / NavbarButton`. Ask the user to drop a Navbar element; if the API can't see it, ask them to **detach it from its component** so it surfaces in the page tree (you can re-componentize it yourself afterwards).
**Wiring (headless once visible):** native links are a **setting, not `set_link`** — `set_settings` key `link`, value `static_link:{mode:'page', to:<pageId>}` (a NavbarLink/Dropdown rejects `set_link`: *"only Link elements support links"*); an empty TextBlock or the DropdownToggle rejects `set_text` → initialise the text via `set_settings static_text.value` or write the inner `String` node; add `data-collapse="medium"` on the wrapper so the mobile breakpoint collapses. **Style from ONE HtmlEmbed inside the component**, every rule scoped under the wrapper's `#id`, because the Style panel can't express the fixed-overlay `:has()` mobile menu. This is the *native* counterpart to the JS-free checkbox-hack nav (Pitfall 34) — the mobile menu here keys off `#nav:has(.w-nav-button.w--open)` instead of a checkbox.

### 39. Migrating a custom nav → native leaves per-page duplicate navs
**Symptom:** after swapping a hand-built header for a native Navbar, the published site shows **two navs stacked** on most pages.
**Cause:** the old nav was a component placed **per page**, so removing it from the template (or one page) does NOT remove it elsewhere — old and new both render.
**Fix:** sweep every page headlessly (fetch each URL, check for the old nav's root class, e.g. `.old-nav`) to get an exact delete-list; remove the old component instance on each page in the Designer — `unregister_component` errors while it's in use, so per Pitfall 20 it's a right-click **Delete Component**. Re-sweep afterwards to confirm only the native wrapper (`#nav`) remains site-wide.

### 40. Webflow Interactions (IX2/IX3) can't be authored via ANY API → an agent's nav motion/open-state is genuinely code-only
**Symptom:** you want the mobile-menu open animation, a hamburger→X morph, or staggered link reveals done "the native way" (Webflow Interactions in the Designer) instead of custom CSS — but there's no tool for it.
**Cause (verified, 2026, against Webflow's own docs + staff):** neither the Data API nor the Designer API can **create, attach, or trigger** Webflow Interactions — the official MCP overview's *Limitations* section states the server "cannot yet create or apply Webflow Interactions (IX3)," Webflow staff confirmed the same for IX2 on the developer forum, and the Designer API reference enumerates elements/styles/components/variables/pages but **no** interactions/animations/keyframes. Separately, `data_style_tool` writes exactly ONE class/combo + ONE pseudo from a fixed enum — `noPseudo, hover, active, visited, focus, focus-visible, focus-within, placeholder, empty, before, after, first-child, last-child, nth-child(odd), nth-child(even)` — so it **cannot express `:has()`, arbitrary `:nth-child(N)`, descendant (`#nav .x`), attribute (`[class]`), compound-state (`.w-nav-button.w--open`), or ID-scoped selectors** at all. Result: for an agent, the `:has()` open-state overlay, the per-item `nth-child(2..N)` stagger, and the `.w--open` button morph have **no native-API expression whatsoever** — a scoped `<style>` embed is the only way, and it's exactly the custom-DOM/custom-code fallback Webflow's own docs prescribe for anything the visual tools can't express (so it's sanctioned, not a hack).
**The leaner-navbar division of labor** (what to put where): keep in ONE small embed only the three genuinely code-only effects — `#nav:has(.w-nav-button.w--open)` overlay open-state, `nth-child` stagger delays, and the `::before/::after` hamburger morph. Push everything else OUT of the embed and make it native: per-breakpoint gutters + max-width and tablet-and-below hover removal → native `update_style` records (breakpoint- and pseudo-scoped); the dropdown chevron → an inline `<svg>` via whtml (Pitfall 24), not a `mask-image` data-URI; the dropdown close-behaviour → the native `data-hover`/`data-delay` attributes (Pitfall 27); and dodge the clearfix fix entirely with a plain Block instead of the NavbarContainer (Pitfall 35). If the site is human-maintained, the overlay/morph/stagger can instead be handed off as a **Designer-only IX task** (Webflow ships official overlay+stagger templates built entirely in Interactions) — more "native," but unreachable by the agent, and less portable/diff-able than the scoped embed. Rule of thumb: on a navbar, roughly half of a naïve embed is code-only and half should have been native records — don't let the code-only half pull the rest into the embed with it.

---

## Part 6 — variables, style writes & the a11y-fix API surface (added after a variable-reorg + accessibility pass)

### 41. Dangling variable bindings after a variable rename/reorg — how to find and heal them headlessly
**Symptom:** after you (or the user) rename/move/delete Webflow variables — e.g. reorganising fonts into a `Headings/` group — the Style panel shows the property as **"… (deleted)"** (Font Serif (deleted), a colour (deleted), a size (deleted)). The published site may still render (it reflects the *last* publish) but it breaks on the next publish.
**Cause:** a style binds a property to a variable *by ID*. Deleting/replacing the variable leaves every binding dangling on the old, now-missing ID. One reorg can strand dozens of bindings (font-family AND colour/size/line-height).
**Detect (fully headless):** (1) read the live variable set — `data_variable_tool get_variables { queries:[{}] }` (the `queries` array is required; `pageId` is required top-level) — collect the valid `variable-…` IDs. (2) `data_style_tool get_styles { query:"all", include_properties:true }` — this is large and **persists to a file**; parse with Python/jq, don't inline it. Any property whose value is `{"id":"variable-…"}` where the ID is **not** in the live set is dangling. Group by the missing ID; infer intent from usage (serif/display font-sizes → the serif font var; small body/UI/button sizes → the sans).
**Fix:** `data_style_tool update_style { style_name, properties:[{ property_name:"font-family", variable_as_value:"variable-<new-id>" }] }`. Load-bearing facts, all verified: **`update_style` MERGES** — it changes only the named property and leaves size/colour/margins intact (so you can rebind one property safely); `variable_as_value` takes the **variable-id STRING**, not an object; use `property_value` instead for a literal; batch many via the `actions[]` array; then re-scan to confirm **zero** remaining dangling bindings on the target var. Caveat: a big variable cleanup usually also leaves dangling bindings on **orphan template classes** you don't use (`container-medium`, `text-color_*`, `margin-bottom_*` …) — those never render, so heal your real (used) classes and treat template orphans separately (leave or delete, don't rebind blindly).

### 42. Data-API dead-ends that force a Designer step (surfaced during an accessibility pass)
Some edits have **no** Data-API path and must be done in the Designer / Site Settings — know them so you don't burn calls discovering it live:
- **`set_tag` is rejected on Webflow-native widget elements.** A `DropdownList` (Webflow renders it as `<nav>`), and similar widget internals, return **"Element does not support setTag"**. So you can't re-tag the `<nav>` answer panels of an FAQ/accordion built on the Dropdown widget to `<div>` via the API — and a 12-item FAQ then floods the landmark list with a dozen `<nav>`s. Fix in the Designer (Element settings → Tag → Div), or neutralise the landmark with a `role` attribute via `set_attributes`.
- **`<html lang>` / the primary site locale is read-only** through the API (`data_localization_tool` writes only *secondary* locales). Set the site language in **Site Settings → General → Language** and republish — this is the single highest-impact a11y fix (WCAG 3.1.1, one setting fixes every page) and it is Designer-only.
- Interactions (IX2/IX3) → Pitfall 40. A skip-link's "visually-hidden-until-focus" CSS → Designer styling.

**What the Data API CAN do for accessibility (all headless):** add `aria-label` or any attribute — `data_element_tool set_attributes { id:{component,element}, scope_component_id?, attributes:[{name,value}] }` (fix the shared nav/footer component ONCE → it propagates to every page); change a real Heading/Block/Section tag — `data_element_settings_tool set_tag { element_id:{component,element}, static_value:"h3"|"main"|… }` (keep the element's style class so the visual size is unchanged); set `<img>` alt via element settings. **Verify-before-you-fix:** Webflow's runtime JS injects `role=button` / `aria-expanded` / `tabindex` onto its native menu-button and dropdown-toggle, so a raw-HTML "control has no accessible name / not focusable" finding is **partly self-healing with JS on** — still add a static `aria-label`, but confirm the dynamic state in a real browser before treating it as broken.

---

## Part 7 — registered scripts, an iOS-only paint bug & big-rewrite verification (added after a mobile-nav rescue)

### 43. `register_inline_script` is a maintenance trap — prefer an `HtmlEmbed` in the component that owns the behaviour
Registered site scripts (`data_scripts_tool register_inline_script` + `set_site_scripts` / `add_site_script`) look like the tidy way to ship site-wide JS. Four properties make them a poor default, all verified:
- **2000-character cap** on `source_code` (schema-enforced). Real fixes outgrow it fast and you end up code-golfing — shortening identifiers, dropping robustness guards — which is the opposite of maintainable.
- **The site owner cannot find them.** They are not in Site Settings → Custom Code (that page holds the *freeform* head/footer blocks) and not in the Designer. Only the API sees them, so a user who wants to read or tweak "that script you added" is stuck asking you.
- **Applied-script changes need a publish** to reach even staging — `set_site_scripts` alone changes nothing live.
- **They cannot be deleted.** `delete_registered_script` returns **HTTP 400** — tested while applied, while unapplied, and after a fresh publish with nothing applied. The registry is effectively append-only: every version you register stays listed forever. (`get_site_scripts` returning 404 *"Custom code block not found"* is just the **empty** state — nothing applied — not an error.)
**Use instead:** an `HtmlEmbed` inside the component that owns the behaviour (nav JS in the nav component → Pitfall 37 for the call shape). No length limit, visible and editable in the Designer next to the thing it affects, ships wherever the component ships, and deleting the element removes the code. Registered scripts remain reasonable for genuinely global third-party snippets you never intend to hand back to the user. Group by the reader's mental model — if the component already has embeds named `CSS` and `JS`, put CSS with CSS and JS with JS rather than inventing a feature-shaped hybrid; the owner's filing system wins on their own site.

### 44. iOS-only blank panel: a scrollable, absolutely-positioned panel inside a `position:fixed` sheet → portal it
**Symptom:** on a real iPhone a mobile-menu panel renders **blank** — the content is in the DOM with correct geometry, it simply isn't painted. Everything else in the sheet draws fine.
**Not reproducible** in Playwright/headless WebKit, Chrome device mode, or desktop Safari — Pitfall 19's blind spot in its sharpest form. Budget for on-device iteration, or you will keep "fixing" it against a green test suite.
**Cause:** an iOS compositing/paint failure for a scrollable (`overflow-y:auto`), absolutely-positioned child inside a `position:fixed` sheet. **Transforms are not the trigger** — verified by removing them from panel and sheet in turn; nor is opacity, nor forcing a repaint.
**Fix (portal / teleport):** when the panel opens, **move the real element** to `<body>` as `position:fixed` in a clean paint context, sized to the slot it occupied; restore it exactly on close (original parent, original next-sibling, original inline `style`). Move, don't clone — a clone duplicates DOM the owning JS still manages. Compute the slot from **stable neighbours** read fresh each time (e.g. pill-row bottom → CTA top), not from the panel's own cached rect: a cached rect goes stale on devices with a dynamic viewport and the panel then covers the whole screen.
**The tax you must pay back:** once the node leaves its parent, every `parent.querySelector('.child')` in the owning JS silently misses it (`if (!t || !p) return` skips that branch), and anything the JS does to the *sheet* no longer reaches the panel. So far that meant re-asserting "exactly one active tab" yourself, and mirroring the sheet's drag `transform`/`transition` onto the portaled node — mirror by *following* what the sheet does (observe its `style` attribute), never by reimplementing the gesture. **When a new symptom appears in a portaled UI, suspect this class of cause first.**
**Diagnosing without a debugger:** you can't attach devtools to someone else's phone. Ship a temporary gated script (`?diag=1`) that renders the state you need as **text on screen** for the user to screenshot, and a second one that switches between candidate fixes (`A`/`B`/`C` buttons) so a single hand-off tests several hypotheses instead of one.

### 45. A Webflow page serves TWO stylesheets — grep both, and don't read them from JS
**Symptom:** you fetch the page CSS, grep for a rule you know exists, find nothing, and conclude it isn't there (or that some other code owns the value).
**Cause:** the page links **two** sheets — `…webflow.shared.<hash>.min.css` (small, shared) and `…webflow.<siteId>.<hash>.opt.min.css` (large, page-optimised). Taking the first `<link rel=stylesheet>` (the reflexive `head -1`) usually lands on the small one.
**Also:** walking `document.styleSheets[].cssRules` from the page throws `SecurityError` for both — they're served cross-origin from the CDN — so an in-page scan reports "no matching rules" and, if you `catch { continue }`, does it silently.
**Fix:** collect every `<link rel=stylesheet>` href, fetch them all, concatenate, then search — stripping whitespace before matching, since the files are minified (`padding-left:1rem`, not `padding-left: 1rem`). Use the CSS only to find *which rule* supplies a value; for the effective value, `getComputedStyle` in the browser is ground truth. → sharpens Pitfall 21's "fetch the CSS and grep for your rule".
**Two more ways this check lies to you:** (a) the page-optimised sheet's path includes a `/css/` segment you can easily drop when hand-constructing the URL instead of reading it from the page (`.../<siteId>/css/social-plus.webflow.<pageId>.<hash>.opt.min.css`) — omitting it 404s **silently** and a `grep` on the empty/error body returns zero matches exactly like "styles never compiled," which can burn several publish-and-debug cycles chasing a bug that never existed. Always extract the href from the fetched page HTML, never reconstruct it, and sanity-check the fetched file's byte size before concluding anything from a zero-match grep. (b) minified CSS **rewrites color literals** — `rgba(46,230,205,.75)` ships as `#2ee6cdbf` — so grepping for the rgba/hex string you wrote returns zero even when the rule is live; grep for a distinctive px value or the class name instead. And use `grep -o '…' | wc -l` for real occurrence counts, not `grep -c` — minified CSS is one giant line, so `-c` maxes at 1 regardless of how many times the pattern actually appears.

---

## Part 8 — whtml span-class stripping, Block-text writes & icon-font ligatures (added after the Vise page build)

Icon fonts are a legacy of the AI page family (page-level head code). The design system's icons foundation (`design-system/foundations/icons/`) uses inline SVG and the site stylesheets load no icon font, so a new build should not need pitfalls 46 and 48; they stay here for the pages that already use Material Symbols.

### 46. whtml strips a class that is an inline span's ONLY class — stacked unknown classes survive
**Symptom:** icon-font spans come out of `data_whtml_builder` classless — `<span class="material-symbols-outlined">close</span>` is inserted as `<span>close</span>` — so every glyph renders as its raw ligature text ("close", "inbox", …).
**Verified boundary (Vise build, 27 casualties in one section pair):** a class is dropped when it is the span's **only** class AND has no rule in the `css` param. Unknown classes **stacked after a known first class survive** (`vise-diff-label vise-lbl-without`, `vise-wf-item is-active` — all kept, correctly stored as combo classes). `data-*`, `role`, `aria-*` and `href` attributes survive too (`target="_blank"` still drops → Pitfall 23).
**Prevention is unreliable:** a rule in the `css` param usually saves the class but NOT always — in the same build, `vise-wf-desc` spans lost their class *despite* a css-param rule (second span inside a styled span; the sibling `vise-wf-title` survived). So treat verification as mandatory: after every whtml call that carries classed inline spans, run a live-DOM or `children_depth:-1` check for style-less spans and re-apply.
**Recovery:** `create_style` for the missing class (for an icon font include the font properties AND `text-transform:none` → Pitfall 48), then re-apply per element with `set_style`. Finding the naked spans is the tricky part: element-tree dumps **omit String text**, so you can't match by glyph name — match structurally instead: the first style-less `Span` child of each known parent class (label, banner, key, row, title, badge, button…), collected from a `children_depth:-1` dump.

### 47. `set_text` refuses plain div Blocks — write to the String child element
**Symptom:** `set_text` on an element that visibly contains text returns **"This element doesn't support text"**.
**Cause:** `set_text` only accepts text-typed elements (Heading, Paragraph, TextBlock, Button, TextLink, LinkBlock). Pages built in the Designer are full of plain `Block` (div) wrappers around a `String` node — the MCP/Vise hero eyebrow, subtitles, button-text divs and card copy are all this shape.
**Fix:** target the **String child's** element id with `set_text` — that works everywhere. The String is the Block's only child in the tree dump. Headings and buttons still take `set_text` directly.

### 48. Icon-font ligatures break under inherited `text-transform: uppercase`
**Symptom:** a Material Symbols span inside an uppercase pill/label renders the glyph NAME in caps ("CLOSE") while the identical span elsewhere renders the glyph.
**Cause:** ligature substitution runs on the *transformed* text and is case-sensitive; the parent's `text-transform:uppercase` turns `close` into `CLOSE`, which matches no ligature.
**Fix:** `text-transform:none` on the icon class — put it in the native Style record so it also holds when head-code CSS isn't loaded (canvas). Also remember the icon-font stylesheet on this page family is **page-level head code**, not site-wide: a new page only gets it if its head code includes the `Material+Symbols+Outlined` link.

---

## Part 9 — freeform-code & style-write API traps (surfaced across a multi-week bento-grid rebuild)

### 49. `set_page_freeform_code`/`set_site_freeform_code` reject ANY `<script>` tag with HTTP 406 — even content already stored there
**Symptom:** you `get_page_freeform_code`, see an existing `<script>…</script>` block in the returned content, change one unrelated line, write it back — **406**. Stripping the script and resubmitting CSS-only content succeeds instantly. Re-testing byte-identical, untouched pre-existing content (isolated down to a single `<script>` tag with a trivial IIFE body) **also 406s**, on both `head` and `footer` locations. Angle brackets elsewhere (CSS `@property --x{syntax:'<percentage>'}`) are completely fine — it is specifically `<script>` tags that the write path rejects, even though the *read* path returns them without complaint.
**Implication:** whatever script content IS currently stored in a page's freeform block was set through the Designer's own custom-code UI (which doesn't run this validation), not through this API — and once you need to touch that block for ANY reason via the API, you cannot round-trip the script back in.
**The documented fallback can also dead-end:** `register_inline_script` + `add_page_script`/`add_site_script` is the sanctioned alternative (Pitfall 43) — but on some sites/pages BOTH `add_page_script` and `add_site_script` return **404 "Custom code block not found"** for a script that registered successfully, with no working alternative left at all via the API.
**Recipe:** before writing to a freeform block, `get_*_freeform_code` first and scan for `<script>`. If present: split it out, write back only the script-free HTML/CSS via the API, then try `register_inline_script` → `add_page_script`/`add_site_script` for the script. If that 404s too, stop calling APIs and hand the user the exact `<script>…</script>` text with the literal instruction to paste it into the Designer's Page Settings (or Site Settings) → Custom Code panel — don't keep guessing at routes. Small trap along the way: `register_inline_script`'s `display_name` is schema-validated to **alphanumeric characters only** (no hyphens, no spaces) — `"hc-hero-cloak"` 400s, `"hcHeroCloak"` doesn't.

### 50. Freeform code also 406s on external resource references
**Symptom:** a `<link rel="stylesheet" href="…">` or `@import url(…)` inside `set_page_freeform_code`/`set_site_freeform_code` content returns 406, same failure class as Pitfall 49 — a plain `<style>` block with no external reference is fine.
**Fix:** put the external `<link>`/`@import` in an **HtmlEmbed** element instead (`data_element_settings_tool set_settings` key `code`) — embeds allow external resource references that raw freeform code rejects.

### 51. An active Designer session can lock parts of the write API — don't chase a phantom bug
**Symptom:** while the user has the Designer open on the same page, `update_style` can throw an MPS "[Conflict] style block store" error, `set_style` can fail "styles not found" on classes that visibly exist, and `set_page_freeform_code` can 406 on content that isn't touching Pitfall 49/50 at all. Reads keep working throughout.
**Fix:** this is a session-lock, not a data problem — wait for the Designer tab to close (or ask the user to close it) and retry unchanged. Don't start rewriting styles or freeform content to work around it; you'll ship a style default whose paired script/class change never actually landed.

### 52. Newly-created classes are invisible to `set_style` in a multi-class array for several minutes
**Symptom:** `set_style {style_names:["new-class"]}` alone works instantly after `create_style`; `set_style {style_names:["existing-class","new-class"]}` fails "styles not found" for the same class, for several minutes — even though `query_styles` already returns it. Waiting 5+ minutes in-session did not reliably resolve it.
**Fix:** don't create-then-combine in two calls. Use `data_whtml_builder` with the full class list in the `html` and matching rules in the `css` param — it creates the element, the classes, and the class *application* in one atomic pass, bypassing the lookup that's stale. Design new decorative compositions as self-contained whtml inserts rather than `create_style` → `set_style`.

### 53. `set_style` REPLACES the element's ENTIRE class list — never use it to "just test one class"
**Symptom:** a quick debugging call, `set_style {style_names:["test-class"]}`, on an element that already carried `["card","card-w2"]` — silently strips both original classes. The element loses `position:relative`, `overflow`, its grid-column-span, everything `card`/`card-w2` provided; its absolutely-positioned children then re-anchor to the nearest OTHER positioned ancestor and render on top of a completely different section. This shipped to a live published page before being caught (in the Designer AND on staging simultaneously).
**Fix:** `set_style` is a full replacement, not a toggle/add — always pass the element's complete intended class list, never a single class "just to check something." After any `set_style` experiment, immediately re-query the element's `styleNames` to confirm what actually landed, and audit sibling elements for collateral damage if the call touched a shared layout.

### 54. whtml's `css` param rejects pseudo-elements — but `update_style` on an existing class accepts them fine
**Symptom:** `data_whtml_builder` with a `css` param containing a `::before`/`::after` rule fails with an explicit parser error refusing the `::` selector.
**Fix:** build the overlay/decoration as a real nested child `<div>` in the `html` instead of a pseudo-element. If you need a pseudo-element specifically, apply it AFTER the class exists via `data_style_tool update_style {…, pseudo:"before"}` — that path has no such restriction.

---

## Part 10 — CSS rendering traps: blend modes, color rewriting, breakpoint sizing & headless-Chrome limits

### 55. `mix-blend-mode` on a nested element can bleed through its own container and blend with the WHOLE PAGE
**Symptom:** a `mix-blend-mode:soft-light` grain/texture layer scoped to one card, with `isolation:isolate` on the card itself, still visibly blends against content far outside the card — shipped as a page-wide washed-out gray film on a live published page. `isolation:isolate` on the ancestor did **not** reliably contain it in this rendering context.
**Fix:** don't use blend modes for texture/grain overlays in Webflow at all. For plain texture, a low-opacity layer with no blend mode is enough. For breaking up gradient **banding** specifically (the situation blend modes are usually reached for), two `feTurbulence` SVG data-URI noise layers on one element — a white-speckle layer (alpha ≈.42) stacked with a black-speckle layer (alpha ≈.62), combined at ~.3 layer opacity — reads as a frosted, grain-broken surface with zero blend mode and neutral luminance (blacks stay black, unlike a single white-only speckle layer which visibly lightens dark regions).

### 56. Runtime-only combo classes get silently PURGED as "unused" on the next Designer save/publish
**Symptom:** a combo class that JS only ever *adds at runtime* (never present on any element inside the Designer itself) works fine right up until the next time the Designer autosaves or the user publishes from the Designer — then it's gone, along with whatever hover/active state it drove. Reads as "the styling broke on its own."
**Cause:** Webflow's cleanup treats "no element in the Designer currently carries this class" as unused and purges the Style record, regardless of whether JS applies it at runtime.
**Fix:** permanently apply the combo to ONE real element in the Designer — ideally an element where that state is ALSO the correct default/no-JS-yet state, so the assignment is doubly justified. That makes the class genuinely "used," visible in the canvas, and survives cleanup; the runtime script just moves the class around from there. After any Designer session on a page with runtime-toggled classes, re-grep the published CSS for the combo selector to confirm it's still there.

### 57. Headless Chrome on macOS silently refuses to render below ~485 CSS px
**Symptom:** `--window-size=390,H --screenshot=out.png` produces a 390-px-wide PNG that LOOKS exactly like a genuine mobile-overflow bug — nav items and body text sliced off at the right edge — but it's actually a true ~485px-wide render that got cropped to the requested 390, not real content overflow.
**Fix:** don't diagnose small-viewport (< ~485px) issues from headless-Chrome screenshots at all. Measure the real thing instead: inject a probe script that writes `clientWidth`/`scrollWidth` and any offending element rects into the DOM, then read it back with `--dump-dom` (no CDP/websocket dependency needed); or verify on a real device / simulator.

### 58. Put desktop-only, wide/overlapping layouts on `large` (≥1280px), never on base
**Symptom:** a wide multi-item rail or overlapping-card layout sized for a 1280px container, set on the base breakpoint, overflows every viewport from 992px to 1279px — base applies 0–1279 (→ Breakpoints table above), so "desktop" values there leak into the whole tablet-and-up range below 1280.
**Fix:** base = the safe/narrow-container grid, `large` = the expressive wide-desktop treatment, `medium`/`small`/`tiny` = further downsizing from there. Applies to combo-class transforms too — a rotation/transform set on a combo's BASE beats a `transform:none` set on the parent class at a narrower breakpoint, because selector specificity outranks the media query.

---

## Part 11 — real-artwork compositing, Figma-sourced designs & verification methodology (added after a from-scratch bento-grid design port)

### 59. Bake the design tool's own export as the background, under live UI, instead of hand-recreating it in CSS
**Context:** porting a visually rich section (glows, gradients, texture, photography) where the goal is genuinely pixel-identical to a design reference, not merely close. Hand-built CSS gradients/textures have a hard ceiling on organic, hand-made, or dithered artwork no matter how carefully colors and geometry are sampled from the reference (→ Pitfall 60) — two full iteration rounds of "more precise" gradient forensics still read as visibly synthetic.
**Recipe that actually reaches 1:1:** export each section/card at 2x from the design tool **at its own native design coordinates** — don't rescale or reposition it. Set it as the live element's `background-image` at `background-size: auto <designHeightPx>px` (locks the export's native aspect ratio) — **never `background-size:100% 100%`**, which silently skews/compresses the baked art (most visible as compressed or "kerned-together" baked TEXT) the instant the live container's rendered size drifts even slightly from the export's original design size — which it will, after any grid restructure, breakpoint reflow, or content-driven resize. Then let the real, live, interactive UI render on top at the same coordinates the export was measured from — since both were built from the same design, everything lines up within a pixel with no manual alignment needed.
**Three traps inside that recipe:**
1. **Don't apply an alignment "correction."** A template-match score suggesting a small pixel shift is usually wrong; an unshifted (0,0) placement is usually right, and baked TEXT is the tell — text ghosting/doubling against the live DOM at a shifted offset is what proves zero-offset was correct, since text is the only element sharp/high-contrast enough to disconfirm a plausible-looking shift.
2. **Baked multi-line text still visibly double-images against live DOM text at the same position**, even at the correct offset, because the design tool wraps and kerns text differently than the browser does. Fix by setting the LIVE text's `color` to `transparent` — the pixels come from the baked art, the real text stays in the DOM for accessibility and SEO, and the double-image disappears.
3. **A live interactive element meant to sit over its own glyph baked into the art** (e.g., a button icon that's both baked into the export AND rendered live on top so it stays clickable) must be anchored from the SAME edge the export was authored from — almost always design-left, via an explicit `left:<designPx>px; right:auto` override — never the CSS-conventional opposite edge (`right:1.5rem`), which re-measures from the container's actual right edge on every render and visibly separates from its baked twin the moment the container's rendered width isn't exactly the design width.

### 60. "1:1 to a design reference" is easy to falsely certify — point-sampling passes while a human still sees a fake
**Symptom:** coarse pixel-color sampling and cropped-screenshot comparisons report a match, get reported as "done," and the result still visibly reads as an approximation to a human reviewer.
**Cause:** the tells a human catches instantly — gradient banding, plastic-smooth falloff, missing grain/texture — are exactly what coarse pixel sampling is blind to; a handful of sample points can match while the overall gestalt is wrong.
**Fix:** verify with precisely-ALIGNED side-by-side crops — real DOM `getBoundingClientRect()` rects on both the live page and the reference, at the same scale — not eyeballed regions or eyeballed screenshots. And treat two rounds of "more precise" gradient iteration without closing the visible gap as a signal to stop iterating CSS and switch to Pitfall 59's baked-export approach, rather than attempting a third, still-doomed round of hand-tuning.

### 61. Figma-sourced designs: `use_figma` follows whatever file is OPEN, not the `fileKey` argument; `export_video` needs a top-level frame
**Symptom A:** `use_figma {fileKey: X, code: "...node lookup..."}` returns "node not found" even for a node you can see exists in file X.
**Cause:** the plugin tool runs inside whatever file the user's Figma **desktop app** currently has open — a mismatch with the `fileKey` argument doesn't error, it just silently operates on the wrong (possibly empty) file.
**Fix:** probe before trusting a lookup failure — `figma.root.name`, `figma.currentPage.children.length` — to confirm you're actually in the intended file before concluding a node doesn't exist.
**Symptom B:** `export_video` on a nested/sub-clip node errors "Export root must be a top-level frame."
**Fix:** export the whole top-level frame as one video, then crop the specific element out with ffmpeg using that element's x/y/width/height from `get_metadata`.

### 62. Don't hand-extract "grain" from a flattened design export — it's a trap, and it's usually unnecessary
**Symptom:** a high-pass-filtered "grain" tile cropped from a reference export, then contrast-boosted and mirror-tiled for coverage, ships as glaring repeated artifacts (verified incident: bright outline rings repeating across every card) instead of subtle texture.
**Cause:** a small high-pass crop is likely to pick up structure that isn't grain at all — a UI mockup's rounded corner, an edge, a seam — and tiling amplifies that structure across the whole surface. Separately: genuinely clean grain regions in a real export high-pass to near-nothing (alpha ≤16/255) — what usually reads as "grainy" in a reference is color dithering at gradient edges, not an applied texture layer.
**Fix:** procedural SVG `feTurbulence` noise at low opacity (→ Pitfall 55) is visually equivalent to real extracted grain and carries none of this risk. Whichever source you use, render the candidate tile at its intended final opacity, at actual card size, and look at it before applying it anywhere — the failure mode above is invisible at 100% opacity in an image viewer and only shows up composited at low opacity on the real surface.

### 63. A session's scratch/temp directory can be wiped mid-session — copy one-off user inputs out immediately
**Symptom:** a user-provided reference export or screenshot, needed later in the same session, is simply gone from the scratchpad — no error, just absent.
**Fix:** the moment the user hands over a design reference, export, or any input meant to be used more than once, copy it to a durable path right away — don't leave the only copy sitting in scratch. This is agent hygiene, not a Webflow-specific bug, but it bit a real migration hard enough to note here: assets already uploaded to the Webflow CDN survive independently and don't need this treatment.

## Part 12 — components, link/SVG attributes and duplicated components (added after the Developer Portal rebuild, 30 Oct 2026)

### 64. Hand-building buttons and links from the design board instead of using the site's components
**Symptom:** the page looks right, but its buttons are bespoke `fr-button` classes with inline SVGs, so they miss the site's hover border animation, the arrow component, the aria-label binding and the tracking ids, and every future button change skips them. The owner rejects the build.
**Fix:** inventory components first (`query_components` for button, link, icon, card, section) and insert instances; whtml only for layout and text. The "Site conventions first" list in `references/site-conventions.md` is the gate.

### 65. A duplicated component keeps the source's DOM id — `remove_attribute` reports success but changes nothing
**Symptom:** `duplicate_component` of `Button / Talk to Sales` gives a copy whose root still renders `id="talk_to_sales_button_click"`, so its clicks fire the sales trigger. `remove_attribute` on `id` returns "Attributes removed" and the id is still there.
**Fix:** the id is the `domId` setting, not an attribute: `data_element_settings_tool set_settings` key `domId` with `clear: true` (and `scope_component_id`). Check with `get_settings all_raw_settings`.

### 66. Links built by whtml keep raw `href` attributes and open in the same tab
> Same problem as 23 seen from the build side; the `rel` rule is 74.

**Symptom:** after the build each link has both a `link` setting and a leftover `href` attribute; external links have no `target`/`rel`.
**Fix:** per link, `set_settings` key `link` with `static_link {mode:"url", to, open_in_new_tab:true}` (no `rel`, see Pitfall 74), then `remove_attribute ["href","rel","target"]`, then `set_attributes` aria-label. Batch all links in one call.

### 67. Hardcoded hex in new classes instead of variables
A rebuild that looks right can still be rejected: every colour in the `fr-` classes was a hex literal. Bind with `update_style` + `variable_as_value`; a missing token needs Stefan's OK before it is created (rule 5 (updated 19 Nov 2026)). `-webkit-text-fill-color` refuses variables ("does not support setting a variable of type color") — set it to `currentColor`. `update_font_family_variable` with `custom_value` (to add a monospace fallback) returns an internal error; the variable keeps Webflow's default `sans-serif` fallback.

### 68. whtml rejects `:focus-visible` in its `css` param
Only `:hover`, `:focus`, `:active` are accepted. Build without it, then add the focus ring with `update_style` `pseudo: "focus-visible"` (Webflow publishes it with a `[data-wf-focus-visible]` fallback).

### 69. Image props take an asset id as a plain string
`set_component_instance_prop_values` has no image type: pass `type: "string"`, `string_value: "<assetId>"`. SVG icons uploaded via `create_asset` + S3 POST bind fine; clear the asset alt (`update_asset alt_text: null`) for decorative icons. Webflow publishes link props with `target="_blank"` but drops the `rel` value — browsers imply `noopener` for `_blank`, so this is acceptable.

### 70. Inventing a parallel class system instead of reusing the site's
The Developer Portal rebuild created `fr-hero`, `fr-padding`, `fr-container`, `fr-grid`, `fr-card`, … plus a new `Card / Resource` component, while the site already had `section padding_Y > page-padding > container-large > container-heading`, `superscript`, `button-group`, `grid-4`, `card-v1` and spacing/text utilities. Stefan rebuilt the header himself with the existing classes as the reference. Rule: the design board decides the look, the site's existing classes and components decide the build; map board → existing class first (`references/site-conventions.md` rule 6), propose any genuinely new class to Stefan before creating it.

### 71. `Card / Button` is not a clickable card
Its root is a div; only the nested `Button / Tertiary` is a link, its text is bound to the Title prop (the title shows twice) and its Aria-label prop is bound to nothing. For a whole-card link build a Link Block with `card-v1` + `c-outline` and the inner classes in `references/site-conventions.md` rule 6. (Found by the skill test run, 30 Oct 2026.)

### 72. Class names go stale, and some exist several times
`developer-portal_grid` existed in the morning of 30 Oct 2026 and was gone by the afternoon: Webflow purges a class automatically once nothing uses it (removing a section or unregistering a component deleted all 19 `fr-` classes in one go, so `remove_style` afterwards reports "not found"); a skill or memory that names a class is a hint, not proof. Confirm by exact-name `query_styles` before using it. `text-size-small` exists as FOUR global records with the same name (only `e87574c4…` has properties: 1rem / 1.4); don't create a fifth, and flag duplicates to Stefan.

### 73. No existing grid does 4 → 2 columns on tablet
`grid-4` is 4/4/2/1, `industry-grid-4` 4/3/2/2, `c-card_grid-4` is 2 columns. Stefan decides the tablet column count per page, by content (2 or 4). Don't override the shared class (site-wide blast radius, Pitfall 18) and don't add a combo silently: ask him.

### 74. A `rel` on a Webflow link renders as a stray `<link>` element
Setting `rel: "noopener"` in `static_link` or a link prop made Webflow publish `<a … target="_blank">…</a><link rel="noopener" href="…"/>` after every link (10 on the Developer Portal, 31 Oct 2026): invalid in the body and noise for crawlers. Set `open_in_new_tab: true` and no `rel`; browsers apply noopener to `target="_blank"` themselves. To clear an existing one, re-set the whole link without `rel`.

### 75. Most social.plus pages have no `<main>` and two banner `<header>`s
Only the homepage had a `<main>` (31 Oct 2026; /social/sdk, /pricing, /chat/sdk had none, plus a page `<header>` next to the nav's, which makes two banner landmarks). On every page you build, wrap the content between nav and footer in one `main` (`BY_CUSTOM_TAG` `main`, then `move_element`); a `header` inside `main` is no longer a banner. The other pages are a site-wide fix for Stefan to schedule, not a side task.

### 76. `Icon / External link` shipped `width="currentWidth" height="currentHeight"`
Invalid attribute values on a site-wide component (8 per SDK page). Removed on 31 Oct 2026; `.icon-small` sizes it. When reusing an icon component, read its attributes once.

### 77. Headless screenshots of the staging page can capture it unstyled
The first load sometimes paints before the Webflow CSS: wait for `load` plus ~2.5s (or for a styled computed value) before measuring; hide the sticky nav and the cookie banner before a crop.

### 78. whtml never creates Rich Text; a new Rich Text arrives with 17 placeholder children
`<div class="w-richtext">` in `data_whtml_builder` becomes a plain Block (the `w-richtext` class is dropped), so anything that looks for `.w-richtext` (the site's TOC script) finds nothing. Build the content with whtml, then `data_element_builder` `type: "RichText"` (with the `rich-text c-blog` classes), `move_element` each heading/paragraph/list into it in order (moves work), remove the 17 placeholder elements Webflow puts in a new Rich Text (h1–h6, blockquote, sample lists and paragraphs), and remove the empty Block. (Trust page, 31 Oct 2026.)

### 79. The table of contents is Slater's "TableOfContents" script, page-gated
The TOC markup and its CSS live in the `toc-embed` HtmlEmbed on the blog template (inside `.blog-aside > .toc-sticky`); the script is Slater file `https://slater.app/15116/45787.js`, which Slater only loads on detail_blog, detail_answers, detail_glossary and detail_product-update. On any other page copy the blog embed's code verbatim and add `<script src="https://slater.app/15116/45787.js" defer></script>` to it (`defer` matters: the embed sits before the article in the DOM). The script needs a real `.w-richtext` (Pitfall 78), `#toc-list`, and `.blog-aside` (it fades the aside in).

### 80. A hover on a shared cell combo lights up cells that are not links
The first framed grid put the hover on `c-cell` itself, which was fine while every cell was a link (Developer Portal). Reusing `c-cell` for the Trust certifications (plain divs) gave them a hover with nothing to click. Keep interaction states off a layout combo: `card-v1 c-cell` is the static cell, `card-v1 c-cell c-clickable` adds the hover and focus ring and goes only on Link Blocks. Before reusing any class, check its `:hover`/`:focus-visible` pseudos and whether the new elements are links.

### 81. A framed CMS grid shows grey bands until the cells stretch (About, 3 Nov 2026)
`grid-3` carries `align-items: start` and `padding: 2rem 0`, so a Collection List restyled as a framed grid (`grid-3 c-framed`, the 1px-gap trick) showed the line colour as grey bands above, below and under short cells. The `grid-3.c-framed` combo now sets `align-items: stretch` and zero top/bottom padding, and `card-v1 c-cell c-clickable` has `height: 100%` plus `justify-content: space-between` (wrap date + title in `card-content` so "Read more" sits at the bottom). Keep the column count dividing the item count at every breakpoint (9 items: 3/3/1), or an empty cell shows as a grey block.

### 82. Reused classes keep old breakpoint values that break framed sections on phones (About, 3 Nov 2026)
Moving `about_investor-logos-wrapper` into a framed section, I reset its base margins but it still had `margin-top: 2rem` at **tiny**. The margin collapsed through `page-padding` and `container-large c-framed` (no top padding or border), so on phones the section's full-width top rule sat 32px above the "+" markers and side lines. The same class also kept a stale `width: 25%` at small, and `investor-logo` kept a bigger `max-height` at small. Rule: whenever you restyle an existing class for a new layout, query it with `include_breakpoints: ["medium","small","tiny"]` and clear or rewrite every breakpoint value, not only base. Then measure at 390px: inside every `section.c-framed`, `section.top + 1px` must equal `.container-large.c-framed` top.

### 83. Anchor ids: create the section with its id instead of setting it afterwards (/press/news, 3 Nov 2026)
`set_dom_id` and `set_attributes` (`id`) both failed on whtml-built sections ("[Conflict] The operation could not be applied to the component map" / "internal error", Pitfall 25). What works: `data_element_builder` with `type: "BY_CUSTOM_TAG"`, `custom_tag: "section"`, `set_style` for the classes and `settings: [{key: "domId", static_text: {value: "company-news"}}]`. Then `move_element` the old section's `page-padding` into it and remove the old shell.

### 84. Never let a frame touch the nav, and never end a framed section with a margin (3 Nov 2026)
Stefan's rule: the frame (top rule, side lines, "+" markers) starts below the page header, never right under the nav. On /glossary the framed `main` was the first element after the nav. The fix was a `margin-top_L` spacer (existing class, see Pitfall 95) above it, and on the canvas the header sections got `hero-noframe`. Same family as Pitfall 82: on /answers the Pagination wrapper used `margin_L`. Its bottom margin collapsed out of `container-large c-framed`, so the section's bottom rule sat 50px below the bottom "+" markers, and the spacing above and below the button was unequal. Inside a framed container use padding (`padding_L`), never margin, on the last child. The pagination buttons now use the new `button is-secondary` combo (transparent background, `--social--light-grey` border, white text; hover `--social--dark-pill` background), added at Stefan's request, which matches the design system's secondary button.

### 85. Text in a static framed cell starts at the top (/partners/aws, 3 Nov 2026)
`card-v1` uses `justify-content: space-between`, so in a framed grid row the short cells pushed their paragraph down to the bottom, leaving a gap under the title. The `card-v1 c-cell` combo (static cells) now sets `justify-content: flex-start`, so the title and text start at the top in every static cell, site-wide. `c-clickable` keeps `space-between`, because a link cell's CTA belongs at the bottom. Before publishing a framed grid, compare the cells in one row: titles and text should line up at the top. A quote placed in a cell uses the page's quote style (`enlarged-paragraph` + a `superscript` attribution), not body text.

### 86. A framed component is built with Webflow's classes and variables; `framed.css` shows the intended look (About logo wall, 4 Nov 2026; rule updated 19 Nov 2026)
> **Rule (Stefan, 19 Nov 2026, replaces the 4 Nov wording below):** Webflow is king (134). `framed.css` and the section's `source.html` show the intended layout, spacing and type: build that look from the site's existing components, class chains and variables. A value with no Webflow equivalent is raised as a drift for the board and the design system, never added on the fly; a missing variable or class needs Stefan's OK first. The story below stays as the reason: approximating the look with an unrelated site class is still wrong. Ignore its instructions to create variables and name classes as `framed.css` does.

The inline logo wall (F04) went into Webflow as a flex row with the site's blue `superscript` caption, no fade and made-up paddings, while `design-system/sections/framed/framed.css` specifies a 12-column grid (caption span 3, marquee span 9; 4/8 under 992px; stacked under 768px), a grey Geist Mono caption (`--color-text-subtle`, 0.8125rem/500, 0.08em tracking, uppercase) on a `--color-frame` line, and a 10% mask fade on both ends of the row. Stefan: "We are following a design system here." The rule now: open the component's rules in `framed.css` and its `source.html` before building; transcribe every property; keep the same display model; map every token to its Webflow variable (create a missing one in General with the design system's name, e.g. `Text/text-color-subtle` #939497, and report it); name the classes as `framed.css` names them; replace what Webflow cannot express (`mask`, keyframes) with the nearest native construct and list it as a known difference; diff the result against `framed.css` before publishing. A site class that merely looks similar is not a substitute. Elements moved out of an old component keep that component's spacing: the marquee's `logo-wrapper` carried `padding-top: 1rem` (room under the old text divider) and sat the logos 8px below the caption's centre line; reset such spacing on a combo (`logo-wrapper c-logo-wall`) and measure the centre lines (`getBoundingClientRect`) before calling it aligned. Storing the same rule on the site as a Webflow agent instruction (`rules/framed-components-from-the-design-system.md`) was blocked by the permission classifier on 4 Nov 2026; add it from the Designer or allow `data_agent_instructions_tool`.

### 87. A row of cells is never done until it has been seen at 390px (About investors, 4 Nov 2026)
The investors row (`about_investor-logos-wrapper`, seven flex cells with left borders) shipped to staging with no breakpoint rules, so phones got seven 55px cells with unreadable logos. Stefan: "This is unacceptable." The board had the answer all along (`--cells: 7; --cells-tablet: 4; --cells-mobile: 2`). Rule: every section that holds a row or grid of cells gets its medium/small/tiny columns from the board's `--cells-*` values before it is published, built as the framed grid (1px gaps over `Frame/Frame - Line`, cells on `Social+/Dark`), and the verification gate includes a 390px screenshot of every changed section, not only the 1440px one. "Responsive checked at medium/small/tiny" in the checklist is a measurement, not a box to tick.

### 88. A redesign restyles what the page already has before it builds anything (SDK pages, 5 Nov 2026)
/social/sdk, /chat/sdk and /video/sdk already had a split hero (`hero_product_parent` > `sdk_hero-left` + `sdk_hero-right` with the `bf-slider` before/after slider, two Image elements) and a Card / v1 grid with the same eight SDKs. The rebuild kept all of it: the slider's two images were replaced by 2x renders of the canvas board's post card and code panel (headless Chrome, 632x420 CSS px, `--force-device-scale-factor=2`; a `.dc.html` board's `{{prop}}` placeholders take the defaults from its `data-props`, and its blob images download with the Artifact tool `read` + the 32-hex asset id); `bf-slider` became 100% wide with `aspect-ratio: 3 / 2`, 1.75rem radius, a Border - Tile border and the Dark Gray Background; `sdk_hero-left/right` went 50/50 and the right column shows at `medium` (it was hidden). The platform grid is the approved framed grid (`site-conventions.md` rule 4) with static `card-v1 c-cell` cells because each cell holds two links; the tile holds the site's existing platform icon asset as an Image `icon-medium`; `text-link` + `button-text` + `Icon / Arrow` (internal) or `Icon / External link` (docs); links set with `set_settings` (`page` mode for internal pages, `url` + new tab + aria-label for docs) and `attributes: []` to drop whtml's raw href. The logo wall is the About recipe: unlink `Section / Trusted by top developers`, then the nested `Section / Client logo's`, move its `hidden` keyframes embed and `logo-wrapper` into the whtml shell's `logo-wall_marquee`, add `c-logo-wall`, remove the old section. Wrap hero, logo wall and grid in a `main` (`BY_CUSTOM_TAG`) before publishing. What did not change: the hero still stacks visual-first on phones (`hero_product_parent` `wrap-reverse` at `small`, a site convention), and the hero code image carries the old rough snippets until the canvas thread about real code is settled.

### 89. A section with a CMS list becomes a component by duplicating one that already has the list (logo wall, 5 Nov 2026)
`transform_element_to_component` refuses any element holding a Collection List ("Components can't hold a live CMS binding"), and unbinding first leaves a component whose list can never be re-bound. The Designer can create such a component, and components built there (`Section / Client logo's`) already hold the list. So: `duplicate_component` the existing component that carries the list, then rebuild its inside with the element tools under `scope_component_id` (set_style on the root, whtml shell, move the DynamoWrapper's parent into the shell, remove the rest). The binding survives. Then `data_component_builder insert_in_element` with `after` on each page's old section and `remove_element` the old one. The logo wall this way: `Section / Logo Wall` (d34b692d) on /about, /social/sdk, /chat/sdk, /video/sdk.

### 90. Never experiment on a component definition or a Collection List; an Empty State's removal deletes the whole list (logo wall, 5 Nov 2026)
Trying to explain a Designer-only height, I removed the two `DynamoEmpty` ("empty-state") blocks inside the logo wall component's Collection Lists. Webflow removed the lists with them: the logos vanished on four pages at once (the component was shared) and the height did not change, so the hypothesis was wrong as well. Stefan: "I want you to take a good lesson from this... I don't want this happened again." The rules now: (1) a `DynamoWrapper`, `DynamoList`, `DynamoItem` or `DynamoEmpty` is never removed through the API; the Empty State is part of the list, and a list is only rebuilt by duplicating a component that holds one (Pitfall 89). (2) A hypothesis about rendering is tested on a copy (a duplicated component or a draft page), never on the definition every page uses; one change, then a snapshot, then revert if it did not explain the symptom. (3) A Designer-only difference (the published page measures right) is diagnosed with `element_snapshot_tool` while the Designer tab is in front, not by guessing; if the Designer cannot be reached, say so and stop, the published measurement is the truth for the build. (4) `data_component_builder` cannot anchor on a component instance (`before`/`after` an instance is refused); anchor on the sibling before it or append to the parent. (5) Before saying a framed section is done, measure on staging that its bottom rule exists (`getComputedStyle(section).borderBottom`), on the last section before the footer especially, since there is no next section's `border-top` to hide the gap.

### 91. A grid created through the API needs explicit `grid-template-rows`, or the Designer draws a 75px phantom row (logo wall, 5 Nov 2026)
`logo-wall_inline` was created with `display: grid` and `grid-template-columns` only. Published, the grid is one 112px row. In the Designer canvas the computed rows were `87px 75px`: with no explicit row tracks the canvas adds an empty implicit track and draws it 75px tall (its empty-grid placeholder size), so the framed wall showed ~70px of empty frame under the logos on every page, and only in the Designer. Stefan saw it there first. Fix: `grid-template-rows: auto` (plus `grid-auto-rows: auto`) on the class; the canvas then measures 112px like the published page. Rule: every grid class made with `create_style` sets `grid-template-rows` explicitly. Diagnosis path when the Designer bridge app is not running: open the Designer in Claude in Chrome (the user's signed-in Chrome), and read the canvas iframe's DOM with `javascript_tool` (`iframe.contentDocument`, same origin): `getBoundingClientRect` and `getComputedStyle(...).gridTemplateRows` on the element give the Designer's own numbers, which the published page cannot.

### 92. Inside a framed container, top spacing is padding, never margin (SDK platform grid, 5 Nov 2026)
The section header inside the framed container carried `margin-top_M`. `page-padding` and `container-large c-framed` have no padding or border on top, so the heading's margin collapsed through both and pushed the container, with its side lines and corner markers, 24px below the section's top rule: the logo wall's frame and the grid's frame no longer met. Stefan: "It is not adding up finishing together. There's a gap." Published pages showed it the same way, so the earlier staging check (section heights only) missed it. Rule: a first child inside `container-large c-framed` gets `padding-top_*`, never `margin-top_*`; a last child the same with bottom padding. Check: the framed container's `getBoundingClientRect().top` equals the section's top plus 1px, and its bottom equals the section's bottom minus 1px, on every framed section. Applying a utility chain through `set_style` needs the combo chain to exist (`container-heading.margin-bottom_m.padding-top_m` had to be registered with `create_style` and empty properties first; the global utility rule still applies).

### 93. The framed grid combos carry their own top rule, as `frame_cells` does (SDK platform grid, 5 Nov 2026)
`framed.css` gives every cell grid a top line: `.frame_cells { border-top: 1px solid var(--color-frame) }`. The Webflow combos `grid-4.c-framed` and `grid-3.c-framed` had only the 1px gaps and the line-coloured background, so a grid looked right only when it sat directly under the section's own rule (Developer Portal). Put a heading above it, as the SDK pages do, and the grid had no top line. Stefan: "There is no line on top of this grid. Fix the root cause how it will never happen again." Fixed on the combos themselves: `border-top: 1px solid Frame - Line` and `margin-top: -1px`, so a grid that is the first thing under the section rule overlaps that rule (one line, Developer Portal, About, Trust, Careers, Partner Program, Press verified) and a grid under a heading draws its own. Rule: when a design-system component is transcribed into a Webflow combo (Pitfall 86), every border in `framed.css` is transcribed too, not only the ones the first page happened to need; a combo that depends on its neighbour to look right is wrong.

### 94. A frame's "+" sits on the line only if nothing moves the container, and two framed sections share one line (/vs/, Developer Portal, Contact sales, 9 Nov 2026)
Amadeus (CMO) saw "+" markers off the line crossing on /developer-portal and /contact/contact-sales, and Stefan saw a 2px line on /vs/circle. There were three causes, all in shared classes:
1. The `margin-top: -1px` from Pitfall 93 on `grid-3.c-framed` / `grid-4.c-framed` collapsed through `page-padding` and `container-large c-framed` (the Pitfall 92 mechanism). The whole container moved 1px up with it, so every top "+" sat 1px above its line. Fix: `container-large.c-framed { display: flow-root }`. The grid still overlaps the section rule, but the container stays put.
2. `.frame-marker.is-bottom` (and `.is-right.is-bottom`) used `bottom: -0.34rem` against `top: -0.28rem`, so every bottom "+" sat about 1px low. Both are now `-0.28rem`: an 8px marker centred on a 1px line.
3. Two framed sections stacked directly (the /vs/ intro, then `Section / Logo Wall`) drew the first section's `border-bottom` plus the second section's `border-top`. Fix: the framed section combo has `margin-bottom: -1px` and a z-index of 992, so the next section's top rule lies on the bottom rule as one line. In the canvas the same rule is `.is-ruled-bottom + .is-ruled { margin-top: -1px }` in `framed.css`.

Rule: measure, never eyeball. For each `.frame-marker`, take the marker centre minus the line centre from `getBoundingClientRect`. For y, use the section's border: top + 0.5 for a top marker, bottom − 0.5 for a bottom one. For x, use the container's border. The result must be under 0.6px on every framed page at 1440 and 390. For every pair of adjacent sections, a `border-bottom` followed by a `border-top` with no gap is a double line. Don't measure inside a scaled viewport: the browser pane's device emulation snaps borders to device pixels and fakes 1px offsets. Use same-origin iframes at real widths.

### 95. A framed section right under the nav or a sub-nav needs the `margin-top_L` spacer (/community-resources, 11 Nov 2026)
Removing the /community-resources hero left the first framed section's top rule and "+" markers pressed against the sub-nav's bottom edge, with no air between them. Stefan flagged it as a known rule. The site pattern is on Talk to Sales (`/contact/contact-sales`): an empty Div with the existing `margin-top_L` class (50px) sits directly before the first `section ... border-top c-framed`. The framed section itself keeps zero top padding and margin (Pitfalls 92 and 94), so the spacer is a separate element.

Rule: whenever a framed section is the first section after `Nav / Main` or a `sub-navbar` (no hero above it, or a hero you just removed), insert `<div class="margin-top_L" aria-hidden="true">` before it. In the canvas use the same 50px as `<div aria-hidden="true" style="height: 50px;"></div>`. After deleting a hero, always check what the next section now touches.


### 96. Reorder a split hero on phones with `display: contents`, not a duplicate (Community Framework, 11 Nov 2026)
The stage heroes had to stack as breadcrumbs, image, title, lead on phones, but the breadcrumbs and title sit in the left column and the image in the right one. On the small breakpoint, set the left column's combo (`sdk_hero-left.cc-fw-hero-left`) to `display: contents`, make the hero a column with a 1.5rem gap, and give the title and lead `order: 1` and `order: 2`. The image column keeps `order: 0`, so it lands right after the breadcrumbs. `sdk_hero-right` is shared and carries 2rem top padding on small, so neutralise it with a page-family combo (`cc-fw-hero-right`), never by editing the shared class.

### 97. A grid variant is a new combo on the full chain, not an edit to the shared combo (ROI grid, 11 Nov 2026)
Changing `grid-4.c-framed.cc-fw-cells` to 3 columns would have changed both grids on Launch & adoption too. Instead, add a fourth combo, `cc-fw-cells-3` (3/2/1 columns), to the one element. When N items do not fill the last row, add a plain filler cell (`cc-fw-fill`, background bound to the cell colour, `display: none` from medium down) so the frame's line colour does not show as a grey hole.

### 98. `data_element_builder` can drop `set_link` and unknown-case class names silently (library breadcrumb, 11 Nov 2026)
A TextLink built with `set_link` (page) came out as `href="#"`. Re-set it with `data_element_settings_tool set_settings` (key `link`, `static_link` mode `page`) and check the published href. Class names are matched case-sensitively: `margin-top_l` returned "style not found" while the class is `margin-top_L`, so query the exact name first (the Class existence gate).

### 99. A whtml `<span>` can't take a CMS text binding; use a TextBlock (blog breadcrumbs, 12 Nov 2026)
`set_settings` key `text` with a CMS binding on a whtml-built Span fails with "Setting text is not applicable". Build the bound crumb with `data_element_builder` type `TextBlock` (same class, `aria-current="page"`), bind it, then remove the span. Headings, Blocks and TextBlocks bind fine.

### 100. `id` is a reserved attribute; set it as `domId` (post template main, 12 Nov 2026)
`set_attributes` / `element_schema.set_attributes` with `name: "id"` errors with '"id" is a reserved attribute name', but the failed call can still leave an empty element behind (an empty second `<main>` shipped to staging). Use `settings: [{key: "domId", static_text: {value: "main-content"}}]`, and after any failed create, query for strays (`element_filter.tag`) before publishing.

### 101. whtml drops `focusable` on inline SVG and writes a duplicate raw `class` attribute (blog meta icons, 12 Nov 2026)
The published SVG came out as `class="blog-meta_icon blog-meta_icon"` without `focusable="false"`. After the build, query the SVGs by class and run `set_attributes` (`focusable: false`) + `remove_attribute` (`class`) on each. Gate on the published HTML, not on the whtml input.

### 102. Reference-item links, collection-list "equals current item" filters and input placeholders are Designer-only (blog post template, 12 Nov 2026)
`get_bindable_sources` for a link offers only URL fields, so a breadcrumb can't link to the post's referenced category page; collection-list `filters` take static values only; form placeholders aren't settable. Ship the bound text unlinked and list these as one-minute Designer steps in the report.

### 103. Staging verification tooling on macOS (12 Nov 2026)
macOS has no `timeout` command (`timeout 60 chrome …` fails instantly and silently with `2>/dev/null`), and headless Chrome `--screenshot` can hang on the live staging pages. Verify staging in the Chrome extension; for 390 px checks when the window won't resize, load the page into a same-origin 390 px iframe and measure `scrollWidth` and grid columns there.

### 104. The Style API can't set the "Current" state; keep `w--current` in a tiny hidden embed (blog category tabs, 12 Nov 2026)
`create_style` with `parent_style_names: ["blog-tab"]` and name `w--current` makes a class literally named `_w--current` (`.blog-tab._w--current`), which never matches. Delete it. Put the one rule (`.blog-tab.w--current{…}` bound to `var(--…)` variables) in an HtmlEmbed inside the component, and give the embed the `hide` class so it doesn't take a flex or grid slot. Everything else on the tab stays native.

### 105. An HtmlEmbed's clearfix `::before`/`::after` become grid items (AI summary tiles, 12 Nov 2026)
`.w-embed` ships the same clearfix as `.w-container` (Pitfall 35). When the embed itself is the grid (e.g. `display:grid` on the embed's class), the two pseudos take the first and last cells and shift every tile. Fix natively: on the embed's class, set `::before` and `::after` to `display: none` via `update_style` pseudo. No extra CSS needed.

### 106. Put a frame or border on a bound Image, not its wrapper, so an empty image leaves nothing behind (blog heroes, 12 Nov 2026)
A CMS-bound Image with no value gets `w-dyn-bind-empty` (`display:none`), but its wrapper stays, so a border, radius or background on the wrapper shows as an empty box. Move the frame class onto the Image and clear the wrapper's classes. Conditional visibility binds only to boolean fields, so this is the headless way to "show nothing when there's no image". For listing thumbnails, set a placeholder (e.g. `blog-thumb-placeholder-v1.svg`, `background-size: cover`) as the thumb wrapper's background instead, so empty cards still look designed.

### 107. The global `li` style carries a bullet background; any nav list needs its own `_item` class (blog categories, 12 Nov 2026)
The site's `li` tag style draws a bullet image. A `ul` of tabs or chips built with whtml inherits it. Give each `li` a dedicated class (`blog-cats_item`: no background, no padding) instead of editing the global `li`.

### 108. Icon-only share and social links need an `aria-label` (blog post template, 12 Nov 2026)
Share links (`data-share-*`) and "Follow us" icons on the post template had no accessible name. Set `aria-label` with `set_attributes`: "Share on LinkedIn/Facebook/X/WhatsApp", "Share by email", and "social.plus on LinkedIn (opens in a new tab)" for external profiles. Check both share bars (top and bottom) and grep the published HTML for the labels.

### 109. A horizontally scrolling row needs `min-width: 0` on every flex ancestor, including unclassed wrappers (blog category tabs, 12 Nov 2026)
`blog-cats_list` had `overflow-x: auto` and `min-width: 0`, yet /blog was 800px wide on phones: its unclassed `<nav>` wrapper was a flex item with the default `min-width: auto`, so it grew to the full tab width and pushed the page sideways. Give the wrapper a class (`blog-cats_nav`: `min-width: 0`, `flex-shrink: 1`). Check at 390px by comparing `scrollWidth` to `clientWidth` on every page that uses the component.

### 110. Mobile breadcrumb spacing is one rule on the base class; a hero that spaces with `gap` opts out with a combo (blog heroes, 12 Nov 2026)
Setting `padding-bottom: 0` on `cc-res-crumbs-flush` for the blog hero glued the H1 to the breadcrumbs on /news, which shares that combo. The rule: `cc-res-crumbs` small `padding-bottom: 1.5rem` everywhere; a split hero that stacks with a 1.5rem flex gap adds `cc-res-crumbs-hero` (padding 0, order -2) and gives the image wrapper `cc-res-hero-media` (order -1) with the copy column on `display: contents`. Before you publish, measure the gap below the crumbs at 390px on every template that uses the class (blog, category, news, library, glossary, answers, Community Corner). Crumbs never wrap: the current crumb keeps `white-space: nowrap` with an ellipsis. Its full-text min-content still widens any ancestor that is a flex item with `min-width: auto` (/answers went 501px wide on phones), so the hero columns get `grid-2_col` (`min-width: 0`).

### 111. A reference field's page can't be bound to a link, but a URL field on the referenced item can (blog category crumb, 12 Nov 2026)
`get_bindable_sources` for a link offers only URL-type fields, including those on referenced items (`<refFieldId>:::<fieldId>`). To link a post's breadcrumb to its category page headlessly, add a Link field ("Category page URL", `/blog-category/<slug>`) to the referenced collection, fill it for every item, and bind the TextLink's `link` to `Main Category Tag > Category page URL`. New categories need that field filled.

### 112. Native background images are `@img_<assetId>`; swap them by uploading a new asset (circled checkmark, 12 Nov 2026)
`query_styles` with `properties: [{name: "background-image", value: "<part of the asset id>"}]` finds every style that uses an asset; the stored value is `@img_<assetId>`. To replace an icon site-wide: `create_asset` (MD5 hash), POST the bytes to the returned S3 form, then `update_style` the background to `@img_<newId>` and `set_image_asset` on Image elements. Embeds keep raw CDN URLs, so grep the published HTML of every static page and one page per CMS template too. `set_image_asset` hits 429 quickly on many pages; wait about 45s and retry.

### 113. A class-less flex column with `align-items: start` lets children grow to their content width (answers hero, 12 Nov 2026)
`grid-2` turns into a flex column on phones with `align-items: start`, so each column shrink-wraps its widest content and a one-line breadcrumb made /answers 501px wide even with `min-width: 0`. Give such columns `max-width: 100%` (`grid-2_col`). Measure `scrollWidth` against `clientWidth` at 390px on every template after any change to a shared hero class.

### 114. `id` set as a raw attribute is not `domId`; clear the right one (post article section, 12 Nov 2026)
The section duplicating `<main id="main-content">` carried `id` in its settings `domId`, so `remove_attribute ["id"]` reported success and changed nothing. Use `set_settings` key `domId` with `clear: true`, then confirm the published HTML has exactly one `id="main-content"`.

### 115. Embedded icon SVGs with `<title id>` repeat their ids on every copy (share icons, 12 Nov 2026)
Icon embeds written as `role="img" aria-labelledby="linkedin-title"` with `<title id="linkedin-title">` produce duplicate ids as soon as an icon appears twice (top and bottom share bars, Follow us). When the link has an `aria-label`, make the SVG decorative: `aria-hidden="true" focusable="false"`, no title or desc. Tracking ids are different: GTM triggers here match `gtm.elementId` exactly (`talk_to_sales_button_click`, `cta_footer_button_click`, `mobile-sticky-cta`, `announcement-bar_content`), so never rename or dedupe a tracking id without Stefan's decision (he kept the shared Talk to Sales id on 12 Nov 2026).

### 116. Webflow hides empty bound rich text with `!important`; design the grid around it (customer story metrics, 18 Nov 2026)
`.w-dyn-bind-empty{display:none!important}` removes an empty CMS rich text cell and cannot be overridden by a native style, so a framed grid with 1px gaps over the line colour shows a grey block where the cells were. Give the grid the dark background (combo, e.g. `cs-metrics`) and let each cell draw its own divider (`border-left`, `:first-child` none; `border-top` on phones). Hide a whole section with no content through a `:has()` rule in an existing style embed; conditional visibility via the API only binds booleans.

### 117. Section padding and a pulled-up breadcrumb combo move together (customer story hero, 18 Nov 2026)
`cc-fw-crumbs` / `cc-res-crumbs-flush` pull the breadcrumb up with a negative margin-top (-3rem, tiny -1.5rem) to cancel the section's top padding. Shrinking the container padding (5rem → 2rem) put the breadcrumb on top of the frame line. Measure frame line → breadcrumb text after any padding change on a template whose breadcrumb uses those combos.

### 118. Attribute-driven sizing: name the attribute after the class and bind it to the CMS field (customer logos, 18 Nov 2026)
Logo heights come from the CMS Number field via a custom attribute that a small script reads. A rebuild renamed the class (`cs-thumbnail_logo` → `cs-story-logo`) and added `cs-tile_logo` without the attribute, so the script silently did nothing. Bind it with `set_settings` key `attributes` and `value_binding {source_type:'cms', field_id}` (this replaces the whole attribute list: re-add `loading` and others), name the attribute after the class, and have one script loop over the class names.

### 119. Layout rules that depend on content belong in CSS `:has()`, not a script (customer story sidebar, 18 Nov 2026)
Hiding empty sidebar rows and stacking 3+ tags with JavaScript runs after paint and jumps the layout. `.row:has(.tags):not(:has(.tag:not(.w-condition-invisible)))` and `.row:has(.w-dyn-item:nth-child(3))` do it before paint. Only `<style>` may be written to an embed through the API (scripts 406, Pitfall 49).

### 120. CMS rich text pasted from docs carries `<code>` wrappers and literal tags (CareVet, Sisal, Performance Golf, 18 Nov 2026)
Pasted paragraphs arrived wrapped in `<code>` (monospace on the page), with literal `&lt;strong&gt;` / `&lt;/p&gt;` text and `&#8205;` zero-width joiners before headings. Audit `section-2-text` and metric fields for `<code>`, literal tags, empty `<p>` and h3-under-h1 before publishing a story; fix tags only, never wording, and compare the tag-stripped text before and after.

### 121. A card list bound to an optional CMS field shows empty cards (More customer stories, 18 Nov 2026)
The template's related-story cards bound their title to "Section | Text", which newer stories never filled, so their cards had only an image. Before binding a card title, check the field is filled on every live item (`list_collection_items`), or bind the required title field.

### 122. `create_style` rejects `-webkit-box-orient`; reuse the site's clamp class instead (card titles, 18 Nov 2026)
A native two-line clamp can't be built with the API. The site has a global `text-style-2lines` rule; create an empty combo on the target chain (e.g. `h5-font-size.cc-res-title.text-style-2lines`, `overflow: hidden`) so the class chain applies, then verify the ellipsis on the published page.

### 123. Inputs are one component: never add a radius combo to an input class (customer stories filter bar, 18 Nov 2026)
A build added `c-rounded` combos (20rem radius) to `search-dropdown_toggle` and `input-field_select`, and the canvas board invented its own pill fields (`lp_select`, `sx-search`, `sx-reset`). Stefan: "we use the same input fields everywhere". Before styling any input, select, search or filter control, reuse the existing field classes unchanged (`input-field`, `input-field_select`, live form look) and take canvas fields from `forms.css`. Design-system feedback 49.

### 124. Re-read the board right before building, and build what it shows, not a nearby site section (pricing, 19 Nov 2026)
The first pricing build reused the Talk to Sales framed hero, a 3×3 logo grid, a centred header and the Footer CTA band, from a board read hours earlier. Meanwhile the board had changed (unframed hero, single-row logo marquee, split header inside the frame, add-ons strip, no footer CTA). Stefan: "this is not the same as in Claude Design". Rule: fetch the board with `Artifact read` immediately before building and again before reporting; reuse site classes for **styling**, never swap in a different **layout** because a similar section exists.

### 125. Prove parity with numbers: render the board locally and diff it against staging (pricing, 19 Nov 2026)
A `*.dc.html` board renders in Playwright straight from `file://` (static HTML, sc-if blocks just show placeholders). `scripts/check-board.mjs` (since 19 Nov 2026; it replaced `design-system/capture/compare-board-pricing.js`) maps each board element to its Webflow counterpart and prints position, size and type differences at 1440/800/390, plus full-page screenshots for a side-by-side. Iterate until only the known site-wide differences remain (site gutter 40px vs board 28px at tablet; global footer).

### 126. `ch` is not portable between the board and Webflow; convert to `em` (pricing headings, 19 Nov 2026)
> **Correction (19 Nov 2026, Pitfall 135):** the 0.56em reading came from a board rendered locally with an Arial fallback, not Figtree. With Figtree the board's `14ch` title is 544px (about 9.07em at 60px), not 467px. Convert `ch` from a render that has the real fonts.
The board's `max-width: 14ch` / `22ch` / `52ch` resolved 15% wider on staging (the zero glyph differs), so headings broke on different words. Measure the board's computed max-width and divide by its font size: hero title 7.8em, section title 12.25em, lead about 29-30em. `text-wrap: balance` / `pretty` are accepted natively by `update_style`.

### 127. whtml quirks on forms: empty `for=""`, nested labels, buttons become links, `focusable` dropped (pricing chat form, 19 Nov 2026)
`<label><input type=radio>` becomes a FormBlockLabel with `for=""`, which detaches the label: clicking the chip does nothing. `<label><input type=checkbox>` nests a FormCheckboxWrapper (its own label) inside the label; restructure to the wrapper alone. `<button type=button>` becomes a Link without href; create a DOM `button` instead. Inline SVGs lose `focusable="false"`; re-add with `set_attributes` and check with a query.

### 128. An explicit `grid-template-rows` on a shared grid disables `grid-auto-rows` (pricing cells, 19 Nov 2026)
`grid-4` sets `grid-template-rows: auto`, so a `grid-auto-rows: minmax(13.5rem, auto)` combo never applied to the first row. Put a min-height on the cells instead (in a small embed next to that section, rule 7 (updated 19 Nov 2026)) and verify the computed height.

### 129. Script-driven component sizes need `!important` overrides, scoped to the page (customer stories tiles, 19 Nov 2026)
The Customer Stories tiles get inline `flex: 2.67 1 0%` from the site script. To match the board's 4:1 split on one page, unlink the instance, give its list a page combo, and override with `#section-cs-stories .cs-cta_link-block-wrapper.active{flex-grow:4!important}` in a small embed placed in that section (rule 7 (updated 19 Nov 2026)); hover still moves the active tile.

### 130. Global type styles leak into new classes (pricing cells, 19 Nov 2026)
Headings inherited the site h3 letter-spacing (-0.45px) and body colour. Superseded by Pitfall 136 (19 Nov 2026): headings get no class; where a parent layout class leaks type, fix it on that class. Diff computed styles rather than eyeballing.

### 131. Search the component library before building any section; `query_styles` finding a class is not enough (pricing logo wall, 19 Nov 2026)
I saw `logo-wall_inline` classes in Webflow, found no page using them, and hand-built a logo row. `Section / Logo Wall` (framed inline caption + CMS marquee, 9 instances) already existed. Before building a section, run `query_components` with its keywords (logo, section, card, stories, cta…) and insert the instance.

### 132. Framed combos only apply on the full class chain (pricing, 19 Nov 2026)
`section background-color_dark border-top c-framed` rendered with no top or bottom border; the site defines the combo on `section padding_Y background-color_dark border-top c-framed`. Copy class chains exactly from an existing section (query it with `children_depth`), never type them from memory.

### 133. A numeric diff of positions and sizes misses 1px lines and + markers (pricing, 19 Nov 2026)
Two missing frame lines passed the size comparison and a scaled-down side-by-side. `scripts/check-board.mjs` now checks every section's top and bottom line and its vertical lines (it replaced `design-system/capture/compare-board-lines.py`, which scanned full-resolution screenshots for full-width frame lines and frame lines down the page); compare the lists (offset by the nav height), then view 1:1 crops of every section seam.

### 134. Webflow is king: reverse-engineer the board to Webflow, never change Webflow to match a board (Stefan, 19 Nov 2026)
Site variables, type scale, page gutters, class chains and components are the system of record. Differences that come from them (gutter 40px vs the board's 28px, global footer) are expected and stay. Only page-level layout is matched to the board.

### 135. A board rendered locally falls back to Arial unless its fonts are loaded (pricing check, 19 Nov 2026)
**Symptom:** the board-vs-staging diff passes, but on the real board (in Claude Design) headings wrap one line fewer than on staging. On the pricing page the h1 was tuned to 7.8em (467px) and wrapped to three lines; the board shows two (544px).
**Cause:** a `.dc.html` opened from a file loads its fonts from `/_blob/...` or `ds/socialplus/fonts/`, which don't exist locally, so the browser uses the Arial fallback; `ch` units and every text wrap then measure Arial, and the build gets tuned to the wrong widths.
**Fix:** `scripts/check-board.mjs` loads Figtree and Geist Mono from Google Fonts for the board and warns when that fails. When measuring by hand, check `document.fonts` (status `loaded` for Figtree) before taking any number from a local board.

### 136. Text elements get no class: the site's global h1-h6 and p styles are the type system (pricing hero, 19 Nov 2026)
**Symptom:** the pricing hero shipped `pricing-contact_title` on its h1 and `pricing-contact_lead` on its lead, each re-declaring size, weight, line height, colour and tracking from the board. Stefan: "pricing-contact_title should be just a normal H1 without an applied class; same for pricing-contact_lead."
**Cause:** board values transcribed onto new classes instead of letting the site's tag styles (the `h1` tag style: size variable, weight 600, gradient text) render the text. It forks the type scale page by page, which is the opposite of "Webflow is king" (134).
**Fix:** headings and paragraphs carry no class (`set_style` with `[]`); width comes from the site's `max-CH-<n>` utility (pick n from the measured ch of the global tag style, e.g. H2 at 52px is about 0.63em per ch) and spacing from the parent layout. Where the board's type differs from the tag style, the tag style wins and the difference goes on the "Webflow won" list (principle 6). Delete the classes afterwards if nothing else uses them. Also: an unframed hero's content sits on the container edges, not inset by the frame's column inset (`pricing-contact` paddings removed, same day). Reference pattern: the /customer-stories hero (`header.section` > `page-padding` > `container-large` > `cs-hero_wrapper` > `cs-hero_left` > a plain `h1`), flush with the container at 1440, 800 and 390.

### 137. `insert_component_instance` refuses an instance as its anchor; insert first, remove second (pricing stories, 19 Nov 2026)
**Symptom:** replacing one component instance with another, the insert "after" the old instance failed, the remove of the old one in the same batch succeeded, and the publish that followed put staging online without the section for a few minutes.
**Cause:** the Designer rejects inserts positioned relative to a component instance; the batch kept going after the failed step.
**Fix:** insert with the parent (`main`, the section's container) as anchor (`append`/`prepend`), check the result, and only then remove the old instance in a separate call. A component whose sections carry headings: plain `h2` plus the site's `max-CH-<n>` width utility, never a page text class (Pitfall 136).

### 138. A checkbox look needs no embed: style the native custom checkbox, preload its checkmark (pricing to contact forms, 19 Nov 2026)
**Symptom:** the pricing chat checkbox was styled with embed CSS on a plain checkbox, while every other form used Webflow's custom checkbox (`c-checkbox-icon`) whose green checked state showed its checkmark late.
**Cause:** Webflow's default checked state loads its checkmark image from Webflow's CDN the first time a box is ticked; the API has no access to the Checked state, which made custom code look necessary.
**Fix:** style `c-checkbox-icon` natively (size, border, radius, variables) and set the checkmark asset as its background image at `background-size: 0` in the unchecked state, so it downloads with the page. Stefan sets the Checked state in the Designer (Main Blue, `background-size: 0.75rem`): one short Designer step instead of an embed. Done 19 Nov 2026: in the Checked state, colour and border bind to Main Blue; opening the background image layer creates a new state layer with Webflow's placeholder `background-image.svg`, so pick `checkbox-check-white.svg` again, set size 0.75rem, position centre, no-repeat. Typing in the Assets search field can drop keys, so pick the asset from the grid instead.

### 139. Never pick the build target yourself: ask whether to build on the original page or a copy (consulting and contact pages, 19 Nov 2026)
**Symptom:** asked to "build this in Webflow", I built four redesigns on new `-v2` copy pages and only mentioned it in a comment reply. Stefan opened the original pages in the Designer, found them unchanged, and had to ask why.
**Cause:** the old gate said "a copy page stays a copy", which I read as permission to choose a copy myself. Original-or-copy is Stefan's decision, and it decides what he sees and what he has to publish.
**Fix:** before the first build call, ask in one line: "Build on the original page or on a copy? I recommend …". Do the same for every other choice with more than one reasonable answer (which pages, new class or component, replace or keep a section). Deciding alone and reporting it afterwards is a no-go (Stefan: "that you have decided this by yourself is an absolutely no-go"). SKILL.md Principle 7 and gate 1.

### 140. "The same section, but left-aligned" means a copy of the existing component with one change, nothing added (pricing stories, 19 Nov 2026)
**Symptom:** the pricing page needed the site's customer stories section with the heading left-aligned. I built "Section / Customer Stories Framed": a duplicate restyled to a board (frame lines, a 4:1 active tile) plus a "Read the story" line nobody asked for. Stefan: "use the exact same section of this that is inside the other component so that the only difference here is that it is left along", and "I'm getting extremely tired about babysitting you."
**Cause:** treating the board as permission to redesign an existing section, and adding elements on my own initiative.
**Fix:** duplicate the source component (`duplicate_component`), change only the stated difference (here one combo, `container-heading c-larger margin-bottom_M c-left`: left text, flex-start, no auto left margin), swap the instance (insert first, remove second, Pitfall 137). Then prove it: diff the published section HTML against the source page's and report it. Here the diff was exactly one class. Anything beyond the stated difference (new links, text, frame lines, layout) is a choice: ask first (Principle 7).

### 141. Reuse what sibling pages already fixed: no legacy styling survives a redesign (consulting page, 19 Nov 2026)
**Symptom:** after the /community-consulting build Stefan found, himself: a blue ring around the testimonial avatars, a black Betano logo on a black card, white "How it works" pills with green icons and low-contrast grey text. "Didn't we upgrade this when we were creating our blog and webinar pages? ... use design systems."
**Cause:** I restyled the sections the board showed and left every other element on its old classes, without checking how the newer pages (blog, webinars, customer stories) already solved the same element.
**Fix:** before calling a page done, list every visual element in it (avatar, customer logo, tag/pill, icon, small text) and match each to the newest page that has it. Current patterns: avatars no border, no shadow (`quote-headshot c-ds`); customer logos white on dark (`filter: brightness(0) invert(1)`); pills = tile background (`Border/Border - Tile`) with white text, no white pills; icons white, not the legacy green; small body text `Text Color - Grey Light`, not grey-4. Use the site's `Section / Logo Wall` component for a logo strip.

### 142. A pill that sits on a card's top edge must sit inside the card (consulting packages, 19 Nov 2026)
**Symptom:** the "Package 1" tag overlapped the card's top border (`consulting-tag is--top` with a negative margin). Stefan: "It looks like fucking shit."
**Fix:** match the board: the tag inside the card's padding (`margin-top 2rem; margin-left 2rem; margin-bottom -4rem` on the tag combo, card content `padding 5rem 2rem 2rem`), and check it at 390.

### 143. Swapping a section to the framed chain drops what the old classes did (consulting testimonials, 20 Nov 2026)
**Symptom:** after moving the testimonials section onto `section padding_Y background-color_dark border-top c-framed`, its slick slider widened the document (`scrollWidth` 2x the viewport).
**Cause:** the old chain had `overflow-hidden`; the framed chain does not, and `overflow: hidden` on the section would also clip the frame markers.
**Fix:** before a `set_style` that replaces a class list, write down what each removed class did and keep it. Here: a page combo `... c-framed c-ds` with `overflow-x: clip` on the section and `container-medium-large c-ds` (`max-width 100%`, `overflow-x: clip`) so the cards run to the frame lines like the board. Check `document.documentElement.scrollWidth === innerWidth` at 1440 and 390 after every structural change.

### 144. "Done" means check-board passed on every page in the set, not the page you were asked about (consulting + contact + packages, 20 Nov 2026)
**Symptom:** I reported the consulting build while its contact and packages pages were unframed, and the consulting page still had 48 FAILs. Stefan: "DO NOT BULLSHIT ME AGAIN."
**Fix:** a build covers the page and every page its CTAs open. Run `check-board.mjs` on each at 1440/800/390, read every FAIL, fix it or name it with its reason in the report, and look at full-page screenshots section by section yourself. Roles files select by id or structure (`#packages + section`, `section:has(.contact-sales_wrapper)`), never by classes the build changes; the first selector is the board's, the second staging's. Capture with `waitUntil: 'load'` plus a short wait: a `networkidle` capture can land on the publish CSS swap and show an unstyled page. Form pages copy the Talk to Sales skeleton exactly (`margin-top_L` spacer, framed section, `container-large c-framed` with 4 markers, `contact-sales-form / _aside / _main` + `c-framed`, `contact-sales_h1`, `enlarged-paragraph max-CH-46`).

### 145. Publishing and reporting without running gate 4 (why-social, 20 Nov 2026)
**Symptom:** I built /why-social, published to staging, glanced at one full-page screenshot per width and reported it done. Stefan found the industry cards 4-across on tablet (board: 2) and asked why it wasn't caught: "Clearly, you haven't used Playwright or Google Chrome to check your work."
**Cause:** gate 4 skipped: no roles file, no `check-board.mjs`, no section-by-section side-by-side. A full-page screenshot scaled down hides column counts and alignment. Webflow's `safe-publish` skill doesn't cover this either: it checks what changed and missing metadata, not layout.
**Fix:** after every build, before any "done": write the roles file, run `check-board.mjs` at 1440/800/390, and look at each section side by side with the board at each width (crop per section, never a scaled full page). Then publish and report. No exceptions under time pressure. The first full check of /why-social found 5 more issues (146-149 and the copy-block alignment).

### 146. Shared grids keep their own tablet and mobile column counts (why-social, 20 Nov 2026)
**Symptom:** board industries 4 / 2 / 2 and stats 4 / 2 / 2 columns; Webflow showed 4 at 800 (`grid-4` is 4/4/2/1, `grid-4 c-framed c-stats` is 4/4/2/2), and industries went 1-up at 390.
**Fix:** read the board's `--cells`, `--cells-tablet`, `--cells-mobile` for every grid and compare with the Webflow chain at medium, small and tiny. Where they differ, add a page combo (`c-ws-inds`, `c-ws-2up`) with `grid-template-columns` per breakpoint; never edit the shared grid. Check column count at 800 explicitly.

### 147. `card-v1` spreads its children (justify-content: space-between) (why-social, 20 Nov 2026)
**Symptom:** in a framed grid of image-plus-text cards, the dividers under the images sat at different heights when one card's text wrapped to more lines.
**Fix:** on a page combo of the card, `justify-content: flex-start`; give the text block `flex-grow: 1`. Measure the copy block's offset in every card at all three widths; they must be equal.

### 148. The global `li` style draws its own bullet (why-social, 20 Nov 2026)
**Symptom:** a custom row list (`ul.ws-rows > li.ws-row`) still showed round bullets with `list-style-type: none` on both.
**Cause:** the site's `li` tag style sets a bullet `background-image` and `padding-left: 1.5rem`.
**Fix:** on custom list rows set `background-image: none` and `padding-left: 0` as well as `list-style-type: none`.

### 149. Normal text uses text-size utilities, never a borrowed class (why-social, 20 Nov 2026)
**Symptom:** I used `ag-stat_label` (an AI-page stat label) for card and row text; Stefan replaced them with `text-size-small` / `text-size-tiny`.
**Fix:** body and supporting text: `text-size-small` by default, `text-size-tiny` or `text-size-large` where the board is smaller or larger. A component's own class only on that component.

### 150. A staging capture with no CSS right after publishing is CDN lag (why-social, 20 Nov 2026)
**Symptom:** a check run 30 seconds after publish showed the page unstyled (browser-default text, blue underlined links) at one width only.
**Fix:** treat it as lag, not a bug: wait until the fetched page contains the new class, then re-run that width before judging.

### 151. Exporting board visuals as images: load the board's blobs and fonts first (why-social, 20 Nov 2026)
**Symptom:** the local `file://` render of a board has no `/_blob/` images and no design-system fonts (mono labels fall back to Courier), so screenshots of cards and illustrations come out wrong.
**Fix:** list every 32-hex id in the board, download each with `Artifact read` (`path` = the id, one per call), symlink them as `_blob/<id>`, rewrite `/_blob/` to that folder in a copy of the board, and fetch `project/ds/socialplus/fonts/*.woff2`. Screenshot with `deviceScaleFactor: 2`, `omitBackground: true` for cards with rounded corners, then `cwebp`.

### 152. Text margins stack on top of gaps and padding (why-social, 20 Nov 2026)
**Symptom:** the hero, the trust rows, the industry cards and the stat cells all had visibly more space than the board (hero 40/40/52px instead of 28).
**Cause:** the board sets `margin: 0` on its text and spaces with `gap` or padding. The site's text classes carry their own bottom margins (`superscript` 12px, `h5-font-size` 12px, `text-size-small` and `-tiny` 16px, `enlarged-paragraph` 24px, `ag-stat_value` 16px), so building with the board's gap adds both.
**Fix:** for every flex/grid container with a gap, measure the real distance between siblings (`next.top - prev.bottom`) and match the board. For a text stack, remove the gap and let the site margins space it (Pitfall 156). Otherwise lower the container gap so gap + margin = board, or add a page combo on the text (`c-ws-tight`: `margin-bottom 0` / `0.25rem`) where the margin must go. Same for padded rows: padding + last child's margin.

### 153. An image with a baked-in page background breaks the card hover (why-social, 20 Nov 2026)
**Symptom:** the industry cards lighten on hover, but the phone images kept their #111 background, so the image area stayed a dark block inside a lighter card.
**Fix:** export card and illustration images with a transparent background: make every ancestor background transparent (`html`, `body`, the theme wrapper, section, grid, cell, the illustration box), keep only the intended effect (here the blue radial glow at the bottom), screenshot with `omitBackground: true`, check one pixel in a corner is `alpha 0`, then `cwebp -alpha_q 90`.

### 154. Every departure from the board is raised before building, never chosen silently (why-social, 20 Nov 2026)
**Symptom:** the board had "Explore moderation" as a text link; I built it as `Button / Tertiary` (a pill) without saying so. Stefan liked the pill, but: "next time it needs to be either raised or applied as per the Claude design."
**Fix:** map each board element to its component; where the closest component looks different, ask in one line before building (Principle 7), and when Stefan picks the Webflow version, update the board to match in the same turn.

### 155. Re-read every earlier comment on the board before building it (why-social, 20 Nov 2026)
**Symptom:** Stefan had asked earlier to remove the flywheel's orbit dot and glow; the board still had it, so the Webflow build copied it. "I told you to get rid of this dot and its glow."
**Fix:** before building a board, read all its comment threads (including resolved and not-sent-to-Claude ones) and check each request is applied on the board first. A request that is not on the board yet is applied there before the build starts.

### 156. A gap written as bare `row-gap` is invisible in the Designer and doubles the site's text margins (why-social and partner-program, 23 Nov 2026)
**Symptom:** the hero copy had visibly more space between eyebrow, heading, paragraph and buttons than the rest of the site (28/28/40px instead of 12/12/24px). Stefan looked for the cause in the Designer and couldn't find it: "a rookie mistake … native first."
**Cause:** the board's `gap: 28px` was copied 1:1 into Webflow through `data_style_tool` as `row-gap: 1rem` on `ws-hero_copy` (and `row-gap` on `ws-copy`, `ws-fw_panel`, `c-ws-stat`). Two errors at once: (1) the site's text classes already space a text stack with their bottom margins, so the gap stacked on top; (2) the Style panel writes gap as the pair `grid-column-gap` + `grid-row-gap`; a bare `row-gap` is accepted by the API and renders, but the Designer's Gap control doesn't show it, so the value is hidden from the person who edits the site. "Longhand only" in the CSS gate was read as allowing it.
**Fix:** write properties only in the Style panel's own names, copied from an existing site class (gap = `grid-column-gap` + `grid-row-gap`); text stacks get no gap at all; before publishing, `query_styles` every new or edited class and fail on bare `gap`/`row-gap`/`column-gap` or a gap on a text stack; report board-vs-staging sibling distances per container. Fixed on 23 Nov 2026: `ws-hero_copy` no gap, the other three converted to the pair.

### 157. A gradient border is a 1px gradient frame around a dark panel, never four border colours (product updates, 27 Nov 2026)
**Symptom:** the video spotlight's border was blue on top/left and grey on right/bottom; the corners showed hard seams. "Issue with border."
**Fix:** the board's `linear-gradient(135deg, …) border-box` border is built natively as two layers: the outer class gets `padding: 1px`, the radius and the gradient as `background-image` (hover: a flat link-blue gradient); the inner class gets the dark `background-color`, the glow, the content padding and a radius 1px smaller (plain rem, no `calc()`). Both classes existed (`product-update_video_pop-up` > `product-update-popup_link`), so no new class was needed.

### 158. A component restyle misses the template copies that are not instances (product updates, 27 Nov 2026)
**Symptom:** the new play icon showed on the overview but the Monthly update template still had the old PNG play button. "Still old webinar play video box."
**Cause:** the template carried its own unlinked copy of the `Product Update / Video` markup with the same classes, so class edits reached it but element edits (removing the image, adding the SVG) did not.
**Fix:** after an element change inside a component, grep every published page for the component's root class and check each hit is an instance; repeat the element change on each copy.

### 159. Breadcrumbs above a framed section use `cs-story_breadcrumbs`, no spacer (product updates, 27 Nov 2026)
**Symptom:** the breadcrumb sat in a `margin-top_L` spacer plus a `padding-top_m padding-bottom_m` wrapper with `cc-res-crumbs-flush`, which left the wrong gaps. "The spacing doesn't feel right, have you used the design system?"
**Fix:** design-system feedback 38 and 41: 32px from the nav (or sub-nav) bottom to the breadcrumb text and 32px from the text to the frame's top rule. The class that owns exactly that is `cs-story_breadcrumbs` (padding 2rem/2rem, small bottom 1.5rem, tiny top 1.5rem) in its own `page-padding` > `container-large` above the framed section. Measure nav→text and text→frame on staging (32/32).

### 160. Filter checkboxes come from the customer stories filter embed; never `accent-color` (product updates, 27 Nov 2026)
**Symptom:** release-notes checkboxes showed the browser's pale blue tick; a first fix with `accent-color: #3b41ec` gave a heavy ultramarine box. "Use the styling of the customer stories dropdown checkboxes. We need to be consistent."
**Fix:** design-system feedback 51: 16px box, 1px dark-grey border, 3px radius, link-blue fill with a dark tick when checked, rows with a hover. The rules are scoped to `.search-dropdown_navigation.c-cs-filter`; copy that block into a small style embed beside the filter's dropdown list on the new page (feedback 51 names the filter embed as the home of these rules). Check a ticked box in a screenshot.

### 161. A CMS-bound embed can't be edited by the API (product updates, 27 Nov 2026)
**Symptom:** `get_settings` on the release-note video embed returned `code: unsupported, reason: containsBindings`, so its inline `border-radius: 1rem` couldn't be changed.
**Fix:** leave the bound embed alone and add a small style embed right after it (`.releaase-note_video > div{border-radius:0 !important}`), or ask Stefan to edit the embed in the Designer.

### 162. `set_style` fails when the class pair has no combo record (product updates, 27 Nov 2026)
**Symptom:** `set_style ["h3-font-size","margin-bottom_none"]` returned "styles not found" although both classes exist.
**Cause:** the second class only exists as combos on other parents (`h2-font-size.margin-bottom_none` …), not on `h3-font-size`.
**Fix:** use a combination that already exists (query `name_path: [base, combo]`) or the base class alone; a new combo needs Stefan's OK.

### 163. Replacing the homepage: move the contents onto the existing Home page, never "Set as Home page" (homepage, 2 Dec 2026)
**Symptom:** I proposed making homepage-new the Home page in the Designer. Stefan: "Absolutely not. We must move the contents over, otherwise I have to reconnect all the things everywhere."
**Why:** the Home page's id, URL, page settings, SEO and everything linked to it stay put; only the body changes.
**Recipe (headless):** (1) back up the old page with `create_page duplicateOf` as a draft; (2) move every Collection List out of the new page's `main` (a component can't hold a CMS binding); (3) `transform_element_to_component` on `main`, `insert_component_instance` on the target page, `unlink_component_instance` there and on the source, `unregister_component`; (4) remove the target's old body parts so the body order matches the source; (5) rebuild each CMS list on the target by inserting and unlinking a component that already holds that list (for logos: `Logo Wall / Element`), moving its DynamoWrapper in place, restyling it, and setting `queryMode: curated` + `curatedItemIds` (no `limit` in curated mode); (6) put the moved list back on the source page. Verify on staging that the target matches the source section by section (heights, links, CMS items, interactions) before asking about production.

### 164. A duplicated page copies elements only: page code, SEO and Open Graph must be written back (homepage, 2 Dec 2026)
**Symptom:** the homepage backup had empty page custom code and no SEO/OG, and I had already cleared the code on Home. Stefan: "Clearly, there's no sanity check done."
**Fix:** after any page duplicate or move, read `get_page_freeform_code`, `get_page_metadata` and `query_pages_schema_markup` for every page involved and compare. Copy head and before-body code plus SEO title, description and OG image onto the backup with `set_page_freeform_code` and `update_page_settings`. Never clear code on the live page until the backup holds it. Also confirm the site-wide head (Organization schema, analytics) is untouched and still renders on the new page.

### 165. A backdrop-blur pill must not fade its opacity, nor sit in a parent that does (homepage, 2 Dec 2026)
**Symptom:** on hover, the logo showed sharp through the "Read customer story" pill and the blur appeared only at the end of the fade.
**Cause:** an element (or an ancestor) below `opacity: 1` loses `backdrop-filter` in Chrome until the fade ends; Safari draws the half-faded pill wrongly.
**Fix:** keep the pill and its wrapper at opacity 1. Hidden state: transparent fill, border and text colour, `backdrop-filter: none`, small translate. Hover: real fill/border/text and `backdrop-filter: blur(5px)` (blur not in the transition list, so it is on from the first frame). Verify with screenshots 60ms into the hover in Chromium and WebKit.

### 166. A sideways scroller on phones also scrolls vertically if its content is 1px taller: iPhone rubber-bands it (homepage, 2 Dec 2026)
**Symptom (iPhone only):** after a swipe on the Components tab row, an empty grey band appeared above the tabs and their labels were cut off at the bottom.
**Cause:** `overflow-x: auto` makes `overflow-y` auto too; the tabs were 69px in a 68px box, so iOS Safari treated the row as vertically scrollable and bounced it.
**Fix:** `overflow-y: hidden` and `overscroll-behavior-x: contain` on the scroller at the breakpoint where it scrolls. Reproduce with Playwright WebKit and `devices['iPhone 13']`; sweep the page for any element with `overflow-y` auto/scroll whose `scrollHeight > clientHeight` and `scrollWidth > clientWidth`.

### 167. Touch carousels: touch events for touch, pointer events for the mouse, never both (homepage, 2 Dec 2026)
**Symptom:** the hero carousel was not swipeable on phones (a static 3-phone layout below 992px overrode it); a first fix risked double steps because `pointerup` and `touchend` both fired.
**Fix:** handle drag with pointer events only when `pointerType === 'mouse'`, swipes with `touchstart`/`touchend` (passive, horizontal > vertical, > 40px), `touch-action: pan-y` on the stage, and size the carousel in % or `calc(100vw …)` so it scales with the screen. Test real touches with CDP `Input.dispatchTouchEvent` after dismissing the iubenda cookie banner (it sits over the bottom of the screen and swallows taps and focus in tests).

### 168. Webflow images default to `loading="lazy"`: set above-the-fold images to eager (homepage, 2 Dec 2026)
**Symptom:** the hero phone screens appeared late. **Fix:** `set_settings` key `loading` = `eager` on hero images (the setting is on every Image element).

### 169. Linking CMS cells to a referenced collection page through the API (homepage, 1 Dec 2026)
**Symptom:** a Link Block inside a Customer Logos item can't be bound to the referenced Customer Story page through `set_link`.
**Fix:** insert and unlink a component that already has the bound link (`Logo Wall / Element`), then `move_element` its link (bindings, CMS-bound `aria-label` and conditional visibility move with it) and its inverse-conditioned static image into the target item; restyle; remove the temporary block. If some logos still don't link, the CMS item's reference field is empty: fill it (`update_collection_items`, reference = item id), never invent pages. Cells without a story show the static image only, no hover, no link.

### 170. Swapping a button for the Text Link component (homepage, 2 Dec 2026)
Insert `Buttons / Text Link` into the button's parent Block (instances can't be anchors, Blocks can), set `Text` with type `string` and `Link` with `link_mode: collectionPage` + `link_to_page_slug` (or `page` + `link_to_page_id`), then remove the old `Button / Tertiary`. Check desktop and mobile copies of the same CTA (Industries had separate slide CTAs for phones) and mirror the look on the board (white 16px/500 label, small arrow, hover grey).

### 171. A forced line break in a heading (homepage, 2 Dec 2026)
`set_text` the first line, then `data_element_builder` append a DOM `br` and a DOM `span` with `set_text` for the second line; if the heading class has a `ch` max-width, add a combo with `max-width: none` so line two stays on one line.

### 172. Making an H1 bigger without adding a line (homepage, 2 Dec 2026)
Binary-search the largest font size that keeps the line count, per width (inject a style tag and measure `height / line-height` at 360-1920), then set per-breakpoint `clamp(min, Nvw, max)` a little below those limits. Phones are usually already at their limit; say so instead of forcing it.

### 173. Same width, size and letter-spacing can still wrap differently on the board and in Webflow (homepage, 2 Dec 2026)
The board and Webflow load different Figtree files, so a title can be 3 lines on the board and 2 on staging at identical metrics. Match what is matchable (Webflow's letter-spacing, the column width, the site's 14px `superscript` eyebrow, all on the board side because Webflow is king) and report the rest instead of hacking widths.

### 174. Mobile hero glow: a separate size, position and strength on phones (homepage, 2 Dec 2026)
A 1500px desktop glow is either huge or invisible on phones. On `small`/`tiny` give it its own width (about 30-34rem), a `top` that centres it on the phones (measure glow centre vs phone centre) and a stronger gradient so it reads behind the screens; check it in a 390px screenshot.

### 175. "Script fails to load" in a local test is often this Mac's DNS blocker (homepage, 2 Dec 2026)
`ERR_NAME_NOT_RESOLVED` for `analytics.ahrefs.com` and `www.clickcease.com` came from local DNS filtering. Before reporting a third-party failure, resolve the host through a public resolver (`dig +short @1.1.1.1 host`) and fetch it; Cloudflare challenge 401s in headless runs are bot checks, not site errors.

### 176. Publishing and rate limits (homepage, 2 Dec 2026)
One publish per site per minute and Data API 429s during bursts: make all edits, then publish once; on a 429 wait for `retryAfterSeconds`. A shell `sleep` is blocked here: poll staging with an `until curl … | grep -q <marker>; do sleep 5; done` loop for a string the change adds.

### 177. A board meant for Webflow is built from site classes, not a new class set (product pages V2, 2 Dec 2026)
The first product page boards used a new `pd-` class set for layout (grids, cards, rows). None of it exists in Webflow, so the build would have meant re-creating every layout class or translating each section by hand. Build board layout from the classes the site already has: `section_block` + `is-ruled`, `padding-global`, `container-l frame`, `frame_cells` / `frame_cell` with `--cells`, `frame_split`, `section-header is-split hx_head` + `hx_headside`, `eyebrow`, `icon-tile`, `button`, `button is-tertiary hm-tl`, `m1`, `hx_big`. Prefixed classes are fine only inside an illustration (it ships to Webflow as an image). Any new layout class needs a written reason in the report and Stefan's OK first.

### 178. Re-read canvas.json and every board you replace right before you publish (product pages V2, 2 Dec 2026)
A canvas save from the browser landed seconds before a publish built from an older `canvas.json`, and the publish overwrote it. The artifact tool cannot copy an older version of the same artifact back, so the change was lost. Read the newest `canvas.json` and each `.dc.html` you will replace immediately before the publish, merge onto that copy, and re-read whenever the read says a newer version exists or the viewer context shows `edits` went up or `dirty: true`.

### 179. Board copy goes through the compliance scripts before "done" (product pages V2, 2 Dec 2026)
Copy written for canvas boards was checked by hand only. Extract each board's visible text to a plain draft and run `scripts/product_claims.py <draft>`, then the brand-messaging compliance step (terminology, tone, no em dashes, claims from `product-capabilities.md` only). Fix every FAIL before reporting; list WARNs. Live-site copy is not proof: the live Monetization page claims tipping, ticketed streams and paid subscriptions, which `product-capabilities.md` puts outside scope.

### 180. The board check covers every section at 1440, 800 and 390, also for canvas-only boards (product pages V2, 2 Dec 2026)
Spot-checking heroes at desktop width let cropped illustration cards and a wrapping button through on 14 boards. Before calling a board done, view every section at 1440, 800 and 390 (focused view in the canvas, Chrome window resized), and look for clipped content, horizontal scroll, wraps and empty space. Measure the board height with a temporary `document.documentElement.scrollHeight` readout, set the board `h` from it, and split at 8000 (pitfall list, canvas 8000 cap).

### 181. Measure a board at 800 and 390 by narrowing the canvas iframe, and find sideways scroll with scrollWidth (product pages V2, 3 Dec 2026)
The desktop app window can't be resized, but the canvas's own `iframe[src*="frame.claudeusercontent"]` can: set its `width`/`max-width` to 815px or 405px (scrollbar included) from the claude.ai page, then open each board from the prototypes menu (the first board after a reload still loads at the old width, so open a throwaway board first). A temporary readout in `componentDidMount` that prints `W`, `H`, `documentElement.scrollWidth` and the deepest elements whose `scrollWidth > viewport` names the culprit; an "off-screen element" check alone misses absolutely positioned children whose `overflow:hidden` ancestor is not their containing block. Page through with Page_Down after clicking the readout bar (no link), and keep the readout out of the final build (gen3 injects it only with `READOUT=1`).

### 182. A decorative glow is clipped only by a positioned parent (product pages V2, 3 Dec 2026)
`.sp_glow` (absolute, `min(1500px,170vw)` wide) gave every V2 board sideways scroll at 1440 and 800 because `.pd-hero` had `overflow:hidden` but no `position`. Copy the homepage hero's trio exactly: `position:relative; overflow:hidden; isolation:isolate`.

### 183. Live HTML illustrations never sit inside a DS media wrapper with an `img` rule; grids fill complete rows at every breakpoint (product pages V2, 3 Dec 2026)
`.card_media img{width:100%;height:100%}` stretched every 28px avatar inside the card illustrations to full width. On the canvas the art holder is its own class (in Webflow the exported image goes in `card_media`). Separately, a `.frame_cells` grid whose item count doesn't divide by `--cells-tablet` (default 2) shows an empty grey cell at 800: set `--cells-tablet` per grid (even count 2, multiple of 3 → 3, else 1) — the DS rule is "cell count must fill complete rows".

## Index (one line each; moved from SKILL.md on 19 Nov 2026)
Items 64 and 65 in the last group below are the one-liners for pitfalls 86 and 87 (numbered wrongly when they were added). Pitfalls 66-85 and 94-183: their headings are their one-line summaries.
**Input anti-patterns:** A1 section-root mega-rule → split · A2 `all:unset` → native resets · A3 hardcoded hex → bind variable · A4 custom @media → round or keep in code · A5 JS-injected static content → rebuild native · A6 `:nth-child(N)` → distinct classes · A7 `color-mix()` → code/variable only · A8 class-fixer IIFE → classes in HTML · A9 mobile x-overflow → fix the child, never `body{overflow-x:hidden}` · A10 Claude Design canvas (`.dc.html`) = inline-styled frames side-by-side → read per `data-screen-label`, distil the inline styles into a pre-agreed class contract before building.
**Migration pitfalls:** 1 code overrides native (delete the dupe) · 2 orphan style records (verify usage first) · 3 injected DOM invisible to Designer · 4 color-mix corruption · 5 breakpoint mismatch · 6 brittle combo cascade · 7 all:unset · 8 duplicated `--var`s · 9 **Data tools are headless; only Designer-bridge needs the tab** · 10 must publish to ship · 11 **freeform setters REPLACE the whole block — read-then-modify-then-write** · 12 class-fixer runtime adds · 13 wrap runtime IIFEs in `Webflow.push()` · 14 canvas-vs-published animation (`w-editor`) · 15 **an embed with a `<script>` isn't previewed in the Designer → `<style>` and `<script>` in separate embeds** · 16 **containing-block trap** (transform/backdrop-filter breaks `position:fixed`) · 17 **`body{overflow-x:hidden}` breaks sticky** · 18 shared-class blast radius · 19 **Chromium-only = iOS-Safari blind spot** · 20 no bulk instance-delete · 21 **publish propagation lag** · 22 **whtml combo-CSS needs the chained selector** (`.base.combo`) else orphan global + empty combo · 23 **whtml drops `target=_blank`** → re-set the link, strip leftover `href`/`rel` · 24 **whtml won't bind `<img>`** to the asset library → `set_image_asset` by ID · 25 **DOM `#id` AND `set_attributes` writes can fail** ("component map" conflict on whtml-built / nested elements, especially after parallel writes) → serialize page mutations; anchor/in-page links may need a one-time Designer step · 26 **no Navbar element type; DropdownToggle refuses `set_text`** → mobile menu via the Dropdown element or a JS-free checkbox-hack, toggle label via whtml children (verify textContent) · 27 **dropdown hover-open isn't a setting** → `data-hover`/`data-delay` attributes + CSS-hover fallback · 28 **Body takes no class** → edit the `body` tag Style record (global) or a page-scoped `<style>` embed (per-page bg) · 29 **read-back surprises** — `update_page_settings` mirrors the SEO title into the page name (send `title` in the same call); `query_elements` shows page-links as `linkType:"none"` (raw settings are the truth); form-input placeholders aren't API-settable (Designer step) · 30 **sticky nav vs the body overflow guard** — `overflow-x:hidden` breaks `position:sticky`; use **`overflow-x:clip`** (guards horizontal scroll without a scroll container) · 31 **ScrollTrigger misses above-the-fold / in-view-on-load content** (never "enters" → stuck hidden behind the visibility gate) → drive reveals with **IntersectionObserver** (still tween via GSAP) + a failsafe reveal · 32 **the in-app preview browser doesn't fire IntersectionObserver / scroll** (non-painting tab) → scroll-reveal animations read as "stuck hidden" there; verify them in headless WebKit (Playwright), not the pane · 33 **read the existing site freeform head/footer before writing** (`set_*_freeform_code` REPLACES the block), REUSE an existing GSAP/IX reveal layer instead of adding a second, and **verify a big re-send byte-for-byte** (extract the original from the live page mechanically first, diff after publish) · 34 **premium JS-free mobile menu** — checkbox-hack overlay, staggered links, hamburger morph, reduced-motion branch; all CSS in the nav component's embed.
**Native Navbar & embed-layout traps:** 35 **Webflow `.w-container` clearfix `::before`/`::after` become flex items** → a flexed nav (`space-between`, margins 0, 2 kids) renders centered not edge-pinned; `display:none` them (also `#nav>div` matches the sibling `.w-embed`; `.w-container` forces `max-width:728px` ≤991) · 36 **an embed's `#id>div` layout outranks the Designer Style panel** — the user's `.class` padding edits silently die (id specificity > class); own the box-model in native classes OR match the content gutters in the embed (example G) · 37 **component-nested HtmlEmbed `get`/`set_settings` needs `scope_component_id` + `element_id:{component,element}`** (else "Element not found"); code under key `code`, hash-verify a big rewrite · 38 **native Navbar: style one the user placed — you can't build it** (no `NavbarLink` in `data_element_builder`); `NavbarWrapper>Container>Brand/Menu/Button`, links are a `link` setting not `set_link`, empty text via `static_text.value`, `data-collapse="medium"` for mobile, style from one wrapper-`#id`-scoped embed · 39 **custom→native nav migration leaves per-page duplicate navs** → sweep every page for the old root class, delete each old instance in the Designer (#20) · 40 **IX2/IX3 interactions aren't authorable via ANY Webflow API** (MCP docs + staff confirm) and `data_style_tool`'s pseudo enum has no `:has()`/`nth-child(N)`/descendant/attribute/compound-state/ID selectors → an agent's nav overlay + stagger + hamburger-morph are genuinely **code-only** (one scoped embed = Webflow's own sanctioned custom-code fallback); keep gutters/hover/position/chevron NATIVE and OUT of the embed, or hand the motion to a human as a Designer-only IX task.
**Variables, style writes & the a11y-fix surface:** 41 **dangling variable bindings after a variable rename/reorg** (Style panel shows "… (deleted)"; breaks on next publish) → detect by diffing `get_variables {queries:[{}]}` (live IDs) against `get_styles {query:"all",include_properties:true}` (any `{"id":…}` not in the live set); heal with `update_style {style_name, properties:[{property_name, variable_as_value:"variable-<id>"}]}` — **update_style MERGES** (one property, rest intact) and `variable_as_value` is the id **string**; a big cleanup also strands orphan template classes (leave those) · 42 **Data-API dead-ends → Designer:** `set_tag` is refused on native widget elements (a Dropdown/FAQ `<nav>` list can't become `<div>` via API — "does not support setTag"), and `<html lang>`/primary locale is API-read-only (Site Settings). API-doable a11y: `set_attributes` for `aria-label` (fix the shared nav/footer component once), `set_tag` for Heading/Block/→`main` (keep the style class); Webflow's JS self-heals native menu-button role/aria-expanded at runtime — verify live before "fixing".
**Registered scripts, iOS paint & big-rewrite safety:** 43 **`register_inline_script` is a maintenance trap** — 2000-char cap on the source, **invisible to the site owner** (not in Site Settings → Custom Code, not in the Designer), applied changes need a publish, and `delete_registered_script` always **400s** so the registry is append-only → ship site-wide JS as an `HtmlEmbed` in the component that owns the behaviour, filed the way the owner already files things (`CSS` embed / `JS` embed) · 44 **iOS-only blank panel** — a scrollable, absolutely-positioned panel inside a `position:fixed` sheet isn't painted on real iOS (invisible to Playwright/WebKit + Chrome device mode; transforms are NOT the cause) → **portal** the real node to `<body>` as `position:fixed` sized from stable neighbours, restore it exactly on close, and pay back what the owning JS can no longer reach (single-active-state, mirrored drag transform); diagnose on-device with a `?diag=1` overlay that prints state as text · 45 **a page serves TWO stylesheets** (`…shared.min.css` + `…opt.min.css`) and `cssRules` throws cross-origin from JS → fetch every `<link rel=stylesheet>` and grep the whitespace-stripped concatenation; `getComputedStyle` stays the ground truth.
**whtml span classes, Block text & icon fonts:** 46 **whtml strips a span's ONLY unknown class** (icon-font spans lose `material-symbols-outlined`; stacked-after-known classes and `data-*`/`role`/`aria-*` survive) → a css-param rule usually protects but NOT always (verified counterexample) — always verify spans post-build; recovery = `create_style` + per-span `set_style` · 47 **`set_text` refuses plain div Blocks** ("doesn't support text") → write to the **String child** element · 48 **icon-font ligatures break under inherited `text-transform:uppercase`** ("CLOSE" renders instead of the glyph) → `text-transform:none` on the icon class, natively.
**Freeform-code & style-write API traps:** 49 **freeform-code writes 406 on ANY `<script>` tag**, even pre-existing byte-identical content — split scripts out before writing; the `register_inline_script`+`add_page_script`/`add_site_script` fallback can itself 404 "Custom code block not found," leaving a manual Designer paste as the only route left · 50 **freeform code also 406s on external `<link>`/`@import`** → put those in an HtmlEmbed instead · 51 **an open Designer session can lock the write API** (MPS conflict, phantom "styles not found," unrelated 406s; reads still work) → wait for the tab to close, don't rewrite around it · 52 **a newly-created class is invisible to `set_style` in a multi-class array for several minutes** even though `query_styles` sees it instantly → for an approved new class, create it first and apply it in the whtml markup (or wait and re-query); never use this as a reason to style through the `css` param · 53 **`set_style` REPLACES the element's WHOLE class list** — a "just testing one class" call silently strips every other class and can re-anchor absolutely-positioned children onto a different section (shipped live once) → always pass the full class list, re-query `styleNames` after any experiment · 54 **whtml's `css` param rejects `::before`/`::after`** → use a real child div, or apply the pseudo afterward via `update_style` on the existing class.
**CSS rendering traps:** 55 **`mix-blend-mode` can bleed past its own container and blend the WHOLE PAGE** (`isolation:isolate` did not reliably contain it) → avoid blend modes for texture; for anti-banding, two `feTurbulence` noise layers (white + black speckle) at ~.3 opacity, no blend mode · 56 **a runtime-only combo class (never present on any Designer element) gets purged as "unused"** on the next save/publish, silently killing its hover/active state → permanently apply it to one real element · 57 **headless Chrome on macOS won't truly render below ~485 CSS px** — a 390px screenshot is a crop of a 485px render, reading exactly like a mobile-overflow bug that isn't real → measure via an injected probe script or a real device, not a sub-485px headless shot · 58 **desktop-only wide/overlapping layouts belong on `large` (≥1280), never base** — base spans 0-1279 and leaks into the whole 992-1279 gap; same for combo-class transforms (base-combo specificity beats a narrower breakpoint's `transform:none`).
**Real-artwork compositing & design-source quirks:** 59 **for genuine 1:1, bake the design tool's own 2x export as the background under live UI** instead of recreating it in CSS — `background-size:auto <designHeightPx>px` (never `100% 100%`, which skews baked text on any size drift), unshifted at the export's native coordinates, live text set `color:transparent` to kill wrap/kerning ghosting against the baked twin, live interactive elements anchored from the SAME edge the export was authored from (usually `left:`, not `right:`) → full recipe and traps in Pitfall 59 · 60 **point-sampled colors and cropped screenshots can PASS "1:1" while a human still sees a fake** (banding/falloff/texture are invisible to coarse sampling) → verify with aligned `getBoundingClientRect()` crops; two failed CSS-iteration rounds is the signal to switch to Pitfall 59, not to iterate a third time · 61 **`use_figma` operates on whichever file is OPEN in the Figma desktop app**, ignoring a `fileKey` mismatch silently ("node not found" ≠ bad id) — probe `figma.root.name` first; `export_video` requires a top-level frame, crop sub-elements out with ffmpeg afterward · 62 **don't hand-extract "grain" from a flattened export** (a high-pass crop tends to pick up mockup edges, not texture, and tiling amplifies the artifact) → procedural `feTurbulence` noise is equivalent and safer; always preview a tile at its real final opacity before applying · 63 **the session scratchpad can be wiped mid-session** → copy one-off user-provided references to a durable path the moment you receive them. · 64 (= pitfall 86, updated 19 Nov 2026) **a framed component (F01–F23) is built with Webflow's classes and variables; `framed.css` shows the intended look** — a value with no Webflow equivalent is raised as a drift, a missing variable or class needs Stefan's OK (Pitfall 86). · 65 **a row or grid of cells is not done until it is seen at 390px** — take its medium/small/tiny columns from the board's `--cells-*` values, build it as the framed grid, and screenshot every changed section at 390px before publishing (Pitfall 87). · 88 **a redesign restyles what the page already has** (SDK pages: keep the site's split hero + `bf-slider` and feed it 2x canvas renders; framed grid of static `c-cell` cards with the site's icon assets; logo wall by unlinking the old Trusted section and moving its CMS marquee; wrap it all in a `main`). · 89 **a section with a CMS list becomes a component by duplicating a component that already holds the list** (`transform_element_to_component` refuses CMS bindings; rebuild the duplicate's inside under `scope_component_id`). · 90 **never experiment on a shared component or a Collection List** (removing a list's Empty State deletes the list on every page; test a rendering hypothesis on a copy, snapshot in the Designer, measure the framed section's bottom rule on staging). · 91 **an API-made grid sets `grid-template-rows` explicitly** (else the Designer canvas draws a 75px phantom row under it; measure the Designer through Claude in Chrome's canvas iframe when the bridge app is closed). · 92 **inside a framed container, top and bottom spacing is padding, never margin** (a margin collapses through `page-padding` and the container and opens a gap between two frames; check the container's top and bottom edges against the section's). · 93 **framed grid combos carry their own top rule** (`border-top` + `margin-top: -1px` on `grid-4.c-framed` / `grid-3.c-framed`, as `.frame_cells` in `framed.css`; a combo that only looks right next to a particular neighbour is wrong).
