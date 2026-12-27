import { build } from 'esbuild';
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { buildManifest } from './manifest.mjs';

const root = path.resolve(import.meta.dirname, '..');
const dev = process.argv.includes('--dev');
const config = JSON.parse(await readFile(path.join(root, 'config.json'), 'utf8'));
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const version = pkg.version;
const distRoot = path.join(root, 'dist');

const entries = {
  background: 'src/background/index.ts',
  'content-search': 'src/content/search.ts',
  'content-youtube': 'src/content/youtube.ts',
  popup: 'src/popup/popup.ts',
  options: 'src/options/options.ts',
  welcome: 'src/welcome/welcome.ts',
};

const filesToCopy = [
  ['src/popup/popup.html', 'popup.html'],
  ['src/popup/popup.css', 'popup.css'],
  ['src/options/options.html', 'options.html'],
  ['src/options/options.css', 'options.css'],
  ['src/welcome/welcome.html', 'welcome.html'],
  ['src/welcome/welcome.css', 'welcome.css'],
  ['src/styles/ui.css', 'ui.css'],
  ['src/content/content.css', 'content.css'],
  ['lists/community.json', 'lists/community.json'],
];

const dirsToCopy = [
  ['src/_locales', '_locales'],
  ['assets/icons', 'icons'],
];

async function copyStatic(outdir) {
  for (const [from, to] of filesToCopy) {
    const dest = path.join(outdir, to);
    await mkdir(path.dirname(dest), { recursive: true });
    await cp(path.join(root, from), dest);
  }
  for (const [from, to] of dirsToCopy) {
    const dest = path.join(outdir, to);
    await mkdir(path.dirname(dest), { recursive: true });
    await cp(path.join(root, from), dest, { recursive: true });
  }
}

async function directorySize(dir) {
  let total = 0;
  const entries = await (await import('node:fs/promises')).readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += await directorySize(full);
    else total += (await stat(full)).size;
  }
  return total;
}

await rm(distRoot, { recursive: true, force: true });

const targets = ['chrome', 'firefox'];
for (const target of targets) {
  const outdir = path.join(distRoot, target);
  await mkdir(outdir, { recursive: true });

  await build({
    entryPoints: Object.fromEntries(
      Object.entries(entries).map(([name, file]) => [name, path.join(root, file)]),
    ),
    outdir,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: target === 'chrome' ? ['chrome114'] : ['firefox115'],
    entryNames: '[name]',
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    legalComments: 'none',
    logLevel: 'info',
    define: {
      __REPO__: JSON.stringify(config.repo),
      __VERSION__: JSON.stringify(version),
      __HOMEPAGE__: JSON.stringify(config.homepage),
      'process.env.NODE_ENV': JSON.stringify(dev ? 'development' : 'production'),
    },
    loader: { '.json': 'json' },
  });

  await copyStatic(outdir);
  const manifest = buildManifest(target, version);
  await writeFile(path.join(outdir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
}

const chromeSize = await directorySize(path.join(distRoot, 'chrome'));
const firefoxSize = await directorySize(path.join(distRoot, 'firefox'));
console.log(`\nBuilt SlopSieve ${version} → dist/chrome (${(chromeSize / 1024).toFixed(0)} KB), dist/firefox (${(firefoxSize / 1024).toFixed(0)} KB)`);
