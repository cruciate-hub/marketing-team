# G1 · Nav

- Status: draft (2026-10-07) · Owner: Stefan · Approved by: TO CHECK (Stefan or Amadeus)
- Source: https://www.social.plus/vs/circle, `header.nav` (the same nav is on every page)
- Screenshots: desktop.png, mobile.png · Code: source.html, styles.css
- Variant captured: dark, mega menu closed
- Captured on 2026-10-07 from https://www.social.plus/vs/circle by capture/capture.mjs

## Use it when
Every website page. It is the only nav.

## Don't use it when
Never leave it out. Landing pages without navigation are not part of the set (TO CHECK: Stefan or Amadeus).

## Content slots
- Logo (social.plus wordmark, links to /)
- 5 menu items in this order: Product, Use Cases, Pricing, Resources, Company. Product, Use Cases, Resources and Company open a mega-menu panel (`.nav-dropdown-list`); Pricing is a plain link
- Panels: a left intro column (short text plus a grey "overview" button) and a right column with link lists (title plus one-line description, some with an "Add-on" tag), a CMS list of the 2 latest product updates or customer stories, and an "All …" text link
- One primary button on the right: "Contact Sales" (pill, main blue, arrow icon)
- Announcement bar above the nav exists on the site (CMS driven, closable); it is not in this capture

## Allowed variations
- Panel content follows the CMS (product updates, customer stories). Menu item names and order are fixed
- On small screens the menu collapses behind a hamburger (three lines, right side) and opens as a sheet

## Not allowed
- Extra menu items, a second button, light background, logo variants, search field in the bar

## Accessibility and mobile
- `<nav aria-label="Main navigation">`, menu as `role="list"`, dropdown toggles with `role="button"`, `aria-expanded` and `aria-controls`; keyboard focus ring is 2 px white
- Bar height 5.75 rem on desktop (`.nav_mega-menu_wrapper`; the link row inside it, `.nav_link-content`, is 5.25 rem; 4.25 rem on phones), background `--secondary--menu-bg` (#181818), 1 px border `--border--border-hover`, radius .25 rem, frosted-glass blur behind it
- Sticky at the top of the page (`position: sticky`). Mobile: hamburger with `aria-label="Open menu"`, `aria-haspopup`, `aria-controls="nav-menu"`
- Open panels and hover states are script driven and not shown in the screenshots. TO CHECK: capture one open panel as a second screenshot

## Webflow note
- Checked 19 Nov 2026 (component names and instance counts, read-only).
- Webflow component "Nav / Main". Captured from the live site; reuse its classes as built (Webflow is king). The dropdown script and the right-click logo menu were removed from source.html.

## Framed variant (29 Dec 2026, Stefan)
Webflow `Nav / Main` now runs the framed nav (`.is-fn` combos); the canvas component is `FramedNav` (board "Nav · Product mega menu open"). Both match on these points:
- **Product menu icons:** Social, Chat and Video icons sit in a 28 px blue tile (`nav-icon_wrapper.is-tile`: 1.75 rem, radius .375 rem, blue-transparent `#2a31e91a`, icon `#6f89fc`). Product menu only; the other menus keep plain icons.
- **Hover:** on those three links the title turns blue `#6f89fc` (`nav_content-link.is-tile`), the description stays grey. All other menu links keep the grey hover. Sub-nav panel headings (`fn_cell-head`) also hover blue.
- **Open panel:** the framed bar and the panel share the panel grey `--secondary--menu-bg` (#181818); top border in the frame-line grey; the bottom is the panel's own 1 px border only, square corners (no radius). No full-width line or + markers under the panel (tried and removed, 29 Dec). Desktop only (≥ 768 px on Webflow, ≥ 992 px on the canvas).
- **Tablet columns:** every column in a panel keeps the same 3 rem right inset, so dividers never run to the panel edge (`nav_content.c-half` and `.c-developer-resources` had 0 at tablet; phones stay 0).
- **Full-bleed lines:** never size a line with `100vw` (it adds horizontal scroll where scrollbars are visible); use a spread shadow clipped with `clip-path: inset(0 -100vmax)`.
- **Overlay:** with a mega menu or the sub-nav product switcher open, the page under the nav is dimmed and blurred: #111 at 85 %, blur 5 px, .15 s fade (`.nav-overlay` for the main menu; the sub-navbar draws its own `::before` for the switcher). The sub-navbar keeps z-index 998: raising it above the main nav cut off the main nav's + markers and changed its top line.
- **Sub-navs:** Social V2, Chat V2, Video V2, Product V2 and Product Updates V2 share Nav / Sub / CSS and Nav / Sub / JS, where the overlay lives. Pages under the sub-nav start right under the bar, with no spacer.
