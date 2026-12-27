import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const configPath = path.join(root, 'config.json');
const config = JSON.parse(await readFile(configPath, 'utf8'));

const args = process.argv.slice(2);
const options = {
  repo: 'repo',
  homepage: 'homepage',
  'chrome-store': 'chromeStore',
  'edge-store': 'edgeStore',
  'firefox-addons': 'firefoxAddons',
  'support-email': 'supportEmail',
};

let changed = 0;
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (!arg?.startsWith('--')) continue;
  const key = arg.slice(2);
  const value = args[i + 1];
  if (!(key in options) || value === undefined) {
    console.error(`Unknown option: ${arg}`);
    process.exit(1);
  }
  if (key === 'repo' && !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)) {
    console.error('--repo must look like "owner/name"');
    process.exit(1);
  }
  config[options[key]] = value;
  changed++;
  i++;
}
if (!changed) {
  console.log('Usage: npm run configure -- --repo owner/name [--homepage URL] [--chrome-store URL] [--edge-store URL] [--firefox-addons URL]');
  process.exit(0);
}
await writeFile(configPath, JSON.stringify(config, null, 2) + '\n');
console.log('Updated config.json. Rebuild with "npm run build".');
