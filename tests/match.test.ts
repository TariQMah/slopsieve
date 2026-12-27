import { describe, expect, it } from 'vitest';
import {
  buildAllowedChannels,
  buildIndex,
  isDomainAllowed,
  matchChannel,
  matchDomainUrl,
  parseAllowPatterns,
} from '../src/lib/match';
import type { CustomRules, ListCache, ListSource } from '../src/lib/types';

const sources: ListSource[] = [
  {
    id: 'test',
    name: 'Test',
    description: '',
    kind: 'mixed',
    format: 'auto',
    enabled: true,
  },
  {
    id: 'off',
    name: 'Off',
    description: '',
    kind: 'search',
    format: 'auto',
    enabled: false,
  },
];

const custom: CustomRules = {
  blockedDomains: ['my-slop.example', 'medium.com/@bad-account'],
  allowedDomains: ['allowed.example', 'medium.com/@good-account'],
  blockedChannels: ['@BlockedChannel', 'UC1234567890123456789012'],
  allowedChannels: ['@allowedchannel'],
};

const caches: Record<string, ListCache> = {
  test: {
    sourceId: 'test',
    domainRules: [
      {
        kind: 'domain',
        host: 'example.com',
        reason: 'test',
        sourceId: 'test',
      },
      {
        kind: 'domain',
        host: 'medium.com',
        path: '/@bad-account',
        reason: 'test',
        sourceId: 'test',
      },
    ],
    channelIds: 'UCaaaaaaaaaaaaaaaaaaaaaa',
    channelHandles: '@listedchannel',
    entryCount: 4,
    fetchedAt: Date.now(),
  },
  off: {
    sourceId: 'off',
    domainRules: [{ kind: 'domain', host: 'off.example', reason: 'off', sourceId: 'off' }],
    channelIds: '',
    channelHandles: '',
    entryCount: 1,
    fetchedAt: Date.now(),
  },
};

describe('domain matching', () => {
  const index = buildIndex(sources, caches, custom);
  const allowed = parseAllowPatterns(custom.allowedDomains);

  it('matches a domain and its subdomains, but not lookalikes', () => {
    expect(matchDomainUrl(index, 'https://example.com/page', allowed)?.host).toBe('example.com');
    expect(matchDomainUrl(index, 'https://www.example.com/page', allowed)?.host).toBe('example.com');
    expect(matchDomainUrl(index, 'https://news.example.com/page', allowed)?.host).toBe('example.com');
    expect(matchDomainUrl(index, 'https://notexample.com/page', allowed)).toBeNull();
  });

  it('respects path boundaries', () => {
    expect(matchDomainUrl(index, 'https://medium.com/@bad-account', allowed)?.host).toBe('medium.com');
    expect(matchDomainUrl(index, 'https://medium.com/@bad-account/my-post', allowed)?.host).toBe('medium.com');
    expect(matchDomainUrl(index, 'https://medium.com/@bad-account2/my-post', allowed)).toBeNull();
    expect(matchDomainUrl(index, 'https://my-slop.example/a', allowed)?.sourceId).toBe('custom');
  });

  it('lets allow rules win over lists and custom blocks', () => {
    expect(matchDomainUrl(index, 'https://allowed.example/x', allowed)).toBeNull();
    expect(matchDomainUrl(index, 'https://medium.com/@good-account/post', allowed)).toBeNull();
    const blockedPath = matchDomainUrl(index, 'https://medium.com/@bad-account/post', allowed);
    expect(blockedPath?.sourceId).toBe('test');
    expect(isDomainAllowed('allowed.example', '/x', allowed)).toBe(true);
  });

  it('ignores disabled sources', () => {
    expect(matchDomainUrl(index, 'https://off.example/', allowed)).toBeNull();
  });

  it('handles bare domains and ports through the URL parser', () => {
    expect(matchDomainUrl(index, 'https://EXAMPLE.COM:8443/x', allowed)?.host).toBe('example.com');
  });
});

describe('channel matching', () => {
  const index = buildIndex(sources, caches, custom);
  const allowed = buildAllowedChannels(custom.allowedChannels);

  it('matches channel IDs from a list', () => {
    expect(matchChannel(index, { channelId: 'UCaaaaaaaaaaaaaaaaaaaaaa' }, allowed)?.sourceId).toBe('test');
    expect(matchChannel(index, { channelId: 'UCbbbbbbbbbbbbbbbbbbbbbb' }, allowed)).toBeNull();
  });

  it('matches handles case-insensitively and supports custom rules', () => {
    expect(matchChannel(index, { handle: '@LISTEDCHANNEL' }, allowed)?.sourceId).toBe('test');
    expect(matchChannel(index, { handle: '@blockedchannel' }, allowed)?.sourceId).toBe('custom');
    expect(matchChannel(index, { channelId: 'UC1234567890123456789012' }, allowed)?.sourceId).toBe('custom');
  });

  it('lets allow rules win', () => {
    expect(matchChannel(index, { handle: '@allowedchannel' }, allowed)).toBeNull();
    expect(buildAllowedChannels(['@AllowedChannel']).handles.has('@allowedchannel')).toBe(true);
  });
});
