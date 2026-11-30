/**
 * Minimal one-time patch of the EXISTING src/App.jsx.
 * Existing practitioner default redirect stays intact; only a direct visit to
 * /marketplace?tab=experiences is allowed to reach the shared MarketplaceHub.
 * Requires no new packages and does not replace the user's App.jsx.
 * Run once from frontend root:
 *   node .\enable-experiences-for-practitioners.cjs
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(process.cwd(), 'src', 'App.jsx');
if (!fs.existsSync(file)) throw new Error('Run this command from the anandam-frontend folder.');
const input = fs.readFileSync(file, 'utf8');
const start = input.indexOf('function MarketplaceRoleEntry()');
if (start < 0) throw new Error('MarketplaceRoleEntry() not found. No changes made; send your current App.jsx for a compatible patch.');
const end = input.indexOf('function AppRoutes()', start);
if (end < 0 || end - start > 4000) throw new Error('Unexpected App.jsx layout. No changes made.');
const before = input.slice(start,end);
const added = '&& new URLSearchParams(window.location.search).get("tab") !== "experiences"';
if (before.includes(added)) { console.log('Experience role exception is already applied.'); process.exit(0); }
if (!before.includes('<MarketplaceHubPage')) throw new Error('MarketplaceRoleEntry does not render MarketplaceHubPage. No changes made.');
const needle = /user\?\.role\s*===\s*"PRACTITIONER"/;
if (!needle.test(before)) throw new Error('Practitioner redirect condition not found. No changes made.');
const updated = before.replace(needle, match => `${match} ${added}`);
if (updated === before) throw new Error('No change made.');
fs.writeFileSync(file, input.slice(0,start)+updated+input.slice(end));
console.log('Success: only MarketplaceRoleEntry practitioner condition updated. No other routes modified.');
