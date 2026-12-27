import { mkdir, readFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const svgPath = path.join(root, 'assets', 'brand', 'mark.svg');
const outDir = path.join(root, 'assets', 'icons');
await mkdir(outDir, { recursive: true });
const svg = await readFile(svgPath);
for (const size of [16, 32, 48, 128]) {
  const out = path.join(outDir, `icon-${size}.png`);
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(out);
  console.log('wrote', path.relative(root, out));
}
await copyFile(svgPath, path.join(outDir, 'icon.svg'));
console.log('wrote assets/icons/icon.svg');
