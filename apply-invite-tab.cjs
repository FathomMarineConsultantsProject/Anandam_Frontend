/** Idempotently wire Invite tab into the CURRENT MarketplaceHubPage.jsx.
 * Does not overwrite Care, Families, Children, Experience or Programmes implementations.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(process.cwd(), 'src/pages/MarketplaceHubPage.jsx');
try {
  let s = fs.readFileSync(file, 'utf8');
  if (!s.includes('MarketplaceInvitePage')) {
    const anchor = 'import MarketplaceExperiencesPage from "./MarketplaceExperiencesPage";';
    if (!s.includes(anchor)) throw new Error('Marketplace Hub import anchor missing. Please send your current MarketplaceHubPage.jsx for a targeted edit.');
    s = s.replace(anchor, `${anchor}\nimport MarketplaceInvitePage from "./MarketplaceInvitePage";`);
  }
  if (!s.includes('["invite", "Invite"]')) {
    const re = /\["community",\s*"Community"\],/;
    if (!re.test(s)) throw new Error('Marketplace tabs anchor missing. No changes made.');
    s = s.replace(re, match => `${match}\n  ["invite", "Invite"],`);
  }
  if (!s.includes('tab === "invite" ?')) {
    const anchor = `) : tab === "experiences" ? (\n        <MarketplaceExperiencesPage embedded />\n      ) : (`;
    if (!s.includes(anchor)) throw new Error('Marketplace body anchor missing. No changes made.');
    s = s.replace(anchor, `) : tab === "experiences" ? (\n        <MarketplaceExperiencesPage embedded />\n      ) : tab === "invite" ? (\n        <MarketplaceInvitePage />\n      ) : (`);
  }
  const old = fs.readFileSync(file, 'utf8');
  if (s !== old) { fs.writeFileSync(`${file}.pre-invite.bak`, old); fs.writeFileSync(file, s); console.log('Updated MarketplaceHubPage.jsx; backup preserved.'); }
  else console.log('Invite tab is already integrated.');
} catch (e) { console.error('Safe integration stopped:', e.message); process.exitCode=1; }
