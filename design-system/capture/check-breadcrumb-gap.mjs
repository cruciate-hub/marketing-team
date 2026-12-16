#!/usr/bin/env node
// Breadcrumb gap check, for Claude Design boards and for live/staging pages alike.
//
// The rule (see sections/global/breadcrumb-bar/section.md, "Spacing rule"):
//   breadcrumb directly after the nav/sub-nav; .cs-story_breadcrumbs padding-top 2rem (1.5rem on phones);
//   no spacer between nav and breadcrumb; the framed section starts right after it.
//
// Per target and width it measures:
//   gap   = breadcrumb content top (box top + padding-top) - nav/sub-nav bottom   -> 32px at >=768, 24px below (+-2)
//   frame = top of the first section after the breadcrumb - breadcrumb box bottom -> 0px (+-2)
//   block = breadcrumb block height (informative; live is 81px at 1440, 65px at 390)
// Exit code 1 when anything FAILs.
//
//   node check-breadcrumb-gap.mjs [--widths 1440,390] <target> [<target> ...]
//   node check-breadcrumb-gap.mjs --list targets.txt
//
// A target is either an http(s) URL (live or staging) or a path to a .dc.html board.
// Boards are served from their own folder (as http://board.local/), so the board must sit next to its support.js
// (the canvas dc-runtime.js), its ds/ folder and any dc-import boards it uses (MegaMenu.dc.html), as in a local
// copy of the canvas project. /_blob/<id> is served from ./blobs/<id>.* when present, else a 1x1 pixel; layout
// above the breadcrumb does not depend on images.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const widths = opt('widths', '1440,390').split(',').map(Number);
const list = opt('list', null);
let targets = [...args];
if (list) targets.push(...fs.readFileSync(list, 'utf8').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#')));
if (!targets.length) { console.error('Usage: node check-breadcrumb-gap.mjs [--widths 1440,390] <url|board.dc.html> ...'); process.exit(2); }

const PIXEL = Buffer.from('R0lGODlhAQABAAAAACw=', 'base64');
const TOL = 2;
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
let failed = 0;
for (const t of targets) {
  const isUrl = /^https?:\/\//.test(t);
  const root = isUrl ? null : path.dirname(path.resolve(t));
  const url = isUrl ? t : 'http://board.local/' + encodeURIComponent(path.basename(t));
  if (!isUrl && !fs.existsSync(path.resolve(t))) { console.log(`FAIL ${t}: file not found`); failed++; continue; }
  for (const w of widths) {
    const page = await browser.newPage({ viewport: { width: w, height: 1000 } });
    if (!isUrl) await page.route('http://board.local/**', r => {
      const u = new URL(r.request().url());
      if (u.pathname.startsWith('/_blob/')) {
        const id = u.pathname.slice(7), dir = path.join(root, 'blobs');
        const hit = fs.existsSync(dir) && fs.readdirSync(dir).find(f => f.startsWith(id));
        return hit ? r.fulfill({ path: path.join(dir, hit) }) : r.fulfill({ body: PIXEL, contentType: 'image/gif' });
      }
      const fp = path.join(root, decodeURIComponent(u.pathname));
      return fs.existsSync(fp) && fs.statSync(fp).isFile() ? r.fulfill({ path: fp }) : r.fulfill({ status: 404, body: '' });
    });
    await page.addInitScript(() => { const s = document.createElement('style'); s.textContent = '#iubenda-cs-banner,.iubenda-cs-container{display:none!important}'; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(s)); });
    try { await page.goto(url, { waitUntil: isUrl ? 'load' : 'networkidle', timeout: 60000 }); } catch (e) { /* measure what loaded */ }
    await page.waitForTimeout(isUrl ? 2500 : 1500);
    const m = await page.evaluate(() => {
      const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.height > 0 && r.width > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
      const crumb = [...document.querySelectorAll('nav[aria-label="Breadcrumb"], .cs-story_breadcrumbs')].find(vis);
      if (!crumb) return { err: 'no breadcrumb' };
      // nav / sub-nav: live Webflow and the canvas MegaMenu/mm-subnav markup
      const navSel = '.sub-navbar, header.mm-subnav, .mm-subnav, .nav_mega-menu_wrapper, .live-nav, .navbar, header[role="banner"], body > header';
      const navs = [...document.querySelectorAll(navSel)].filter(el => vis(el) && !el.contains(crumb));
      // the canvas nav lives in a dc-import shadow/iframe in some runtimes: include those hosts too
      document.querySelectorAll('dc-import').forEach(el => { if (vis(el) && !el.contains(crumb)) navs.push(el); });
      if (!navs.length) return { err: 'no nav/sub-nav found' };
      const cr = crumb.getBoundingClientRect();
      const navBottom = Math.max(...navs.map(n => n.getBoundingClientRect().bottom).filter(b => b <= cr.top + 1));
      // block = the breadcrumb's outermost wrapper that holds only the breadcrumb (page-padding/container or padding-global)
      let block = crumb;
      while (block.parentElement && block.parentElement.children.length === 1 && block.parentElement.tagName !== 'BODY' && block.parentElement.tagName !== 'MAIN') block = block.parentElement;
      const br = block.getBoundingClientRect();
      const pt = parseFloat(getComputedStyle(crumb).paddingTop) || 0;
      // first section (or header.section, as on the SDK pages) after the breadcrumb block in document order
      const all = [...document.querySelectorAll('section, header')].filter(s => vis(s) && (block.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING) && !block.contains(s));
      const sec = all[0];
      const sr = sec ? sec.getBoundingClientRect() : null;
      return { navBottom, crumbTop: cr.top, pt, gap: cr.top + pt - navBottom, frame: sr ? sr.top - br.bottom : null, block: br.height, crumbH: cr.height };
    });
    await page.close();
    const want = w >= 768 ? 32 : 24;
    if (m.err) { console.log(`FAIL ${t} @${w}: ${m.err}`); failed++; continue; }
    const okGap = Math.abs(m.gap - want) <= TOL;
    const okFrame = m.frame !== null && Math.abs(m.frame) <= TOL;
    const ok = okGap && okFrame;
    if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${t} @${w}: gap ${m.gap.toFixed(0)}px (want ${want}) · breadcrumb->frame ${m.frame === null ? 'no section' : m.frame.toFixed(0) + 'px'} (want 0) · block ${m.block.toFixed(0)}px · padding-top ${m.pt}px`);
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
