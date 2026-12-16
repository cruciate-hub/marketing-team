# F12 · Customer stories (framed)

- Status: approved (2026-10-12), from Amadeus's web library (v0.1, decision 8 October 2026); Webflow: see "Webflow note" (checked 19 Nov 2026) · Owner: Amadeus · Approved by: Stefan, 12 October 2026
- Source: the web library's page demo (https://claude.ai/artifact/PhSYGn8yxneLKrCxCgeWmd), read 12 October 2026; Webflow name in the library: "Section / Customer Stories"
- Code: source.html (links `../../../tokens.css` and `../framed.css`) · Screenshot: none yet (render source.html)
- Captured section it replaces on a framed page: 19 Customer story strip

Story cards bound to the customer story CMS.

## Use it when
Proof near the end of a product or industry page.

## Variants and behaviour
Grid: three cards in frame cells. Gallery: photo tiles, the hovered story widens (swipe on phones). Photos are the library's placeholders.

## Rules
- Use the tile as is (feedback 56): logo size and the hover widening come from `framed.css`; a page never restyles `.story-tile*` or `.uc_logo` (no fixed logo height, no white filter, no photo brightening, no extra "Read the story" line).
- A framed section sits on the frame: framed sections only on that page, never a captured section and never a captured section wrapped in the frame (Grid and frame section).
- Keep the structure and inner layout as source.html shows it; change only the content. Inside the frame there are cells divided by lines, no floating cards.
- Colours, type and spacing come from the role, type-scale and layout tokens (`framed.css` and the design system's tokens); in a Webflow build use the site's variables and classes (Webflow is king); a value with no Webflow equivalent is raised as a drift, never added on the fly.
- Text stays on the type scale; eyebrows in Geist Mono; one primary button per section.

## Accessibility and mobile
- Headings in order (one `<h1>` per page, in the hero); frame lines, markers and hatched bands are decorative.
- Cells collapse to two columns under 992px and one under 480px; splits stack with a frame line between. Rendered at 390px: no sideways scroll.

## Webflow note
- Checked 3 Dec 2026 (built and tested on staging, 22 pages at 1440/800/390). One component: `Section / Customer Stories` (13 instances: home, about, pricing, why-social, product, three white-label pages, the use case template). It carries its own frame: `section padding_Y background-color_dark border-top c-framed` (`#section-cs-stories`, `aria-label="Customer stories"`) > `page-padding` > `container-large c-framed` with four `frame-marker`s (`is-right`, `is-bottom`, `aria-hidden`) > `hm-head is-stack` (`h2.hm-h2` "Leading brands grow with social.plus", `p.hm-lead text-color-grey-light`) > `CC / Customer Stories Section` + list `cs-cta c-framed` > `cs-cta_grid-wrapper c-framed`. No page embed and no heading component: `Section / Customer Stories / Heading`, the homepage `#section-cs-stories` embed and the 19 Nov `Section / Customer Stories Framed` duplicate are gone.
- Pages with their own filtered story list (the ten /industry pages, /chat, /social, /video) can't use the component; they carry the same chain, markers and heading in place around their own list. A new page with a filtered list copies that structure.
- Combos (Stefan's OK, 3 Dec 2026): `cs-cta c-framed` (padding 0 2rem 2rem; 1.75rem sides at tablet; 0 sides on phones) and `cs-cta_grid-wrapper c-framed` (1.5rem side margins on phones, so the row scrolls inside the frame).
- Cards: 16px gaps at every width. From 768 to 991 a card is 30% wide and grows (`flex-grow: 1`), so a list of three fills the row and a list of four or five scrolls sideways.
- The section also sits on current-look pages (product, white-label, industry, /chat, /social, /video) as one framed band: an agreed exception to "a page is framed or captured, never both" (Stefan, 3 Dec 2026).
