import bundledCommunity from '../../lists/community.json';
import type { ListCache, ListSource, ListStatus } from './types';
import { parseCommunityList, parseList } from './lists';
import { joinCsv } from './normalize';
import {
  getCaches,
  getSources,
  getStatuses,
  saveCaches,
  saveStatuses,
} from './storage';

export interface SourceRefreshResult {
  sourceId: string;
  ok: boolean;
  error?: string;
  entryCount?: number;
  fromBundled?: boolean;
  usedUrl?: string;
}

const FETCH_TIMEOUT_MS = 45_000;
const BUNDLED_COMMUNITY_ID = 'community';

function cacheFromParsed(
  sourceId: string,
  parsed: ReturnType<typeof parseCommunityList>,
  bundled = false,
): ListCache {
  return {
    sourceId,
    domainRules: parsed.domainRules,
    channelIds: joinCsv(parsed.channelIds),
    channelHandles: joinCsv(parsed.channelHandles),
    entryCount: parsed.entryCount,
    fetchedAt: Date.now(),
    ...(parsed.meta.version ? { version: parsed.meta.version } : {}),
    ...(parsed.meta.updated ? { updated: parsed.meta.updated } : {}),
    ...(parsed.meta.license ? { license: parsed.meta.license } : {}),
    ...(bundled ? { bundled: true } : {}),
  };
}

export function bundledCommunityCache(): ListCache {
  const parsed = parseCommunityList(JSON.stringify(bundledCommunity), BUNDLED_COMMUNITY_ID);
  const cache = cacheFromParsed(BUNDLED_COMMUNITY_ID, parsed, true);
  cache.license = (bundledCommunity as { license?: string }).license ?? cache.license;
  return cache;
}

async function fetchWithTimeout(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'text/plain, application/json, */*' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

function defaultReason(source: ListSource): string {
  if (source.kind === 'youtube') return 'AI-generated channel (community-reported)';
  return 'AI content farm / AI slop (community-reported)';
}

async function fetchSource(
  source: ListSource,
): Promise<{ cache: ListCache; usedUrl?: string; fromBundled: boolean }> {
  const errors: string[] = [];
  const urls = [source.url, ...(source.fallbackUrls ?? [])].filter(
    (value): value is string => Boolean(value),
  );

  for (const url of urls) {
    try {
      const text = await fetchWithTimeout(url);
      const parsed = parseList(text, {
        sourceId: source.id,
        format: source.format,
        defaultReason: defaultReason(source),
      });
      if (parsed.entryCount === 0 && text.trim().length > 200) {
        throw new Error('No rules found in list');
      }
      return { cache: cacheFromParsed(source.id, parsed), usedUrl: url, fromBundled: false };
    } catch (err) {
      errors.push(`${url}: ${(err as Error).message}`);
    }
  }

  if (source.id === BUNDLED_COMMUNITY_ID) {
    return { cache: bundledCommunityCache(), fromBundled: true };
  }

  throw new Error(errors.join(' | ') || 'No list URL configured');
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  async function worker(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await fn(items[index]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

let refreshQueue: Promise<unknown> = Promise.resolve();

export interface RefreshOptions {
  sourceIds?: string[];
  includeDisabled?: boolean;
}

/**
 * Fetch enabled (or selected) lists and update their local caches. Individual
 * failures keep the previous cache and surface a status; they never wipe data.
 */
export function refreshLists(options: RefreshOptions = {}): Promise<SourceRefreshResult[]> {
  const task = refreshQueue.then(async () => {
    const [sources, caches, statuses] = await Promise.all([getSources(), getCaches(), getStatuses()]);
    let selected = sources;
    if (options.sourceIds?.length) {
      const wanted = new Set(options.sourceIds);
      selected = sources.filter((source) => wanted.has(source.id));
    } else if (!options.includeDisabled) {
      selected = sources.filter((source) => source.enabled);
    }

    const results = await mapLimit(selected, 3, async (source): Promise<SourceRefreshResult> => {
      try {
        const fetched = await fetchSource(source);
        caches[source.id] = fetched.cache;
        const status: ListStatus = {
          ok: true,
          checkedAt: Date.now(),
          entryCount: fetched.cache.entryCount,
          ...(fetched.fromBundled ? { fromBundled: true } : {}),
        };
        statuses[source.id] = status;
        return {
          sourceId: source.id,
          ok: true,
          entryCount: fetched.cache.entryCount,
          ...(fetched.fromBundled ? { fromBundled: true } : {}),
          ...(fetched.usedUrl ? { usedUrl: fetched.usedUrl } : {}),
        };
      } catch (err) {
        const message = (err as Error).message;
        statuses[source.id] = { ok: false, error: message, checkedAt: Date.now() };
        return { sourceId: source.id, ok: false, error: message };
      }
    });

    await saveCaches(caches);
    await saveStatuses(statuses);
    return results;
  });

  refreshQueue = task.catch(() => undefined);
  return task;
}

/** Make sure the bundled community list is usable even before the first fetch. */
export async function ensureBundledCommunityCache(): Promise<void> {
  const caches = await getCaches();
  if (!caches[BUNDLED_COMMUNITY_ID]) {
    caches[BUNDLED_COMMUNITY_ID] = bundledCommunityCache();
    await saveCaches(caches);
  }
}

/** Refresh only when a list is missing or older than maxAgeMs. */
export async function refreshIfStale(maxAgeMs: number): Promise<SourceRefreshResult[]> {
  const [sources, caches] = await Promise.all([getSources(), getCaches()]);
  const cutoff = Date.now() - maxAgeMs;
  const stale = sources.filter(
    (source) => source.enabled && source.url && (!caches[source.id] || caches[source.id]!.fetchedAt < cutoff),
  );
  if (!stale.length) return [];
  return refreshLists({ sourceIds: stale.map((source) => source.id) });
}
