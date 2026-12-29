# Website forms: shared form code and spam guard

One block of code for every form on social.plus that posts to Basin. It holds the e-mail rules, the field checks, the spam guard, the RevenueHero hand-off and the conversion value. This folder is the master copy.

Live version: **1.4.7** (on www.social.plus since 29 December 2026). To see which version a page runs, type `SPForms.version` in the browser console.

## Where it runs

`forms.js` is pasted into Webflow: Site settings > Custom code > Footer code, in the `<script>` block marked "social.plus forms.js". It loads on every page. Nothing loads from GitHub at run time, so a change here does nothing until it is pasted into Webflow and the site is published.

## Files

| File | What it is |
|---|---|
| `forms.src.js` | The source. Edit this one. |
| `blocked-domains.txt` | Free-mail, placeholder and throwaway e-mail domains, one list for all forms. |
| `forms.js` | The built file that goes into Webflow. Never edit it by hand. |
| `build.js` | Builds `forms.js` from the two files above. |
| `test/rules.test.js` | Tests for the rules: e-mail domains, names, mash typing and verdicts. |
| `slater/TalkToSales.js` | Master copy of the Slater file for the Talk to Sales pages. It shows the red text and switches the button on. |
| `slater/Demo_Gated.js` | Master copy of the Slater file for the demo pop-up. |

Both Slater files ask `window.SPForms` for the e-mail verdict. They hold no domain list of their own.

## What the guard does

- **Business e-mail only**, on the forms that ask for it: a free-mail or throwaway address gets red text under the field and cannot be sent. Domains are matched whole, so `acme.com` is not blocked by `me.com`. From v1.4.6 the ending of an address must be letters only, as every real one is: `gmail.com1` or `gmail.c0m` gets the "valid email address format" text instead of slipping past the free-mail list.
- **Spam signs**: a filled trap field, a form sent within 2 seconds, or a mash-typed name, company or e-mail name. The entry is still sent to Basin, marked with `spam-reason` and `_gotcha`, so Basin files it under Spam. On Talk to Sales and /pricing it does not go to RevenueHero.
- **Nothing is thrown away.** A real lead that was flagged by mistake sits in Basin's Spam folder. Moving it to the Inbox starts the normal follow-up.
- **Flagged entries** also carry `fill-ms` and `turnstile`, which show how the form was filled in. Clean entries do not: one real lead that carried them was filed under Spam by Basin's own filter. Later clean entries with the same fields reached the Inbox, so the fields are not a proven cause; leaving them off keeps clean entries plain. On the page, `SPForms.last` holds the last reading, for checking.
- **A tap on the greyed-out Submit** (Talk to Sales and the /vs/ pages, from v1.4.5): the button there stays off until every field is valid, and a tap on it used to do nothing. Now it puts "Please fill in this field" in red under each empty required field and goes to the first one. With a refused e-mail it goes to the e-mail field and its red text. The hint goes away when the visitor types in the field. From v1.4.7 the hint no longer pushes the field's label down: it sits outside the field's box and its room is kept by a transparent border.
- **When Cloudflare's check gives no answer** (VPN, filtered network, blocked script), Webflow keeps the submit button off. On most forms a line "I'm not a robot" then appears above the button, and ticking it switches the button on. On Talk to Sales and the /vs/ pages the button is on whenever all fields are valid. With the kill switch below, neither applies.

## How to change it

1. Edit `forms.src.js` or `blocked-domains.txt`. For a code change, raise `VERSION` at the top of `forms.src.js` and the version in the first line of the file.
2. Build: `node forms/build.js`
3. Test: `node forms/test/rules.test.js`
4. Open a pull request. CI runs the build check and the tests.
5. In Webflow, replace the contents of the "social.plus forms.js" `<script>` block in the footer code with the new `forms.js`.
6. Publish to the staging domain only and test the forms there. Then publish to the live domains.

To try a change on staging before it runs on the live site, add this line as the first line of section 2 of the file, and take it out again before go-live:

```js
if (!/(^|\.)webflow\.io$/.test(location.hostname)) return;
```

The file is plain ES2017 on purpose: a syntax error switches the whole block off.

For a change to a Slater file: edit the copy here, paste it into the file in Slater, save to staging, test, then save to production.

## Switching it off

Add `<script>window.SPFormsOff = true</script>` to the site's head code and publish. The forms then work without the guard. The older submit code that is still on the Talk to Sales, /vs/ and /pricing pages takes over the RevenueHero hand-off in that case.

## Rules for this folder

This repo is public. Never commit form entries, lead names, e-mail addresses of real people or exports from Basin, Make, RevenueHero or Salesforce. Test data must be made up.
