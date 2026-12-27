import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { zipSync, strToU8 } from 'fflate';

const root = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const version = pkg.version;

async function collect(dir, prefix = '') {
  const files = {};
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) Object.assign(files, await collect(full, rel));
    else files[rel] = new Uint8Array(await readFile(full));
  }
  return files;
}

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

const targets = ['chrome', 'firefox'];
const checksumLines = [];
for (const target of targets) {
  const dir = path.join(root, 'dist', target);
  if (!(await exists(path.join(dir, 'manifest.json')))) {
    console.error(`Missing dist/${target}/manifest.json — run "npm run build" first.`);
    process.exit(1);
  }
  const files = await collect(dir);
  const zipped = zipSync(files, { level: 9 });
  const name = `slopsieve-${version}-${target}.zip`;
  const out = path.join(root, 'dist', name);
  await writeFile(out, zipped);
  const digest = createHash('sha256').update(zipped).digest('hex');
  checksumLines.push(`${digest}  ${name}`);
  console.log(`packaged dist/${name} (${(zipped.length / 1024).toFixed(0)} KB, ${Object.keys(files).length} files)`);
}

await mkdir(path.join(root, 'dist'), { recursive: true });
await writeFile(path.join(root, 'dist', 'SHA256SUMS.txt'), checksumLines.join('\n') + '\n');
console.log('wrote dist/SHA256SUMS.txt');
