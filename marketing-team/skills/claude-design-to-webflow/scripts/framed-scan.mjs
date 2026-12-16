// Framed-section scan for a staging page (or a set of sibling pages).
// Catches what Stefan kept finding by eye on the industry pages (15 Dec 2026, pitfalls 192-194):
//   1. text touching a vertical frame line   (every h1-h4, p, button inside .container-large.c-framed)
//   2. a button or text block touching the section's bottom line
//   3. an image that almost (but not quite) reaches the section's bottom line (2-48px short, or overhanging)
//   4. sideways scroll (scrollWidth > innerWidth)
// Exit code 1 on any FAIL.
//
//   node framed-scan.mjs https://social-plus.webflow.io/industry/sports [more urls...] [--widths 1440,1024,800,390] [--min 12]
//
// Run it on EVERY page of a set (all 10 industry pages), not only the one you changed.
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const widths = opt('--widths', '1440,1024,800,390').split(',').map(Number);
const MIN = Number(opt('--min', '12'));
const urls = args.filter(a => a.startsWith('http'));
if (!urls.length) { console.error('usage: node framed-scan.mjs <url> [url...] [--widths ...] [--min 12]'); process.exit(2); }

let browser;
try { browser = await chromium.launch({ channel: 'chrome' }); } catch { browser = await chromium.launch(); }
let fails = 0;
for (const url of urls) for (const w of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'scan=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(1500);
  const out = await page.evaluate((MIN) => {
    const res = [];
    const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const label = e => `${e.tagName} "${(e.textContent || e.alt || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
    if (document.documentElement.scrollWidth > innerWidth) res.push(['FAIL', `sideways scroll: scrollWidth ${document.documentElement.scrollWidth} > ${innerWidth}`]);
    for (const c of document.querySelectorAll('.container-large.c-framed')) {
      const cr = c.getBoundingClientRect(); const sec = c.closest('section') || c; const sr = sec.getBoundingClientRect();
      for (const t of c.querySelectorAll('h1,h2,h3,h4,p,a.button,.button,[class*="button"]')) {
        if (!vis(t) || t.closest('[aria-hidden="true"]') || /logos?_caption|logo-wall/.test(t.className + (t.parentElement?.className || ''))) continue;
        const r = t.getBoundingClientRect(); const l = r.left - cr.left, rr = cr.right - r.right;
        if (l < MIN || rr < MIN) res.push(['FAIL', `text on a side line (L${l | 0}/R${rr | 0}px, need >=${MIN}): ${label(t)}`]);
        const b = sr.bottom - r.bottom;
        if (b >= 0 && b < MIN && /button|^A$/i.test(t.className + t.tagName)) res.push(['FAIL', `button ${b | 0}px above the bottom line: ${label(t)}`]);
      }
      for (const img of c.querySelectorAll('img')) {
        if (!vis(img)) continue; const r = img.getBoundingClientRect(); if (r.height < 200 || !img.currentSrc || img.closest("a")) continue; const gap = sr.bottom - r.bottom;
        if ((gap >= 2 && gap <= 48) || gap < -1) res.push(['WARN', `image ends ${gap | 0}px from the section's bottom line (should be on it, or clearly spaced): ${img.currentSrc.split('/').pop().slice(0, 50)}`]);
      }
    }
    return res;
  }, MIN);
  const f = out.filter(x => x[0] === 'FAIL').length; fails += f;
  console.log(`${f ? 'FAIL' : 'PASS'}  ${w}px  ${url}`);
  for (const [lvl, msg] of out) console.log(`   ${lvl}  ${msg}`);
  await page.close();
}
await browser.close();
process.exit(fails ? 1 : 0);
