#!/usr/bin/env node
/* Builds forms.js from forms.src.js and blocked-domains.txt.
     node forms/build.js           writes forms/forms.js
     node forms/build.js --check   changes nothing; fails if forms.js is not what the sources give (used in CI) */
'use strict';
const fs = require('fs');
const path = require('path');

const at = (name) => path.join(__dirname, name);
const src = fs.readFileSync(at('forms.src.js'), 'utf8');
const domains = fs.readFileSync(at('blocked-domains.txt'), 'utf8').split(/\s+/).filter(Boolean);

const bad = domains.filter((d) => !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d));
const twice = domains.filter((d, i) => domains.indexOf(d) !== i);
if (bad.length || twice.length) {
  if (bad.length) console.error('blocked-domains.txt: not a lower-case domain: ' + bad.join(', '));
  if (twice.length) console.error('blocked-domains.txt: listed twice: ' + twice.join(', '));
  process.exit(1);
}
if (src.split("'@BLOCKED@'").length !== 2) {
  console.error("forms.src.js: expected the placeholder '@BLOCKED@' exactly once");
  process.exit(1);
}

const out = src.replace('@BLOCKED@', domains.join(' '));

if (process.argv.includes('--check')) {
  const have = fs.existsSync(at('forms.js')) ? fs.readFileSync(at('forms.js'), 'utf8') : '';
  if (have !== out) {
    console.error('forms/forms.js is out of date: run "node forms/build.js" and commit the result.');
    process.exit(1);
  }
  console.log('forms.js matches its sources (' + domains.length + ' blocked domains).');
} else {
  fs.writeFileSync(at('forms.js'), out);
  console.log('Wrote forms/forms.js (' + out.length + ' characters, ' + domains.length + ' blocked domains).');
}
