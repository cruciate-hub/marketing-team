const a = require('../forms.js'); let fail = 0;
const eq = (got, exp, label) => { if (got !== exp) { fail++; console.log('FAIL', label, 'got', got, 'expected', exp); } };
// e-mail domains: allowed
['acme.com','some.com','home.com','welcome.com','awesome.com','frame.io','google.com','livenation.com','mailbox.org','yahoo-inc.com','social.plus','ttb.co.th','scb.co.th','fpt.com.vn','mbb.com.vn','mhlw.go.jp','bbc.co.uk','empresa.com.br','msn-tech.de','time.com','name.com','game.co','outlookindia.com','hotmailbox.io','live.io','live.me','live.tv','msn.io','outlook.ai']
  .forEach(d => eq(a.emailProblem('jane@' + d), '', 'allowed ' + d));
// e-mail domains: blocked
['me.com','gmail.com','live.com','x.mailinator.com','googlemail.com','yahoo.co.uk','yahoo.co.th','yahoo.com.my','yahoo.co.kr','hotmail.co.jp','hotmail.co.th','outlook.co.id','outlook.com.vn','live.com.sg','live.com.ph','gmail.co','icloud.com','proton.me','mail.ru','qq.com','yopmail.com','GMAIL.COM','rocketmail.com','live.se','live.co.uk','live.jp','outlook.jp','hotmail.io','gmail.io','live.co']
  .forEach(d => eq(a.emailProblem('jane@' + d), 'Please use a valid business email address', 'blocked ' + d));
eq(a.emailProblem('jane'), 'Please enter a valid email address format', 'no @');
eq(a.emailProblem('jane@acme'), 'Please enter a complete email address with domain', 'no dot');
eq(a.emailProblem('acme@.com'), 'Please enter a valid email address format', 'acme@.com');
eq(a.emailProblem(''), '', 'empty');
/* The ending of an address is letters only (or an xn-- ending for non-Latin ones). */
['gmail.com1', 'hotmail.com2', 'gmail.c0m', 'acme.c', 'acme.123', '192.168.1.1', 'acme.com-', 'acme.co1.uk1']
  .forEach(d => eq(a.emailProblem('jane@' + d), 'Please enter a valid email address format', 'bad ending ' + d));
['acme.io', 'acme.co.uk', 'acme.technology', '3m.com', 'a1.acme.com', 'acme123.dev', 'mail.4sight.ai', 'firma.xn--p1ai', 'ACME.COM', 'acme.museum']
  .forEach(d => eq(a.emailProblem('jane@' + d), '', 'good ending ' + d));
// names
['Somchai','O\'Brien','Jean-Luc','van der Berg','Nguyễn Thị','Björn','山田 太郎','Ma. Cristina','محمد'].forEach(n => eq(a.nameProblem(n, 'first name'), '', 'name ok ' + n));
['J0hn','<script>','john@x'].forEach(n => eq(a.nameProblem(n, 'first name'), 'Please enter a valid first name', 'name bad ' + n));
// mash rule: the wave pattern must be caught
['NKRCzLljqDDPooWOpRtMvs','noBwNsABnKsinxBSd','JkUAzmyBuBThGejlqWLDME','nXEsDEXsgsgpRxbF','IjSinkJqHOTczfQQ','LopqzLFUEkFaouDjOPBmjhh','nkrczlljqddpoowoprtmvs','xkqzpwjvh'].forEach(n => eq(a.mashed(n, true), true, 'must catch ' + n));
['SoftBankVisionFund','LeBlancDeVries','MacArthurMcGregor','PeterVanDerBerg','HSBCTHBKK','KBTGMKTG','Angstschweiss','Deutschschweiz','Borschtsch','Przybylski','Brzeczyszczykiewicz','Strnad','Llwyd','Hirschsprung','McDonald','DeShawn','VanDerBerg'].forEach(n => eq(a.mashed(n, true), false, 'real name ' + n));
['TikTokShopTH','McDonaldsDeutschlandLLC','LinkedInTalentSolutionsAPAC','BankOfAmericaMerrillLynch'].forEach(n => eq(a.mashed(n, false), false, 'company ' + n));
// verdicts
const cfg = { minFillMs: 2000, turnstile: 'tag' }, base = { honeypot: '', gotcha: '', gender: '', fillMs: 9000, names: ['Jane', 'Doe'], company: 'Acme', email: 'jane@acme.com', turnstile: 'ok' };
const J = (o, c) => { const v = a.judge(Object.assign({}, base, o), c || cfg); return v.type + (v.reason ? ':' + v.reason : ''); };
eq(J({}), 'ok', 'clean'); eq(J({ honeypot: 'x' }), 'spam:honeypot', 'honeypot'); eq(J({ gotcha: 'x' }), 'spam:honeypot', '_gotcha');
eq(J({ fillMs: 1999 }), 'spam:too-fast', 'too fast'); eq(J({ fillMs: 2000 }), 'ok', '2 s exactly'); eq(J({ fillMs: null }), 'ok', 'no clock');
eq(J({ names: ['noBwNsABnKsinxBSd', 'Doe'] }), 'spam:mashed', 'mashed name'); eq(J({ email: 'xkqzpwjvhtr@acme.com' }), 'spam:mashed', 'mashed local part');
eq(J({ email: 'jane@gmail.com' }), 'fix:email', 'free mail'); eq(J({ turnstile: 'absent' }), 'ok', 'turnstile tag only');
eq(J({ turnstile: 'absent' }, { minFillMs: 2000, turnstile: 'flag' }), 'spam:turnstile', 'turnstile flag'); eq(J({ turnstile: 'empty' }, { minFillMs: 2000, turnstile: 'flag' }), 'spam:turnstile', 'turnstile empty flag');
eq(J({ names: ['', ''], company: '' }), 'ok', 'pricing before names are derived');
eq(J({ turnstile: 'manual' }, { minFillMs: 2000, turnstile: 'flag' }), 'ok', 'ticked our box, no token'); eq(J({ turnstile: 'manual', names: ['noBwNsABnKsinxBSd', 'Doe'] }, { minFillMs: 2000, turnstile: 'flag' }), 'spam:mashed', 'ticked box does not excuse a mashed name');
['expired', 'off', 'unloaded', 'manual-script'].forEach(st => eq(J({ turnstile: st }, { minFillMs: 2000, turnstile: 'flag' }), 'ok', 'flag form lets ' + st + ' through'));
['O\u2019Brien', 'D\u02BCAngelo', "'t Hart"].forEach(n => eq(a.nameProblem(n, 'last name'), '', 'apostrophe name ok ' + n));
const any = { minFillMs: 2000, turnstile: 'tag', business: false };
eq(J({ email: 'jane@gmail.com' }, any), 'ok', 'newsletter takes free mail'); eq(J({ email: 'xkqzpwjvhtr@gmail.com' }, any), 'spam:mashed', 'newsletter mash'); eq(J({ honeypot: 'x' }, any), 'spam:honeypot', 'newsletter honeypot'); eq(J({ names: [], company: '', email: 'jane@acme.com' }, any), 'ok', 'e-mail only form');
console.log(fail ? fail + ' FAILED' : 'rules.test.js: all passed');
process.exit(fail ? 1 : 0);
