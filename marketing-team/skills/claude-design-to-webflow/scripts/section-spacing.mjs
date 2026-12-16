// Section spacing check for staging pages: the gap from each section's top edge to its first visible
// content, and from its last visible content to its bottom edge, at every width.
// Catches what Stefan kept finding by eye on the AI pages (16 Dec 2026): stacked spacers, margins left
// behind by removed card wrappers, a CTA band squeezed to 25px, a section with more air on top than below.
//
//   node section-spacing.mjs <url> [url...] [--ref https://social-plus.webflow.io/social/features] [--widths 1440,800,390] [--tol 12]
//
// Rules, per width (hero = first section, footer skipped):
//   flush a framed grid or image that sits on the frame line (0-2px) is by design: that side is not judged
//   FAIL  top and bottom differ by more than 2 x tol (a section breathes the same above and below)
//   FAIL  a gap of 3-31px on a section with a heading (content almost touching the section edge)
//   FAIL  top or bottom (when not flush) is more than 4px off the system value: 80px at >=480px, 48px at <=479px (--rule)
//   WARN  top or bottom differs by more than tol from the page's usual value (the most common gap)
//   WARN  with --ref: the page's usual value differs by more than tol from the reference page's
// Exit code 1 on any FAIL. Run it on every page of the set, before and after a change, and put the table in the report.
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const widths = opt('--widths', '1440,800,390').split(',').map(Number);
const TOL = Number(opt('--tol', '12'));
const REF = opt('--ref', null);
// The system value (Stefan, 16 Dec 2026): content sits padding_Y from the section edge, 80px from 480px up and 48px below.
const RULE = opt('--rule', '80,48').split(',').map(Number);   // [desktop+tablet, phone <=479px]; --rule off to skip
const urls = args.filter(a => a.startsWith('http'));
if (!urls.length) { console.error('usage: node section-spacing.mjs <url> [url...] [--ref url] [--widths 1440,800,390] [--tol 12]'); process.exit(2); }

let browser;
try { browser = await chromium.launch({ channel: 'chrome' }); } catch { browser = await chromium.launch(); }

async function measure(url, w) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'sp=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(1500);
  const rows = await page.evaluate(() => {
    const shown = e => {
      for (let n = e; n && n !== document.body; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0' || n.getAttribute('aria-hidden') === 'true') return false;
        if (n.classList.contains('w-tab-pane') && !n.classList.contains('w--tab-active')) return false;
        if (/^(absolute|fixed)$/.test(s.position)) return false;   // decoration, glows, frame markers
      }
      const r = e.getBoundingClientRect(); if (r.width <= 1 || r.height <= 1) return false;
      // clipped away by an overflow-hidden ancestor (closed tabs, accordions, sliders)
      for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) {
        const s = getComputedStyle(n); if (s.overflow === 'visible' && s.overflowY === 'visible') continue;
        const a = n.getBoundingClientRect(); if (r.bottom <= a.top + 1 || r.top >= a.bottom - 1 || r.right <= a.left + 1 || r.left >= a.right - 1) return false;
      }
      return true;
    };
    const out = [];
    const secs = [...document.querySelectorAll('section, .section')].filter(s => !s.closest('footer, nav, .footer, [class*="footer"]') && !s.parentElement.closest('section, .section'));
    for (const s of secs) {
      const sr = s.getBoundingClientRect(); if (sr.height < 60) continue;
      // content = text, media and controls, plus any visible box (a card with a fill or a border) narrower than the section
      const boxy = e => { const c = getComputedStyle(e); const fill = c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backgroundImage !== 'none';
        const line = ['Top','Right','Bottom','Left'].some(k => parseFloat(c['border' + k + 'Width']) > 0);
        return (fill || line) && !/frame-marker|page-padding|padding_|container-|padding-global/.test(e.className) && e.getBoundingClientRect().width < sr.width * 0.98; };
      const els = [...s.querySelectorAll('h1,h2,h3,h4,h5,h6,p,a,button,img,video,input,textarea,select,li,svg'), ...[...s.querySelectorAll('div')].filter(boxy),
        // text in a plain div (eyebrows like .superscript, labels): any element with its own non-empty text node
        ...[...s.querySelectorAll('div,span,label')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))].filter(shown)
        .filter(e => { const r = e.getBoundingClientRect(); return r.bottom <= sr.bottom + 1 && r.top >= sr.top - 1; });
      if (!els.length) continue;
      const top = Math.min(...els.map(e => e.getBoundingClientRect().top)), bot = Math.max(...els.map(e => e.getBoundingClientRect().bottom));
      const name = (s.querySelector('h1,h2,h3')?.textContent || s.className).trim().replace(/\s+/g, ' ').slice(0, 44);
      out.push({ name, top: Math.round(top - sr.top), bottom: Math.round(sr.bottom - bot), text: [...s.querySelectorAll('h1,h2,h3,h4')].some(shown) });
    }
    return out;
  });
  await page.close();
  return rows;
}
const mode = a => { const c = {}; for (const v of a) { const k = Math.round(v / 4) * 4; c[k] = (c[k] || 0) + 1; } return +Object.entries(c).sort((x, y) => y[1] - x[1])[0][0]; };

let fails = 0; const refMode = {};
if (REF) for (const w of widths) { const r = (await measure(REF, w)).slice(1); const g = r.flatMap(x => [x.top, x.bottom]).filter(v => v > 2); if (g.length) refMode[w] = mode(g); }
for (const url of urls) for (const w of widths) {
  const rows = await measure(url, w); const body = rows.slice(1);
  const gaps = body.flatMap(x => [x.top, x.bottom]).filter(v => v > 2); const usual = gaps.length ? mode(gaps) : null;
  const want = w <= 479 ? RULE[1] : RULE[0];
  const lines = [];
  rows.forEach((x, i) => {
    const tag = i === 0 ? ' (hero)' : '';
    const fT = x.top <= 2, fB = x.bottom <= 2, near = v => v > 2 && v < 32;
    if (x.text && (near(x.top) || near(x.bottom))) lines.push(['FAIL', `top ${x.top} / bottom ${x.bottom}px: content almost on the edge (3-31px)`, x]);
    else if (!fT && !fB && Math.abs(x.top - x.bottom) > 2 * TOL && i > 0) lines.push(['FAIL', `top ${x.top} vs bottom ${x.bottom}px: uneven`, x]);
    else if (i > 0 && x.text && RULE.length === 2 && !isNaN(RULE[0]) && ((!fT && Math.abs(x.top - want) > 4) || (!fB && Math.abs(x.bottom - want) > 4))) lines.push(['FAIL', `top ${x.top} / bottom ${x.bottom}px: rule is ${want}px`, x]);
    else if (i > 0 && usual != null && ((!fT && Math.abs(x.top - usual) > TOL) || (!fB && Math.abs(x.bottom - usual) > TOL))) lines.push(['WARN', `top ${x.top} / bottom ${x.bottom}px vs page usual ${usual}px`, x]);
    else lines.push(['ok', `top ${x.top} / bottom ${x.bottom}px${tag}`, x]);
  });
  const f = lines.filter(l => l[0] === 'FAIL').length; fails += f;
  const refNote = REF && refMode[w] != null && usual != null && Math.abs(usual - refMode[w]) > TOL ? `  WARN page usual ${usual}px vs reference ${refMode[w]}px` : '';
  console.log(`${f ? 'FAIL' : 'PASS'}  ${w}px  ${url}${refNote}`);
  for (const [lvl, msg, x] of lines) console.log(`   ${lvl.padEnd(4)}  ${msg.padEnd(44)} ${x.name}`);
}
await browser.close();
process.exit(fails ? 1 : 0);
