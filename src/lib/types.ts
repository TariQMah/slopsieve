export type RuleFormat =
  | 'auto'
  | 'slopsieve-json'
  | 'ublacklist'
  | 'ublock'
  | 'youtube-channels';

export type ListKind = 'search' | 'youtube' | 'mixed';

export interface DomainRule {
  kind: 'domain';
  /** Lower-case hostname, without a leading www. */
  host: string;
  /** Optional lower-case path prefix, e.g. /@slop-account */
  path?: string;
  reason: string;
  sourceId: string;
  category?: string;
  evidence?: string[];
}

export interface ChannelRule {
  kind: 'youtube-channel';
  channelId?: string;
  handle?: string;
  name?: string;
  reason?: string;
  sourceId?: string;
}

export interface ListSource {
  id: string;
  name: string;
  description: string;
  kind: ListKind;
  format: RuleFormat;
  enabled: boolean;
  builtin?: boolean;
  custom?: boolean;
  url?: string;
  fallbackUrls?: string[];
  homepage?: string;
  license?: string;
}

export interface ListCache {
  sourceId: string;
  domainRules: DomainRule[];
  /** Comma-separated channel IDs (UC…). Kept as a string to stay compact in storage. */
  channelIds: string;
  /** Comma-separated lower-case handles, each starting with @. */
  channelHandles: string;
  entryCount: number;
  fetchedAt: number;
  version?: string;
  updated?: string;
  license?: string;
  bundled?: boolean;
}

export interface ListStatus {
  ok: boolean;
  error?: string;
  checkedAt: number;
  entryCount?: number;
  fromBundled?: boolean;
}

export interface Settings {
  enabled: boolean;
  hideAiOverviews: boolean;
  blockSearchResults: boolean;
  blockYouTube: boolean;
  hideShorts: boolean;
  showToast: boolean;
  showDisclosureLabels: boolean;
}

export interface CustomRules {
  blockedDomains: string[];
  allowedDomains: string[];
  /** Handles (@name) or channel IDs (UC…) */
  blockedChannels: string[];
  allowedChannels: string[];
}

export interface Stats {
  totalBlocked: number;
  byDay: Record<string, number>;
  breakdown: Record<string, number>;
  lastBlockedAt?: number;
}

export interface ChannelGroup {
  sourceId: string;
  ids: Set<string>;
  handles: Set<string>;
}

export interface SieveIndex {
  domainRules: DomainRule[];
  channelGroups: ChannelGroup[];
}

export type SearchEngine =
  | 'google'
  | 'bing'
  | 'duckduckgo'
  | 'brave'
  | 'startpage'
  | 'ecosia'
  | 'qwant'
  | 'mojeek'
  | 'yandex'
  | 'kagi';

export type PageType = 'search' | 'youtube' | 'article' | 'other';

export type BlockKind = 'ai-overview' | 'search-result' | 'youtube-video' | 'shorts';

export interface HiddenBreakdown {
  aiOverviews: number;
  searchResults: number;
  youtubeVideos: number;
  shorts: number;
}

export interface PageInfo {
  url: string;
  host: string;
  pageType: PageType;
  searchEngine?: SearchEngine;
  hidden: HiddenBreakdown;
  hiddenTotal: number;
  revealed: boolean;
  enabled: boolean;
  siteBlocked?: { pattern: string; sourceId: string; reason: string } | null;
  siteAllowed?: boolean;
  channel?: {
    channelId?: string;
    handle?: string;
    name?: string;
    blockedBy?: { sourceId: string; pattern: string } | null;
    allowed?: boolean;
  };
}

export interface PageProbe {
  url: string;
  title: string;
  description: string;
  text: string;
  metaSignals: string[];
}

export interface DisclosureSignal {
  phrase: string;
  context: string;
}
