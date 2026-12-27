import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';

async function readLocale(path: string): Promise<Record<string, { message: string }>> {
  return JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8')) as Record<
    string,
    { message: string }
  >;
}

describe('locales', () => {
  it('has the same keys in English and Simplified Chinese', async () => {
    const en = await readLocale('../src/_locales/en/messages.json');
    const zh = await readLocale('../src/_locales/zh_CN/messages.json');
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const [key, value] of Object.entries(en)) {
      expect(value.message.length, `${key} should not be empty`).toBeGreaterThan(0);
      expect(zh[key]?.message.length, `${key} should not be empty in zh_CN`).toBeGreaterThan(0);
    }
  });

  it('has the manifest strings', async () => {
    const en = await readLocale('../src/_locales/en/messages.json');
    expect(en.extName!.message).toBe('SlopSieve');
    expect(en.extDescription!.message.length).toBeGreaterThan(30);
    expect(en.actionTitle!.message.length).toBeGreaterThan(5);
  });
});
