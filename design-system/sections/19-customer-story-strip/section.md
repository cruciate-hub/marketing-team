# 19 · Customer story strip

- Status: draft (2026-10-07) · Owner: Stefan · Approved by: TO CHECK (Stefan or Amadeus)
- Source: https://www.social.plus/chat, section "Leading brands grow with social.plus"
- Screenshots: desktop.png, mobile.png · Code: source.html, styles.css (variants: the same files with a `--<variant>` suffix)
- Variants captured: default (heading, intro; 5 story cards with photo, gradient overlay, logo and headline; one button); `--six-stories` (https://www.social.plus/customer-story/activerse, `<aside>`: 6 cards under a customer story, "More in-app communities powered by social.plus")
- Captured on 2026-10-07 by capture/capture.mjs

## Use it when
Social proof near the end of a product, industry or overview page, and as the related list at the end of a customer story.

## Don't use it when
The page already has the tabbed customer stories (53) or a quote carousel (26) right next to it; on a page with the logo wall (10), keep the two apart.

## Content slots
- Heading H2, 4 to 7 words (live: "Leading brands grow with social.plus", "Real results, from real apps"); intro 15 to 25 words
- Cards `.cs-cta_link-block` from the CMS (Customer Stories): photo with a dark gradient overlay, customer logo, headline (the story title, 8 to 12 words); the card is the link
- 3 to 6 cards in one row (5 on product pages, 6 under a story); one grey button ("All customer stories") TO CHECK

## Allowed variations
- 3 to 6 cards; which stories; with or without the button

## Not allowed
- Cards without a photo, a second row, a light background, a carousel

## Accessibility and mobile
- Each card is one `<a>` with the headline as its text; photos are decorative on the live site (TO CHECK)
- The row scrolls sideways inside the section on phones (no page sideways scroll at 390px)

## Webflow note
- Checked 19 Nov 2026 (component names and instance counts, read-only).
- Webflow components "Section / Customer Stories" (12) and "CC / Customer Stories Section" (27) render the same cards. Reuse its classes as built (Webflow is king).
- 3 Dec 2026: the section is framed everywhere now. `Section / Customer Stories` (13 instances) carries the frame, the homepage heading (`hm-head is-stack`, left-aligned) and the lead "See how leading brands use social.plus to turn engagement into growth."; the centred `container-heading` block and "Real results, from real apps" are gone. Chain, combos and the in-place copies on /industry, /chat, /social and /video: `framed/F12-customer-stories/section.md`, "Webflow note".
