import { describe, expect, it } from 'vitest';
import { detectFormat, parseList } from '../src/lib/lists';

describe('list parsing', () => {
  it('parses uBlacklist subscriptions with frontmatter and path rules', () => {
    const content = `---
name: Example list
---
# comment
*://*.example.com/*
*://*.www.example.org/*
*://medium.com/@slop-account/*
*://*.example.net/some/path/*
`;
    expect(detectFormat(content)).toBe('ublacklist');
    const parsed = parseList(content, { sourceId: 'test', format: 'auto' });
    expect(parsed.entryCount).toBe(4);
    expect(parsed.meta.name).toBe('Example list');
    expect(parsed.domainRules.map((rule) => rule.host)).toContain('example.com');
    expect(parsed.domainRules.map((rule) => rule.host)).toContain('example.org');
    const medium = parsed.domainRules.find((rule) => rule.host === 'medium.com');
    expect(medium?.path).toBe('/@slop-account');
    const pathRule = parsed.domainRules.find((rule) => rule.host === 'example.net');
    expect(pathRule?.path).toBe('/some/path');
  });

  it('parses uBlock domain rules and keeps the reason', () => {
    const content = `! Title: Test
||example.com^$doc,reason="AI slop"
||sub.example.org^
example.net##.ad
`;
    expect(detectFormat(content)).toBe('ublock');
    const parsed = parseList(content, { sourceId: 'test' });
    expect(parsed.entryCount).toBe(2);
    const first = parsed.domainRules.find((rule) => rule.host === 'example.com');
    expect(first?.reason).toBe('AI slop');
    expect(parsed.domainRules.some((rule) => rule.host === 'example.net')).toBe(false);
  });

  it('parses YouTube channel lists and normalizes handles', () => {
    const content = `! Title: Channels
! License: CC BY-NC 4.0
@SomeChannel
@somechannel
UC1234567890123456789012
not a channel
`;
    expect(detectFormat(content)).toBe('youtube-channels');
    const parsed = parseList(content, { sourceId: 'yt', format: 'auto' });
    expect(parsed.channelHandles).toEqual(['@somechannel']);
    expect(parsed.channelIds).toEqual(['UC1234567890123456789012']);
    expect(parsed.meta.license).toBe('CC BY-NC 4.0');
    expect(parsed.entryCount).toBe(2);
  });

  it('parses the SlopSieve community JSON shape', () => {
    const content = JSON.stringify({
      name: 'Community',
      license: 'GPL-3.0-only',
      entries: [
        {
          type: 'domain',
          pattern: 'slop.example',
          reason: 'Generated filler',
          evidence: ['https://example.org/evidence'],
        },
        { type: 'youtube-channel', handle: '@Farm', channelId: 'UC1234567890123456789012' },
        { pattern: 'medium.com/@farm', reason: 'Path scoped' },
      ],
    });
    const parsed = parseList(content, { sourceId: 'community' });
    expect(parsed.meta.name).toBe('Community');
    expect(parsed.domainRules).toHaveLength(2);
    const slop = parsed.domainRules.find((rule) => rule.host === 'slop.example');
    expect(slop?.evidence).toEqual(['https://example.org/evidence']);
    expect(parsed.domainRules.some((rule) => rule.host === 'medium.com' && rule.path === '/@farm')).toBe(true);
    expect(parsed.channelHandles).toEqual(['@farm']);
    expect(parsed.channelIds).toEqual(['UC1234567890123456789012']);
    expect(parsed.entryCount).toBe(4);
  });

  it('reads the real bundled community list', async () => {
    const { readFile } = await import('node:fs/promises');
    const content = await readFile(new URL('../lists/community.json', import.meta.url), 'utf8');
    const parsed = parseList(content, { sourceId: 'community', format: 'auto' });
    expect(parsed.entryCount).toBeGreaterThanOrEqual(9);
    expect(parsed.domainRules.every((rule) => rule.evidence && rule.evidence.length > 0)).toBe(true);
  });
});
