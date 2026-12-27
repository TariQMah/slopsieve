import { GITHUB_URL, JSDELIVR_BASE, RAW_BASE } from './env';
import type { ListSource } from './types';

export const COMMUNITY_SOURCE_ID = 'community';

export const DEFAULT_SOURCE_IDS = [
  'community',
  'ai-ublock-blacklist',
  'aislist-handles',
  'aislist-ids',
  'aislist-warnlist',
] as const;

/**
 * Recommended list sources.
 *
 * SlopSieve does not bundle third-party list data. The extension fetches those
 * lists directly from their maintainers; each list keeps its own license.
 */
export function defaultSources(): ListSource[] {
  return [
    {
      id: COMMUNITY_SOURCE_ID,
      name: 'SlopSieve Community',
      description:
        'Human-reviewed slop sites reported by this community. Every entry has public evidence. This list ships with the extension and updates from the repository.',
      kind: 'mixed',
      format: 'slopsieve-json',
      enabled: true,
      builtin: true,
      url: `${RAW_BASE}lists/community.json`,
      fallbackUrls: [`${JSDELIVR_BASE}lists/community.json`],
      homepage: GITHUB_URL,
      license: 'GPL-3.0-only',
    },
    {
      id: 'ai-ublock-blacklist',
      name: 'AI Content Farm Blocklist',
      description:
        'A large, manually curated list of AI content farms by alvi-se. Fetched from its maintainer; not bundled with SlopSieve.',
      kind: 'search',
      format: 'ublacklist',
      enabled: true,
      url: 'https://raw.githubusercontent.com/alvi-se/ai-ublock-blacklist/refs/heads/master/ublacklist.txt',
      fallbackUrls: [
        'https://cdn.jsdelivr.net/gh/alvi-se/ai-ublock-blacklist@master/ublacklist.txt',
      ],
      homepage: 'https://github.com/alvi-se/ai-ublock-blacklist',
      license: 'GPL-3.0-only',
    },
    {
      id: 'aislist-handles',
      name: 'AiSList · YouTube channels (handles)',
      description:
        'Community-reported YouTube channels that primarily publish AI-generated content. Handle list by the AiSList project.',
      kind: 'youtube',
      format: 'youtube-channels',
      enabled: true,
      url: 'https://raw.githubusercontent.com/Override92/AiSList/main/AiSList/aislist_blocklist.txt',
      fallbackUrls: [
        'https://cdn.jsdelivr.net/gh/Override92/AiSList@main/AiSList/aislist_blocklist.txt',
      ],
      homepage: 'https://github.com/Override92/AiSList',
      license: 'CC-BY-NC-4.0',
    },
    {
      id: 'aislist-ids',
      name: 'AiSList · YouTube channels (IDs)',
      description:
        'The same AiSList blocklist resolved to permanent channel IDs, so renamed handles keep matching.',
      kind: 'youtube',
      format: 'youtube-channels',
      enabled: true,
      url: 'https://raw.githubusercontent.com/Override92/AiSList/main/AiSList/aislist_blocklist_channelids.txt',
      fallbackUrls: [
        'https://cdn.jsdelivr.net/gh/Override92/AiSList@main/AiSList/aislist_blocklist_channelids.txt',
      ],
      homepage: 'https://github.com/Override92/AiSList',
      license: 'CC-BY-NC-4.0',
    },
    {
      id: 'aislist-warnlist',
      name: 'AiSList · YouTube warnlist (optional)',
      description:
        'Medium-confidence AI channel reports. Off by default because these channels are more likely to be borderline.',
      kind: 'youtube',
      format: 'youtube-channels',
      enabled: false,
      url: 'https://raw.githubusercontent.com/Override92/AiSList/main/AiSList/aislist_warnlist.txt',
      fallbackUrls: [
        'https://cdn.jsdelivr.net/gh/Override92/AiSList@main/AiSList/aislist_warnlist.txt',
      ],
      homepage: 'https://github.com/Override92/AiSList',
      license: 'CC-BY-NC-4.0',
    },
  ];
}
