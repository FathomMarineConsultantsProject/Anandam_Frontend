/** Permit practitioners to open Marketplace > Invite, without changing their normal default route.
 * Works with both original MarketplaceRoleEntry and the earlier Experiences exception.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(process.cwd(), 'src', 'App.jsx');
try {
  const input = fs.readFileSync(file,'utf8');
  const start = input.indexOf('function MarketplaceRoleEntry()');
  const end = input.indexOf('function AppRoutes()', start);
  if (start < 0 || end < start || end-start > 5000) throw new Error('MarketplaceRoleEntry anchor not found. Please send your current App.jsx.');
  const before = input.slice(start,end);
  const add = '&& new URLSearchParams(window.location.search).get("tab") !== "invite"';
  if (before.includes(add)) { console.log('Marketplace Invite access already permitted.'); process.exit(0); }
  const role = /user\?\.role\s*===\s*"PRACTITIONER"/;
  if (!role.test(before) || !before.includes('<MarketplaceHubPage')) throw new Error('Unexpected marketplace role guard. No files changed.');
  const updated = before.replace(role, match => `${match} ${add}`);
  fs.writeFileSync(`${file}.pre-invite.bak`,input);
  fs.writeFileSync(file,input.slice(0,start)+updated+input.slice(end));
  console.log('App.jsx practitioner Invite exception added. Other routes preserved; backup created.');
} catch(e) { console.error('Invite role patch stopped:', e.message); process.exitCode=1; }
