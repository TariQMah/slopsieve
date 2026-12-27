import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const errors = [];

const communityPath = path.join(root, 'lists', 'community.json');
let community;
try {
  community = JSON.parse(await readFile(communityPath, 'utf8'));
} catch (error) {
  console.error(`Could not parse lists/community.json: ${error.message}`);
  process.exit(1);
}

const hostRe = /^(?=.{1,253}$)(?:[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;
const channelIdRe = /^UC[\w-]{22}$/;
const handleRe = /^@[\w.-]{2,100}$/;
const seen = new Set();
const entries = Array.isArray(community.entries) ? community.entries : [];

if (typeof community.license !== 'string' || !community.license) errors.push('community: missing license');
if (!Array.isArray(community.entries)) errors.push('community: entries must be an array');

for (const [index, entry] of entries.entries()) {
  const label = `community entry #${index + 1}`;
  if (!entry || typeof entry !== 'object') {
    errors.push(`${label}: not an object`);
    continue;
  }
  const isChannel = entry.type === 'youtube-channel';
  if (isChannel) {
    const idOk = typeof entry.channelId === 'string' && channelIdRe.test(entry.channelId);
    const handleOk = typeof entry.handle === 'string' && handleRe.test(entry.handle.toLowerCase());
    if (!idOk && !handleOk) errors.push(`${label}: channel needs a valid channelId or handle`);
    const key = `yt:${entry.channelId || entry.handle}`;
    if (seen.has(key)) errors.push(`${label}: duplicate ${key}`);
    seen.add(key);
  } else {
    const pattern = String(entry.pattern || '');
    const [hostPart] = pattern.split('/');
    if (!hostRe.test(hostPart.toLowerCase().replace(/^www\./, ''))) {
      errors.push(`${label}: invalid domain pattern "${pattern}"`);
    }
    const key = `domain:${pattern.toLowerCase()}`;
    if (seen.has(key)) errors.push(`${label}: duplicate ${key}`);
    seen.add(key);
  }
  if (typeof entry.reason !== 'string' || entry.reason.trim().length < 4) {
    errors.push(`${label}: missing reason`);
  }
  if (!Array.isArray(entry.evidence) || entry.evidence.length === 0) {
    errors.push(`${label}: missing public evidence (required for community entries)`);
  } else {
    for (const evidence of entry.evidence) {
      try {
        const url = new URL(evidence);
        if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('not http');
      } catch {
        errors.push(`${label}: invalid evidence URL "${evidence}"`);
      }
    }
  }
}

// Locale parity + used-key sanity check.
const en = JSON.parse(await readFile(path.join(root, 'src', '_locales', 'en', 'messages.json'), 'utf8'));
const zh = JSON.parse(await readFile(path.join(root, 'src', '_locales', 'zh_CN', 'messages.json'), 'utf8'));
const enKeys = Object.keys(en);
const zhKeys = Object.keys(zh);
for (const key of enKeys) if (!zh[key]) errors.push(`locale: zh_CN is missing "${key}"`);
for (const key of zhKeys) if (!en[key]) errors.push(`locale: en is missing "${key}"`);

import { readdir } from 'node:fs/promises';
async function filesIn(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await filesIn(full)));
    else out.push(full);
  }
  return out;
}
const srcFiles = await filesIn(path.join(root, 'src'));
const usedKeys = new Set();
for (const file of srcFiles) {
  if (!/\.(html|ts)$/.test(file)) continue;
  const text = await readFile(file, 'utf8');
  for (const match of text.matchAll(/data-i18n(?:-title|-placeholder|-aria-label)?="([^"]+)"/g)) {
    usedKeys.add(match[1]);
  }
  for (const match of text.matchAll(/\bt\('([^']+)'/g)) usedKeys.add(match[1]);
  for (const match of text.matchAll(/\bcountText\('([^']+)',\s*'([^']+)'/g)) {
    usedKeys.add(match[1]);
    usedKeys.add(match[2]);
  }
}
for (const key of usedKeys) {
  if (!en[key]) errors.push(`locale: used key "${key}" is missing from en/messages.json`);
}

if (errors.length) {
  console.error('List/locale validation failed:\n' + errors.map((error) => `  - ${error}`).join('\n'));
  process.exit(1);
}
console.log(`Lists OK: ${entries.length} community entries; locales OK: ${enKeys.length} keys.`);
