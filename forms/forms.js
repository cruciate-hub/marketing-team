/* social.plus forms.js v1.4.6
   One block for all shared form code, on every form that posts to Basin: e-mail rules, field checks, spam guard, RevenueHero hand-off, conversion value.
   Lives in Webflow > Site settings > Custom code > Footer. Master copy: cruciate-hub/marketing-team, forms/forms.js.
   Edit the master copy, run the tests, then paste. Plain ES2017 on purpose: a parse error switches the whole block off. */
(function () {
  'use strict';
  var VERSION = '1.4.6';

  /* ===== 1. Rules: one version of the truth for every form ===== */

  /* Free-mail, placeholder and throwaway domains. Matched on the whole domain (and its sub-domains), never on "contains". */
  var BLOCKED = Object.create(null);
  '10mail.org 10minutemail.com 10minutemail.net 126.com 139.com 163.com abc.com aim.com aol.com bigpond.com bol.com.br btinternet.com cock.li company.com crap.email daum.net demo.com discard.email dispostable.com disroot.org e-mail.com email-temp.com email.com example.com example.net example.org fake.com fakeinbox.com fakemail.com fastmail.com fastmail.fm filzmail.com free.fr freenet.de gamil.co gamil.com gmai.co gmai.com gmaiil.com gmail.co gmail.com gmail.org gmal.com gmil.com gmx.com gmx.de gmx.net grr.la guerrilla.ml guerrillamail.biz guerrillamail.com guerrillamail.de guerrillamail.net guerrillamail.org hotmail.be hotmail.ca hotmail.co hotmail.co.uk hotmail.com hotmail.com.au hotmail.com.br hotmail.de hotmail.es hotmail.fr hotmail.it hotmail.nl hushmail.com icloud.co icloud.com ig.com.br inbox.com interia.pl laposte.net libero.it live.be live.ca live.co.uk live.com live.com.au live.com.br live.de live.fr live.in live.it live.mx live.nl mail.co mail.com mail.ru maildrop.cc mailexpire.com mailfence.com mailinator.com mailnesia.com mailnull.com me.com msn.com mt2014.com mt2015.com muhaos.com mycompany.com nate.com naver.com noemail.com ntlworld.com o2.pl onmicrosoft.com optusnet.com.au orange.fr outlook.at outlook.co outlook.co.uk outlook.com outlook.com.au outlook.com.br outlook.de outlook.es outlook.fr outlook.in outlook.it outlook.nl partners.com pm.me pqr.com proton.me protonmail.ch protonmail.com qq.com rambler.ru rediffmail.com riseup.net runbox.com sgmail.com sharklasers.com sina.com skiff.com spam4.me spambox.us spamgourmet.com spamgourmet.net spamgourmet.org t-online.de tempinbox.com tempmail.com tempr.email terra.com.br test.com test123.com throwam.com throwaway.email tiscali.it trashmail.at trashmail.com trashmail.io trashmail.me trashmail.net trashmail.org tuta.io tutamail.com tutanota.com ufora.app uol.com.br virgilio.it wanadoo.fr web.de wegwerfmail.de wegwerfmail.net wegwerfmail.org wp.pl xyz.com yaho.com yahoo.co yahoo.co.in yahoo.com yandex.com yandex.ru ymail.com yopmail.com yopmail.fr yourcompany.com zohomail.com zohomail.eu'.split(' ').forEach(function (d) { BLOCKED[d] = 1; });
  /* Free-mail brands on any country ending: yahoo.co.th, hotmail.co.jp, outlook.com.vn, live.com.sg ... */
  var FREE_BRANDS = /^(?:yahoo|ymail|rocketmail|hotmail|outlook|live|msn|googlemail|gmail)\.(?:com|[a-z]{2}|com?\.[a-z]{2})$/;
  /* ...but not the endings companies pick for their name: live.io, live.me and the like are not Microsoft's. */
  var OWN_NAME = /^(?:live|msn|outlook)\.(?:io|ai|me|tv|fm|ly|gg|so|to|sh)$/;
  var EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.(?:[a-zA-Z]{2,63}|xn--[a-zA-Z0-9-]{1,59})$/;   /* ending: letters only (gmail.com1, seen 29 Dec 2026) */
  var MSG = {
    format: 'Please enter a valid email address format',
    domain: 'Please enter a complete email address with domain',
    business: 'Please use a valid business email address'
  };

  function domainBlocked(domain) {
    var d = String(domain || '').toLowerCase();
    if (FREE_BRANDS.test(d) && !OWN_NAME.test(d)) return true;
    var parts = d.split('.');
    for (var i = 0; i < parts.length - 1; i++) if (BLOCKED[parts.slice(i).join('.')] === 1) return true;
    return false;
  }

  /* '' when the address is fine, otherwise the message to show. */
  function emailProblem(value) {
    var v = String(value || '').trim().toLowerCase();
    if (!v) return '';
    var p = v.split('@');
    if (p.length !== 2) return MSG.format;
    if (p[1].indexOf('.') < 0) return MSG.domain;
    if (!EMAIL_RE.test(v)) return MSG.format;
    return domainBlocked(p[1]) ? MSG.business : '';
  }

  var NAME_RE;
  try { NAME_RE = new RegExp("^[\\p{L}\\p{M}'’ʼ][\\p{L}\\p{M}\\s'’ʼ.-]*$", 'u'); } catch (e) { NAME_RE = /^[^\d@<>{}\[\]\\\/|=+*^%$#!?;:,"()_~`]+$/; }
  function nameProblem(value, label) {
    var v = String(value || '').trim();
    if (!v) return '';
    return NAME_RE.test(v) ? '' : 'Please enter a valid ' + label;
  }

  /* Mash-typed text (noBwNsABnKsinxBSd, xkqzpwjvhtr). Only ASCII letters count; y is a vowel. */
  function switches(w) { return (w.match(/[a-z][A-Z]/g) || []).length; }
  function consonantRun(w) {
    var max = 0, cur = 0;
    for (var i = 0; i < w.length; i++) {
      var c = w.charAt(i).toLowerCase();
      cur = (c >= 'a' && c <= 'z' && 'aeiouy'.indexOf(c) < 0) ? cur + 1 : 0;
      if (cur > max) max = cur;
    }
    return max;
  }
  function mashedWord(w, caseRules) {
    if (Array.from(w).length < 8) return false;
    if (caseRules) {
      var s = switches(w);
      if (s >= 4) return true;
      if (s === 3 && /[A-Z]{2}[a-z]|[a-z][A-Z]{2}/.test(w)) return true;
    }
    var allCaps = w === w.toUpperCase() && w !== w.toLowerCase();
    return !allCaps && consonantRun(w) >= 9;
  }
  /* caseRules: true for people's names, false for company names and e-mail local parts. */
  function mashed(value, caseRules) {
    var words = String(value || '').split(/[\s@._+\-]+/);
    for (var i = 0; i < words.length; i++) if (words[i] && mashedWord(words[i], caseRules)) return true;
    return false;
  }

  /* The verdict for one submission. ok = goes on; spam = silently kept out; fix = the visitor is asked to correct it. */
  function judge(inp, cfg) {
    var i;
    if (inp.honeypot || inp.gotcha || inp.gender) return { type: 'spam', reason: 'honeypot' };
    if (typeof inp.fillMs === 'number' && inp.fillMs < cfg.minFillMs) return { type: 'spam', reason: 'too-fast' };
    for (i = 0; i < inp.names.length; i++) if (mashed(inp.names[i], true)) return { type: 'spam', reason: 'mashed' };
    if (mashed(inp.company, false) || mashed(String(inp.email || '').split('@')[0], false)) return { type: 'spam', reason: 'mashed' };
    if (cfg.turnstile === 'flag' && (inp.turnstile === 'empty' || inp.turnstile === 'absent')) return { type: 'spam', reason: 'turnstile' };
    var msg = cfg.business === false ? '' : emailProblem(inp.email);   /* forms that take any address leave the format to the browser */
    if (msg) return { type: 'fix', reason: 'email', message: msg };
    return { type: 'ok' };
  }

  var api = { version: VERSION, emailProblem: emailProblem, domainBlocked: domainBlocked, nameProblem: nameProblem, mashed: mashed, judge: judge };
  if (typeof window === 'undefined') { module.exports = api; return; } /* Node tests stop here */

  /* ===== 2. Which forms, and how each behaves ===== */


  var MAU_FIELD = 'monthly-active-users';
  /* Every form that posts to Basin gets these: honeypot, clock and mash check. A flagged entry is sent to Basin marked as spam:
     Basin files it in the form's Spam folder and holds back its webhooks, so nothing downstream (Make, Salesforce) sees it.
     Whoever reviews that folder moves a real lead to the Inbox, and Basin then sends it on. */
  var DEFAULTS = { minFillMs: 2000, turnstile: 'tag', spam: 'tag', business: false };
  /* What a form does differently. business: free-mail addresses are turned away.
     spam 'tag': the form is sent by its own code as usual, with the spam mark on it. spam 'stop': we send the marked entry ourselves,
     so that the page's RevenueHero hand-off and conversion events do not run for it. */
  var FORMS = {
    'wf-form-Contact-Sales-Form': {           /* /contact/contact-sales and the /vs/ pages */
      email: 'business-email', names: ['first-name', 'last-name'], company: 'company',
      minFillMs: 2000, turnstile: 'tag', spam: 'stop', router: '7510', conversionValue: true, business: true,
      nameLabels: { 'first-name': 'first name', 'last-name': 'last name' },
      required: ['business-email', 'first-name', 'last-name', 'company', MAU_FIELD, 'use-case', 'self-reported-attribution'],
      gateSubmit: true, legacyMarker: 'email-error',
      announce: { selector: '.form_pricing-announcement', value: 'Less than 25k' }
    },
    'get-pricing-form': {                     /* /pricing */
      email: 'business-email', names: ['First-name', 'Last-name'], company: 'Company',
      minFillMs: 2000, turnstile: 'flag', spam: 'stop', router: '7690', conversionValue: true, business: true,
      humanBefore: '.pricing-chat_actions'
    },
    'startup-program-form': {                 /* /startup-program: no RevenueHero, so the form's own code sends flagged entries too */
      email: 'business-email', names: ['first-name', 'last-name'], company: 'company',
      minFillMs: 2000, turnstile: 'tag', spam: 'tag', business: true,
      humanBefore: '.pricing-chat_actions'
    },
    /* The forms below name no fields: the e-mail, name and company fields are found by their names.
       oldAlert: an older page script answers a free-mail address with an alert box; we answer first, with the red text. Delete with those scripts. */
    'wf-form-uikit-download': { business: true, oldAlert: true },            /* /chat/uikit, /social/uikit */
    'wf-form-stories-uikit-download': { business: true, oldAlert: true },    /* /social/stories */
    'wf-form-ebook-download': { business: true, oldAlert: true },            /* /library/ pages */
    'wf-form-Community-Consulting': { business: true, oldAlert: true },      /* /contact/community-consulting and /community-consulting/packages */
    'wf-form-Partner-Form': { business: true, oldAlert: true },              /* /contact/partnership */
    'wf-form-gated-demo': { humanCheck: false }                              /* demo pop-up: its own script runs the button */
    /* Newsletter and webinar forms take any address: they run on DEFAULTS. So does the demo form, apart from the line above. */
  };

  var doc = document, states = new WeakMap();
  function clock() { return window.performance && performance.now ? performance.now() : Date.now(); }   /* not thrown off when the device clock is changed */
  var T0 = clock();
  function el(form, name) { return name ? form.querySelector('[name="' + name + '"]') : null; }
  function val(form, name) { var f = el(form, name); return f && typeof f.value === 'string' ? f.value.trim() : ''; }
  function warn(where, err) { try { console.warn('[forms.js] ' + where, err); } catch (e) {} }
  function push(obj) { (window.dataLayer = window.dataLayer || []).push(obj); }
  function setTag(form, name, value) {
    var f = el(form, name);
    if (value === null) { if (f) f.remove(); return; }
    if (!f) { f = doc.createElement('input'); f.type = 'hidden'; f.name = name; form.appendChild(f); }
    f.value = String(value);
  }

  /* How the form was filled in (seconds on the clock, Cloudflare's answer). Sent along with a flagged entry only, for whoever
     reads Basin's Spam folder. A clean entry does not carry these two fields: it stays as plain as it was before the guard
     (one clean entry that had them was filed under Spam by Basin's own filter on 21 Dec 2026; later ones were not). For checking, the last reading is kept on the page in SPForms.last and never sent. */
  function tagEntry(form, inp, verdict) {
    var spam = verdict === 'spam';
    setTag(form, 'fill-ms', spam ? (inp.fillMs === null ? '' : inp.fillMs) : null);
    setTag(form, 'turnstile', spam ? inp.turnstile : null);
    api.last = { form: form.id || '', verdict: verdict, fillMs: inp.fillMs, turnstile: inp.turnstile };
  }

  /* For a form that names no fields: the first e-mail field, and the visible name and company fields. */
  function findFields(form) {
    var out = { email: '', names: [], company: '' };
    form.querySelectorAll('input:not([type="hidden"])').forEach(function (f) {
      var n = f.name || '';
      if (!out.email && (f.type === 'email' || /e-?mail/i.test(n))) out.email = n;
      else if (/^(first|last|full)[-_ ]?name$/i.test(n)) out.names.push(n);
      else if (/^company$/i.test(n)) out.company = n;
    });
    return out;
  }
  function honeypot(form, s) {                         /* last in the form, off-screen, skipped by keyboard and screen readers */
    var hp = form.querySelector('input[name="contact_ref"]');
    if (!hp) {
      var wrap = doc.createElement('div');
      wrap.setAttribute('aria-hidden', 'true');
      wrap.style.cssText = 'position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;';
      hp = doc.createElement('input');
      hp.type = 'text'; hp.name = 'contact_ref'; hp.tabIndex = -1; hp.autocomplete = 'off';
      hp.setAttribute('data-1p-ignore', ''); hp.setAttribute('data-lpignore', 'true');       /* password managers leave it alone */
      hp.setAttribute('data-bwignore', ''); hp.setAttribute('data-form-type', 'other');
      wrap.appendChild(hp); form.appendChild(wrap);
    }
    s.hp = hp;
  }
  /* A form's settings and state, or null when the form is not ours. Made on first sight, so a form that another script swaps in later is covered too. */
  function st(form) {
    if (!form || form.tagName !== 'FORM') return null;
    var s = states.get(form);
    if (s) return s;
    var own = form.id && FORMS[form.id];
    if (!own && String(form.getAttribute('action') || '').indexOf('usebasin.com') < 0) return null;
    var cfg = Object.assign({}, DEFAULTS, own || {});
    if (!cfg.email) Object.assign(cfg, findFields(form));
    s = { cfg: cfg };
    states.set(form, s);
    try { honeypot(form, s); } catch (err) { warn('honeypot', err); }
    return s;
  }

  /* ===== 3. Spam guard: runs before everything else on the page ===== */

  /* ok = Cloudflare's token is there. manual / manual-script = the visitor ticked our box (3b). expired = there was a token
     earlier on this page (Cloudflare's lasts about 5 minutes). off = Turnstile is not switched on for this form.
     unloaded = Cloudflare's script never arrived. empty / absent = the check ran or should have run, and gave nothing. */
  function tokenState(form, s) {
    var t = el(form, 'cf-turnstile-response');
    if (t && t.value) { s.hadToken = true; return 'ok'; }
    if (s.human) return s.human;
    if (s.hadToken) return 'expired';
    if (!form.hasAttribute('data-turnstile-sitekey') || form.hasAttribute('data-wf-no-turnstile')) return 'off';
    if (!window.turnstile) return 'unloaded';
    return t ? 'empty' : 'absent';
  }
  /* The spam mark. A flagged entry carries its reason twice: in spam-reason, for whoever reads the entry, and in _gotcha,
     Basin's own trap field. A filled _gotcha is what makes Basin file the entry under Spam (checked on 17 Dec 2026: Spam folder,
     reason "gotcha", no webhook; after "Move to inbox" the webhook fires and _gotcha is not in what Basin passes on). */
  var MARK = 'guard:';                                 /* our own marks start with this, so they are told apart from what a bot typed,
                                                          also after a reload or Back, when the browser puts old field values back */
  function ours(v) { return String(v || '').indexOf(MARK) === 0; }
  function mark(form, s, reason) {
    var t = el(form, '_gotcha');
    if (reason) {
      setTag(form, 'spam-reason', reason);
      if (!t || !t.value || ours(t.value)) setTag(form, '_gotcha', MARK + reason);   /* a value a bot typed there stays as it is */
      return;
    }
    setTag(form, 'spam-reason', null);
    if (t && ours(t.value)) t.value = '';              /* only what we wrote ourselves */
  }
  function trapValue(form) {                           /* what something else typed into Basin's trap field; our own mark does not count */
    var v = val(form, '_gotcha');
    return ours(v) ? '' : v;
  }
  function readForm(form, cfg, s) {
    return {
      honeypot: s.hp ? s.hp.value : '', gotcha: trapValue(form), gender: val(form, '_gender'),
      fillMs: Math.round(clock() - T0),                /* time since the page opened */
      names: cfg.names.map(function (n) { return val(form, n); }),
      company: val(form, cfg.company), email: val(form, cfg.email),
      turnstile: tokenState(form, s)
    };
  }

  function showSuccess(form) {
    form.style.display = 'none';
    var done = form.parentElement && form.parentElement.querySelector('.w-form-done');
    if (done) done.style.display = 'block';
  }

  /* The red-text box under the e-mail field: the older script's own box while that script runs the field, else ours. One message, never two. */
  function emailBox(cfg) {
    return (cfg.legacyMarker && doc.getElementById(cfg.legacyMarker)) || doc.getElementById(cfg.email + '-error');
  }

  function askToFix(form, cfg, message) {
    var input = el(form, cfg.email);
    if (!input) return;
    input.setCustomValidity(message);
    var clear = function () {                              /* our message goes with the next change to the field (typed, pasted or filled in), whichever script runs the field checks */
      var box = emailBox(cfg);
      input.setCustomValidity('');
      if (box && box.textContent === message) { box.textContent = ''; box.style.display = 'none'; }
      input.removeEventListener('input', clear); input.removeEventListener('change', clear);
    };
    input.addEventListener('input', clear); input.addEventListener('change', clear);
    if (input.reportValidity) input.reportValidity();
  }

  window.addEventListener('submit', function (e) {
    var form = e.target, s = st(form), cfg = s && s.cfg, v;
    if (!s) return;
    s.verdict = 'ok';                                  /* fail-open: any error below lets the entry go on */
    if (window.SPFormsOff) { s.verdict = 'off'; try { mark(form, s, null); if (s.hp && !s.hp.value) s.hp.disabled = true; } catch (err) {} return; }
    try {
      var inp = readForm(form, cfg, s);
      mark(form, s, null);
      v = judge(inp, cfg);
      tagEntry(form, inp, v.type);
    } catch (err) { warn('check failed, entry goes on', err); return; }
    var passOn = v.type === 'ok' || (v.type === 'spam' && cfg.spam === 'tag');
    if (passOn) {
      try {
        if (v.type === 'spam') mark(form, s, v.reason);
        if (!cfg.router && s.hp && !s.hp.value) s.hp.disabled = true;   /* an empty honeypot never leaves the page */
      } catch (err) {}
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    s.verdict = v.type;
    if (v.type === 'fix') { try { askToFix(form, cfg, v.message); } catch (err) { warn('fix', err); } return; }
    if (s.busy) return;
    s.busy = true;
    try {                                              /* spam: to Basin's Spam folder with the reason; no conversion, no routing */
      var fd = new FormData(form);
      fd.delete('contact_ref');
      fd.set('spam-reason', v.reason);
      fd.set('_gotcha', MARK + v.reason);
      fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: fd, keepalive: true }).catch(function () {});
      showSuccess(form);
    } catch (err) { warn('spam path', err); }
  }, true);

  /* Some forms are sent by their own script, without a submit event (the demo pop-up). On forms that send themselves,
     the tags and the spam mark are therefore written the moment the button is pressed, so they travel along either way. */
  function stamp(form, s) {
    var inp = readForm(form, s.cfg, s), v = judge(inp, s.cfg);
    tagEntry(form, inp, v.type);
    mark(form, s, v.type === 'spam' ? v.reason : null);
    if (s.hp && !s.hp.value) s.hp.disabled = true;     /* an empty honeypot never leaves the page */
  }
  function pressed(e) {
    var t = e.target, form = null, b;
    if (e.type === 'keydown') { if (e.key === 'Enter' && t && t.tagName === 'INPUT') form = t.form; }
    else { b = t && t.closest && t.closest('input, button'); if (b && b.type === 'submit') form = b.form; }
    var s = form && st(form);
    if (!s || window.SPFormsOff) return;
    try {
      if (s.cfg.spam === 'tag' && !s.cfg.router) stamp(form, s);
      if (s.cfg.oldAlert && e.type === 'click') {      /* the browser reports our message (shown as red text); the older alert script is not reached */
        var input = el(form, s.cfg.email), problem = input && input.value.trim() ? emailProblem(input.value) : '';
        if (problem) { input.setCustomValidity(problem); e.stopPropagation(); }
      }
    } catch (err) { warn('press', err); }
  }
  window.addEventListener('click', pressed, true);
  window.addEventListener('keydown', pressed, true);

  /* ===== 3b. When Cloudflare's check gives no answer ===== */

  /* Webflow keeps every submit button off until its Turnstile check returns a token. For a visitor whose check never answers
     (VPN, slow or filtered connection, blocked script) the button would stay off for good, with no explanation.
     So: HUMAN_WAIT_MS after the visitor first touches a form, if there is still no token and the button is still off,
     a tick box appears above the button. Ticking it turns the button on; the entry is tagged turnstile=manual.
     Skipped on forms whose own code runs the button (gateSubmit, humanCheck: false). */
  var HUMAN_WAIT_MS = 4000;
  function hasToken(form) { var t = el(form, 'cf-turnstile-response'); return !!(t && t.value); }
  function submitButton(form) { return form.querySelector('input[type="submit"], button[type="submit"]'); }
  /* The tick box: one plain line above the button, like a consent line that belongs to the form. No box around it.
     The square carries the brand blue and pulses twice when it appears, so the eye finds it next to the greyed-out button.
     Only where it has to sit on top of an image (a form laid over a picture) does it get a dark pill behind it. */
  var HUMAN_CSS = '.sp-human-check{box-sizing:border-box;grid-column:1/-1;width:100%;margin:0 0 .75rem;text-align:left;animation:sp-human-in .25s ease-out}' +
    '.sp-human-check label{display:flex;width:max-content;max-width:100%;align-items:center;gap:.625rem;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;font-size:.9375rem;line-height:1.4;font-weight:400;letter-spacing:0;text-transform:none;white-space:nowrap;cursor:pointer}' +
    '.sp-human-check.is-chip label{padding:.5rem .875rem .5rem .625rem;border-radius:20rem;background:rgba(17,17,17,.88);color:#d1d1d1}' +
    '.sp-human-check input{-webkit-appearance:none;appearance:none;box-sizing:border-box;flex:none;width:1.25rem;height:1.25rem;min-height:0;margin:0;padding:0;border:1.5px solid #6f89fc;border-radius:.375rem;background:rgba(59,65,236,.14) center/.8125rem no-repeat;cursor:pointer;transition:border-color .15s,background-color .15s;animation:sp-human-ring 1.2s ease-out .35s 2}' +
    '.sp-human-check label:hover input{background-color:rgba(59,65,236,.3)}' +
    '.sp-human-check input:checked{border-color:#3b41ec;background-color:#3b41ec;animation:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 12 12%27%3E%3Cpath d=%27M2.5 6.2l2.4 2.4 4.6-5%27 fill=%27none%27 stroke=%27%23fff%27 stroke-width=%271.6%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")}' +
    '.sp-human-check input:focus-visible{outline:2px solid #6f89fc;outline-offset:2px}' +
    '@keyframes sp-human-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}' +
    '@keyframes sp-human-ring{from{box-shadow:0 0 0 0 rgba(111,137,252,.6)}to{box-shadow:0 0 0 .5rem rgba(111,137,252,0)}}' +
    '@media (prefers-reduced-motion:reduce){.sp-human-check,.sp-human-check input{animation:none}}';
  function humanStyle() {
    if (doc.getElementById('sp-human-style')) return;
    var st = doc.createElement('style');
    st.id = 'sp-human-style'; st.textContent = HUMAN_CSS;
    doc.head.appendChild(st);
  }
  /* Layout questions for placing the box. */
  function floats(node) { return /absolute|fixed/.test(window.getComputedStyle(node).position); }
  function stacks(parent) {                            /* does this parent put its children under each other? */
    var cs = window.getComputedStyle(parent);
    return !(/flex/.test(cs.display) && !/column/.test(cs.flexDirection));
  }
  /* 'beside': something visible sits next to it on the same line. 'alone': it is the only visible thing in its wrapper. */
  function placing(node) {
    var r = node.getBoundingClientRect(), sibs = node.parentElement.children, others = 0;
    for (var i = 0; i < sibs.length; i++) {
      var q = sibs[i] === node || floats(sibs[i]) ? null : sibs[i].getBoundingClientRect();
      if (!q || q.width <= 1 || q.height <= 1) continue;
      others++;
      if (q.top < r.bottom - 1 && q.bottom > r.top + 1 && (q.right <= r.left + 1 || q.left >= r.right - 1)) return 'beside';
    }
    return others ? '' : 'alone';
  }
  function humanBox(form, s, button) {
    var wrap = doc.createElement('div'), label = doc.createElement('label'), input = doc.createElement('input'), text = doc.createElement('span');
    humanStyle();
    wrap.className = 'sp-human-check';
    input.type = 'checkbox';                           /* no name: it is not sent with the form */
    text.textContent = "I'm not a robot";
    label.appendChild(input); label.appendChild(text); wrap.appendChild(label);
    var note = doc.createElement('span');              /* read out by screen readers when the box appears */
    note.setAttribute('aria-live', 'polite');
    note.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;';
    wrap.appendChild(note);
    setTimeout(function () { note.textContent = 'Please tick the box "I\'m not a robot" to send this form.'; }, 300);
    /* Every tick counts, also one made by an assistive tool that clicks by script. Which kind it was goes in the tag
       (manual = a real click, tap or key press; manual-script = a scripted one), for whoever reads the entries. Once given it stays given. */
    var real = false;
    input.addEventListener('click', function (e) { real = e.isTrusted; });
    input.addEventListener('change', function () {
      if (real) s.human = 'manual'; else if (!s.human) s.human = 'manual-script';
      input.checked = input.defaultChecked = true;
      humanSync(form, s);
    });
    /* Where: straight above the button. Above the element a form names; else above the button's own line
       (the field row when field and button share a line), in the normal flow of the page.
       Where the layout leaves no room in the flow (a form laid over an image), it floats just above that line. */
    var at = s.cfg.humanBefore && button.closest(s.cfg.humanBefore), line = null;
    if (!at) {
      for (at = button; ; at = at.parentElement) {
        if (at === form.parentElement || floats(at)) { at = null; break; }
        var how = placing(at);
        if (how !== 'beside' && !line) line = at;
        if (how !== 'beside' && (how !== 'alone' || at === form) && stacks(at.parentElement)) break;
      }
    }
    if (at) {
      /* The space this form leaves above the button: measured from the lowest field above it, else from what sits before it. */
      var ar = at.getBoundingClientRect(), prev = at.previousElementSibling, gap = 0, low = null;
      form.querySelectorAll('input, select, textarea').forEach(function (c) {
        var q = c.getBoundingClientRect();
        if (c !== button && c.name !== 'contact_ref' && !at.contains(c) && q.height > 1 && q.bottom <= ar.top + 1 && (low === null || q.bottom > low)) low = q.bottom;
      });
      while (prev && (floats(prev) || prev.getBoundingClientRect().height <= 1)) prev = prev.previousElementSibling;
      if (low !== null) gap = ar.top - low; else if (prev) gap = ar.top - prev.getBoundingClientRect().bottom;
      at.insertAdjacentElement('beforebegin', wrap);
      var pcs = window.getComputedStyle(wrap.parentElement);
      if (/flex|grid/.test(pcs.display) && parseFloat(pcs.rowGap) > 0) wrap.style.margin = '0';   /* the parent's own gap does the spacing */
      else if (gap >= 4 && gap <= 48) wrap.style.marginBottom = Math.round(gap) + 'px';          /* the same space the form leaves between its rows */
    } else {
      line = line || button;
      if (/^(INPUT|BUTTON)$/.test(line.tagName)) line = line.parentElement;   /* nothing renders inside a button */
      if (window.getComputedStyle(line).position === 'static') line.style.position = 'relative';
      wrap.className += ' is-chip';
      wrap.style.cssText = 'position:absolute;left:0;bottom:100%;margin:0 0 .75rem;width:auto;';
      line.insertBefore(wrap, line.firstChild);
    }
    return wrap;
  }
  function revealInPanel(node) {                       /* the box was added inside a scrolling panel (the pricing chat): scroll that panel down so box and button both show */
    for (var p = node.parentElement; p && p !== doc.body; p = p.parentElement) {
      if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(window.getComputedStyle(p).overflowY)) { p.scrollTop = p.scrollHeight; return; }
    }
  }
  function humanSync(form, s) {
    var b = submitButton(form);
    if (!b) return;
    if (hasToken(form)) { s.hadToken = true; if (s.box) s.box.style.display = 'none'; return; }
    if (window.SPFormsOff || s.busy) return;
    if (s.human) {
      if (s.box) s.box.style.display = b.getClientRects().length ? '' : 'none';   /* gone with the form once it is sent */
      if (b.disabled) { b.disabled = false; b.classList.remove('w-form-loading'); }
      if (!s.watch && window.MutationObserver) {       /* Webflow switches the button off again at every failed check: put it back at once, not at the next tick */
        s.watch = new MutationObserver(function () { if (b.disabled && !window.SPFormsOff && !s.busy) b.disabled = false; });   /* writes only on a real change, so it cannot loop */
        s.watch.observe(b, { attributes: true, attributeFilter: ['disabled'] });
      }
      return;
    }
    var need = b.disabled && b.getClientRects().length > 0 && Date.now() - s.touchedAt >= HUMAN_WAIT_MS;
    if (need && !s.box) {
      s.box = humanBox(form, s, b);
      if (s.cfg.humanBefore) revealInPanel(s.box);
    }
    if (s.box) s.box.style.display = need ? '' : 'none';
  }
  function touched(e) {
    var form = e.target && e.target.closest && e.target.closest('form'), s = form && st(form);
    if (!s || s.touchedAt) return;
    s.touchedAt = Date.now();
    if (s.cfg.humanCheck === false || s.cfg.gateSubmit) return;
    if (!form.hasAttribute('data-turnstile-sitekey') || form.hasAttribute('data-wf-no-turnstile')) return;
    setInterval(function () { try { humanSync(form, s); } catch (err) { warn('human check', err); } }, 1000);
  }
  ['focusin', 'pointerdown', 'change'].forEach(function (type) { window.addEventListener(type, touched, true); });

  /* ===== 4. RevenueHero hand-off for clean entries ===== */

  var ownHero = null;
  function getHero(cfg) {
    if (window.hero && typeof window.hero.submit === 'function') return window.hero;   /* created by older page code */
    if (!ownHero && typeof window.RevenueHero === 'function') ownHero = new window.RevenueHero({ routerId: cfg.router });
    return ownHero;
  }
  function ensureRevenueHero() {
    if (typeof window.RevenueHero === 'function' || doc.querySelector('script[src*="revenuehero.io/scheduler"]')) return;
    var sc = doc.createElement('script');
    sc.src = 'https://assets.revenuehero.io/scheduler.min.js';
    doc.head.appendChild(sc);
  }

  doc.addEventListener('submit', function (e) {
    var form = e.target, s = st(form), cfg = s && s.cfg;
    if (!s || !cfg.router) return;
    if (s.verdict !== 'ok') return;
    e.preventDefault();
    e.stopImmediatePropagation();                      /* older page handlers and Webflow's own stay out of it */
    if (s.busy) return;
    s.busy = true;
    var data = {};
    try {
      if (s.hp) s.hp.disabled = true;                  /* the honeypot never leaves the page */
      var fd = new FormData(form);
      fd.forEach(function (value, key) { data[key] = value; });
      push({ event: 'gtm.formSubmit', 'gtm.triggers': '', 'gtm.element': form, 'gtm.elementId': form.id,
        'gtm.elementClasses': form.className, 'gtm.elementUrl': form.action });
      fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: fd, keepalive: true }).catch(function () {});
      showSuccess(form);
    } catch (err) { warn('send', err); }
    var thanks = function () { window.location.href = '/thankyou'; };
    try {
      var hero = getHero(cfg);
      if (!hero) { thanks(); return; }
      var lead = Object.assign({}, data, { email: data[cfg.email] });
      delete lead['fill-ms']; delete lead.turnstile;
      var answered = false;                            /* no answer from RevenueHero in 15 s: on to the thank-you page */
      var slow = setTimeout(function () { if (!answered) { answered = true; thanks(); } }, 15000);
      Promise.resolve(hero.submit(lead)).then(function (session) {
        clearTimeout(slow);
        if (answered) return;
        answered = true;
        if (session) hero.dialog.open(session); else thanks();
      }).catch(function () { clearTimeout(slow); if (!answered) { answered = true; thanks(); } else thanks(); });
    } catch (err) { warn('RevenueHero', err); thanks(); }
  }, true);

  /* ===== 5. Field checks while typing ===== */

  function errorBox(input, id, extra) {
    var box = doc.getElementById(id);
    if (box) return box;
    box = doc.createElement('div');
    box.id = id; box.className = 'field-error';
    box.style.cssText = 'color: #dc3545; font-size: 12px; margin-top: 5px; display: none;';
    box.setAttribute('role', 'alert'); box.setAttribute('aria-live', 'polite');
    var host = input.parentElement;                    /* a field that shares its row with the button gets the message under the row */
    if (host.querySelector('input[type="submit"], button')) host.insertAdjacentElement('afterend', box); else host.appendChild(box);
    if (!extra) input.setAttribute('aria-describedby', id);
    return box;
  }
  /* problem: '' = fine, text = show it, null = empty field (neutral) */
  function paint(input, box, problem, show) {
    var bad = !!problem;
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (!bad) {
      box.textContent = ''; box.style.display = 'none'; input.style.borderColor = '';
      input.classList.remove('invalid');
      input.classList.toggle('valid', problem === '');
    } else if (show) {
      box.textContent = problem; box.style.display = 'block'; input.style.borderColor = '#dc3545';
      input.classList.remove('valid'); input.classList.add('invalid');
    }
  }

  /* An older script on the page (/pricing, /startup-program) checks the e-mail against an older, shorter list, and at every
     keystroke, blur and failed send it clears any message it does not know itself. Until that script is removed, our rules are
     applied right after it, in its own red-text box, so an address only we refuse is never turned away in silence. */
  function topUp(input, cfg) {
    var box = doc.getElementById(cfg.email + '-error'), timer;
    function run(show) {
      var v = input.value.trim();
      if (!v || input.validity.customError) return;    /* empty, or the older script has its own message up */
      var problem = emailProblem(v);
      if (!problem) return;
      input.setCustomValidity(problem);
      input.setAttribute('aria-invalid', 'true');
      if (show && box) { box.textContent = problem; box.style.display = 'block'; input.style.borderColor = '#dc3545'; }
    }
    input.addEventListener('input', function () { run(false); clearTimeout(timer); timer = setTimeout(function () { run(true); }, 800); });
    input.addEventListener('blur', function () { clearTimeout(timer); run(true); });
    input.addEventListener('invalid', function () { run(true); });
  }

  function fieldChecks(form, cfg) {
    var email = el(form, cfg.email);
    if (!email) return;
    /* Older code that does the same job on this page? Then stand back until it is removed. */
    var legacyAtLoad = !!doc.getElementById(cfg.email + '-error');
    function legacy() { return legacyAtLoad || (cfg.legacyMarker && !!doc.getElementById(cfg.legacyMarker)); }
    if (legacyAtLoad) { topUp(email, cfg); return; }

    var checked = [{ input: email, box: errorBox(email, cfg.email + '-error'), test: emailProblem, custom: true }];
    Object.keys(cfg.nameLabels || {}).forEach(function (n) {
      var input = el(form, n);
      if (input) checked.push({ input: input, box: errorBox(input, 'sp-' + n + '-error'), test: function (v) { return nameProblem(v, cfg.nameLabels[n]); } });
    });
    var button = cfg.gateSubmit ? form.querySelector('input[type="submit"], button[type="submit"]') : null;
    var note = cfg.announce ? doc.querySelector(cfg.announce.selector) : null;
    var stoodBack = false, timer;

    function run(c, show) {
      var v = c.input.value.trim();
      var problem = v ? c.test(c.custom ? v.toLowerCase() : v) : null;
      if (c.custom) c.input.setCustomValidity(problem || '');
      paint(c.input, c.box, problem, show);
      return problem;
    }
    function filled(n) { return val(form, n) !== ''; }
    function allValid() {
      return (cfg.required || []).every(function (n) {
        if (n === cfg.email) return filled(n) && !emailProblem(val(form, n));
        if (cfg.nameLabels && cfg.nameLabels[n]) return filled(n) && !nameProblem(val(form, n), cfg.nameLabels[n]);
        if (n === cfg.company) return val(form, n).length >= 2;
        return filled(n);
      });
    }
    function refresh() {
      if (note) note.style.display = (val(form, MAU_FIELD) === cfg.announce.value && (cfg.required || []).every(filled)) ? 'block' : 'none';
      if (!button) return;
      var ok = allValid();
      if (button.disabled !== !ok) button.disabled = !ok;   /* write only on a change: a same-value write would wake the observer below, for ever */
      button.style.opacity = ok ? '1' : '0.5';
      button.style.pointerEvents = ok ? 'auto' : 'none';
      button.style.cursor = ok ? 'pointer' : 'not-allowed';
    }
    function standBack() {                             /* the older script took over: undo our marks once */
      if (stoodBack) return true;
      if (!legacy()) return false;
      stoodBack = true; clearTimeout(timer);
      checked.forEach(function (c) {
        if (c.custom) c.input.setCustomValidity('');
        c.box.textContent = ''; c.box.style.display = 'none';
        c.input.removeAttribute('aria-invalid'); c.input.style.borderColor = ''; c.input.classList.remove('invalid');
      });
      /* a value typed before the older script arrived: have that script look at it now, so its own message shows */
      checked.forEach(function (c) {
        if (c.input.value.trim() && doc.activeElement !== c.input) { try { c.input.dispatchEvent(new Event('blur')); } catch (err) {} }
      });
      return true;
    }
    function find(target) { for (var i = 0; i < checked.length; i++) if (checked[i].input === target) return checked[i]; return null; }

    form.addEventListener('input', function (e) {
      if (standBack()) return;
      var c = find(e.target);
      if (c) {
        run(c, false);
        c.box.style.display = 'none'; c.input.style.borderColor = ''; c.input.classList.remove('invalid');
        clearTimeout(timer);
        timer = setTimeout(function () { checked.forEach(function (x) { if (x.input.value.trim()) run(x, true); }); refresh(); }, 800);
      } else if (cfg.gateSubmit && e.target.name && e.target.type !== 'hidden') {
        e.target.classList.toggle('valid', e.target.name === cfg.company ? e.target.value.trim().length >= 2 : e.target.value.trim() !== '');
        e.target.classList.remove('invalid');
      }
      refresh();
    });
    form.addEventListener('change', function () { if (!standBack()) refresh(); });
    form.addEventListener('focusout', function (e) {
      if (standBack()) return;
      var c = find(e.target);
      if (c) { clearTimeout(timer); run(c, true); }
      refresh();
    });
    email.addEventListener('invalid', function () { if (!standBack()) run(checked[0], true); });

    if (note) note.style.display = 'none';
    refresh();
    /* Webflow switches the button off again whenever Cloudflare's check reports an error (about every 14 seconds for a visitor whose
       check never answers); the fields decide here, so put it right. That also holds while an older script runs the fields: that script
       sets the button only when a field changes, so without this the button stayed off for good, looking clickable (found 22 Dec 2026).
       The older script's own verdict is respected: it marks a form it finds unfinished with pointer-events none. */
    if (button && window.MutationObserver) {
      new MutationObserver(function () {
        if (!standBack()) { refresh(); return; }
        if (button.disabled && button.style.pointerEvents !== 'none' && !window.SPFormsOff && allValid()) button.disabled = false;   /* writes only on a real change, so it cannot loop */
      }).observe(button, { attributes: true, attributeFilter: ['disabled'] });
    }
    /* A tap on the switched-off button lands on the element around it, and nothing told the visitor why (seen 29 Dec 2026).
       Now it marks what is still missing and goes to the first such field, whichever script runs the fields. */
    if (button) {
      var needs = {};
      var unmark = function (e) { var b = needs[e.target.name]; if (b && b.style.display !== 'none') { b.style.display = 'none'; e.target.style.borderColor = ''; } };
      form.addEventListener('input', unmark); form.addEventListener('change', unmark);
      button.parentElement.addEventListener('click', function (e) {
        var r = button.getBoundingClientRect(), old = standBack(), first = null;
        if (!button.disabled || window.SPFormsOff || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
        (cfg.required || []).forEach(function (n) {
          var input = el(form, n), c = find(input), v = input ? input.value.trim() : '', bad;
          if (!input) return;
          if (v && needs[n]) unmark({ target: input });
          if (!v || (n === cfg.company && v.length < 2)) {
            bad = needs[n] = needs[n] || errorBox(input, 'sp-need-' + n, true);
            bad.textContent = 'Please fill in this field'; bad.style.display = 'block'; input.style.borderColor = '#dc3545';
          } else if (c && old) { try { input.dispatchEvent(new Event('blur')); } catch (err) {} bad = input.classList.contains('invalid'); }
          else if (c) bad = run(c, true);
          if (bad && (!first || first.compareDocumentPosition(input) & 2)) first = input;
        });
        if (first) { try { first.scrollIntoView({ block: 'center' }); if (first.tagName !== 'SELECT') first.focus({ preventScroll: true }); } catch (err) {} }
      });
    }
    /* Fields can be filled without any event (Back button, a password manager): look again once the page is shown and a moment later. */
    window.addEventListener('pageshow', function () { if (!standBack()) refresh(); });
    setTimeout(function () { if (!standBack()) refresh(); }, 1200);
  }

  /* The red text under the field is the message; the browser's own pop-up bubble for it is not shown as well. */
  function quietBubble(form, cfg) {
    var input = el(form, cfg.email);
    if (!input) return;
    input.addEventListener('invalid', function (e) {
      if (!input.validity.customError) return;         /* an empty field keeps the browser's own hint */
      var box = emailBox(cfg);
      if (!box) return;                                /* no red text on this form: keep the bubble */
      e.preventDefault();
      box.textContent = input.validationMessage; box.style.display = 'block';
      if (form.querySelector(':invalid') === input) { try { input.focus(); } catch (err) {} }
    });
  }

  /* ===== 6. Conversion value from the MAU answer and the visitor's country ===== */

  var MAU_VALUE = { 'Less than 25k': 75, '25k - 50k': 200, '50k - 100k': 300, '100k - 250k': 400, '250k - 500k': 500, '500k - 1M': 650, 'More than 1M': 800 };
  var COUNTRY_FACTOR = { 'United States': 2, 'United Kingdom': 1.75, Canada: 1.75, Germany: 1.5, France: 1.5, Israel: 1.5, Italy: 1.5,
    Netherlands: 1.5, 'The Netherlands': 1.5, Australia: 1.5, Spain: 1.5, Poland: 1.5, Sweden: 1.5, Denmark: 1.5, Norway: 1.5,
    'Türkiye': 1.25, 'Saudi Arabia': 1.25, 'United Arab Emirates': 1.25, Brazil: 1.25, Mexico: 1.25, India: 0.5, Malaysia: 0.5, Indonesia: 0.5 };
  var geo = null;
  function country() {
    if (!geo) {
      geo = fetch('https://get.geojs.io/v1/ip/geo.json')
        .then(function (r) { if (!r.ok) throw new Error('geo ' + r.status); return r.json(); })
        .then(function (d) { return (d && d.country) || 'Unknown'; })
        .catch(function (err) { geo = null; throw err; });
    }
    return geo;
  }
  function conversionValue(form) {
    function fillCountry(c) { var f = el(form, 'country-geolocated'); if (f) f.value = c; return c; }
    function answer() {
      var f = form.querySelector('select[name="' + MAU_FIELD + '"]');
      if (f) return f.selectedIndex >= 0 ? f.options[f.selectedIndex].text : '';
      f = form.querySelector('input[name="' + MAU_FIELD + '"]:checked');
      return f ? f.value : '';
    }
    function update() {
      var base = MAU_VALUE[answer()];
      if (!base) return;
      var mark = (window.dataLayer = window.dataLayer || []).length;
      var done = function (value) {
        var f = el(form, 'conversion-value'); if (f) f.value = value;
        setTimeout(function () {                       /* an older script on the page may already have reported it */
          for (var i = mark; i < window.dataLayer.length; i++) if (window.dataLayer[i] && window.dataLayer[i].event === 'mau_size_selection') return;
          push({ event: 'mau_size_selection', mau_size_value: value });
        }, 300);
      };
      country().then(function (c) { fillCountry(c); done(Math.round(base * (COUNTRY_FACTOR[c] || 1))); }).catch(function () { done(base); });
    }
    country().then(fillCountry).catch(function () {});
    /* capture phase: we look first, so an older script's report made in the same moment is seen and not repeated */
    form.addEventListener('change', function (e) { if (e.target && e.target.name === MAU_FIELD) update(); }, true);
    update();
  }

  /* ===== 7. Start ===== */

  /* Note a token from the moment the page is open, not only once the form is touched. Cloudflare renews an expired token and the
     field is empty for a few seconds while it does; a visitor who sends in that gap had a token and must not read as "never had one". */
  function seeToken(form, s) {
    var watch = setInterval(function () { if (hasToken(form)) { s.hadToken = true; clearInterval(watch); } }, 1000);
  }

  function setup(form, s) {
    var cfg = s.cfg;
    if (form.hasAttribute('data-turnstile-sitekey')) { try { seeToken(form, s); } catch (err) { warn('token watch', err); } }
    if (cfg.business) {
      try { fieldChecks(form, cfg); } catch (err) { warn('field checks', err); }
      try { quietBubble(form, cfg); } catch (err) { warn('bubble', err); }
    }
    if (cfg.conversionValue) { try { conversionValue(form); } catch (err) { warn('conversion value', err); } }
    if (cfg.router) {
      if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', ensureRevenueHero); else ensureRevenueHero();
    }
  }
  doc.querySelectorAll('form').forEach(function (form) {
    try { var s = st(form); if (s) setup(form, s); } catch (err) { warn('setup ' + (form.id || ''), err); }
  });

  api.forms = FORMS; api.defaults = DEFAULTS;
  api.settings = function (form) { var s = st(form); return s ? s.cfg : null; };   /* what forms.js makes of a form, for checking */
  window.SPForms = api;
})();
