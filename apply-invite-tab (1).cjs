/**
 * Add the Invite tab to YOUR CURRENT MarketplaceHubPage.jsx without replacing
 * the rest of the marketplace. Safe to run twice. Creates a backup on change.
 * Run from the frontend project root: node .\apply-invite-tab.cjs
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(process.cwd(), 'src', 'pages', 'MarketplaceHubPage.jsx');

function makeChanges(input) {
  let next = input;

  // 1: Import the already-installed Invite page.
  if (!/import\s+MarketplaceInvitePage\s+from\s*['"]\.\/MarketplaceInvitePage['"]/.test(next)) {
    const importAnchor = /import\s+MarketplaceExperiencesPage\s+from\s*(['"])\.\/MarketplaceExperiencesPage\1\s*;/;
    if (!importAnchor.test(next)) throw new Error('Experience import anchor not found. No changes made.');
    next = next.replace(importAnchor, '$&\nimport MarketplaceInvitePage from "./MarketplaceInvitePage";');
  }

  // 2: Put Invite beside other Marketplace tabs.
  const tabsAnchor = /\bconst\s+TABS\s*=\s*\[/;
  const startMatch = tabsAnchor.exec(next);
  if (!startMatch) throw new Error('TABS array not found. No changes made.');
  const start = startMatch.index + startMatch[0].length;
  const end = next.indexOf('];', start);
  if (end < start) throw new Error('TABS closing bracket not found. No changes made.');
  let tabs = next.slice(start,end);
  if (!/\[\s*['"]invite['"]\s*,/.test(tabs)) {
    const community = /\[\s*['"]community['"]\s*,\s*['"]Community['"]\s*\]\s*,?/;
    if (community.test(tabs)) {
      tabs = tabs.replace(community, match => `${match.endsWith(',') ? match : match + ','}\n  ["invite", "Invite"],`);
    } else {
      tabs += '\n  ["invite", "Invite"],\n';
    }
    next = next.slice(0,start) + tabs + next.slice(end);
  }

  // 3: Route tab content to existing Invite page. Preserve all other branch logic.
  if (!/tab\s*===\s*['"]invite['"]\s*\?\s*\(\s*<MarketplaceInvitePage\s*\/>/.test(next)) {
    const experiencesBranch = /\)\s*:\s*tab\s*===\s*['"]experiences['"]\s*\?\s*\(\s*<MarketplaceExperiencesPage\s+embedded\s*\/>\s*\)/;
    const match = experiencesBranch.exec(next);
    if (!match) throw new Error('Experience tab body anchor not found. No changes made.');
    const after = match.index + match[0].length;
    next = next.slice(0,after) + ' : tab === "invite" ? (\n        <MarketplaceInvitePage />\n      )' + next.slice(after);
  }
  if (!next.includes('["invite", "Invite"]') && !/\[\s*'invite'\s*,\s*'Invite'\s*\]/.test(next)) throw new Error('Invite tab not verified.');
  if (!/tab\s*===\s*['"]invite['"]\s*\?/.test(next)) throw new Error('Invite page branch not verified.');
  return next;
}

try {
  const old = fs.readFileSync(file, 'utf8');
  const updated = makeChanges(old);
  if (updated === old) {
    console.log('OK: Invite tab is already connected. No changes made.');
  } else {
    const backup = `${file}.pre-invite-tab.bak`;
    if (!fs.existsSync(backup)) fs.writeFileSync(backup,old);
    fs.writeFileSync(file,updated);
    console.log('SUCCESS: Invite tab added to current MarketplaceHubPage.jsx');
    console.log('Backup:',backup);
  }
} catch(error) {
  console.error('Invite tab integration stopped safely:',error.message);
  process.exitCode = 1;
}
