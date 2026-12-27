import type {
  ChannelGroup,
  CustomRules,
  DomainRule,
  ListCache,
  ListSource,
  SieveIndex,
} from './types';
import {
  channelFromUrlOrText,
  hostMatchesRule,
  normalizeChannelId,
  normalizeHandle,
  parseDomainPattern,
  pathMatchesRule,
  safeUrl,
  splitCsv,
  type DomainPattern,
} from './normalize';

function normalizeCacheRules(cache: ListCache): DomainRule[] {
  return cache.domainRules.map((rule) => ({
    ...rule,
    kind: 'domain',
    sourceId: rule.sourceId || cache.sourceId,
  }));
}

/** Build the in-memory index the content scripts match against. */
export function buildIndex(
  sources: ListSource[],
  caches: Record<string, ListCache | undefined>,
  custom: CustomRules,
): SieveIndex {
  const domainRules: DomainRule[] = [];
  const channelGroups: ChannelGroup[] = [];

  for (const source of sources) {
    if (!source.enabled) continue;
    const cache = caches[source.id];
    if (!cache) continue;

    domainRules.push(...normalizeCacheRules(cache));

    const ids = new Set(splitCsv(cache.channelIds));
    const handles = new Set(splitCsv(cache.channelHandles));
    if (ids.size || handles.size) {
      channelGroups.push({ sourceId: source.id, ids, handles });
    }
  }

  const customIds = new Set<string>();
  const customHandles = new Set<string>();
  for (const raw of custom.blockedDomains ?? []) {
    const pattern = parseDomainPattern(raw);
    if (!pattern) continue;
    domainRules.push({
      kind: 'domain',
      host: pattern.host,
      ...(pattern.path ? { path: pattern.path } : {}),
      reason: 'Blocked by you',
      sourceId: 'custom',
    });
  }
  for (const raw of custom.blockedChannels ?? []) {
    const id = normalizeChannelId(raw);
    const handle = normalizeHandle(raw);
    if (id) customIds.add(id);
    else if (handle) customHandles.add(handle);
    else {
      const parsed = channelFromUrlOrText(raw);
      if (parsed?.channelId) customIds.add(parsed.channelId);
      if (parsed?.handle) customHandles.add(parsed.handle);
    }
  }
  if (customIds.size || customHandles.size) {
    channelGroups.push({ sourceId: 'custom', ids: customIds, handles: customHandles });
  }

  // Longer path patterns first: a specific account URL wins over a whole domain.
  domainRules.sort((a, b) => (b.path?.length ?? 0) - (a.path?.length ?? 0));
  return { domainRules, channelGroups };
}

export function parseAllowPatterns(allowed: string[] | undefined): DomainPattern[] {
  return (allowed ?? [])
    .map((value) => parseDomainPattern(value))
    .filter((value): value is DomainPattern => Boolean(value));
}

export function isDomainAllowed(
  hostname: string,
  pathname: string,
  allowed: DomainPattern[],
): boolean {
  return allowed.some(
    (pattern) => hostMatchesRule(hostname, pattern.host) && pathMatchesRule(pathname, pattern.path),
  );
}

export function matchDomainParts(
  index: SieveIndex,
  hostname: string,
  pathname: string,
  allowed: DomainPattern[] = [],
): DomainRule | null {
  if (!hostname) return null;
  if (isDomainAllowed(hostname, pathname, allowed)) return null;
  for (const rule of index.domainRules) {
    if (!hostMatchesRule(hostname, rule.host)) continue;
    if (!pathMatchesRule(pathname || '/', rule.path)) continue;
    return rule;
  }
  return null;
}

export function matchDomainUrl(
  index: SieveIndex,
  url: string,
  allowed: DomainPattern[] = [],
): DomainRule | null {
  const parsed = safeUrl(url);
  if (!parsed) return null;
  return matchDomainParts(index, parsed.hostname, parsed.pathname, allowed);
}

export interface ChannelMatch {
  sourceId: string;
  pattern: string;
  channelId?: string;
  handle?: string;
}

export function matchChannel(
  index: SieveIndex,
  candidate: { channelId?: string; handle?: string },
  allowed?: { ids: Set<string>; handles: Set<string> },
): ChannelMatch | null {
  const id = candidate.channelId ? normalizeChannelId(candidate.channelId) : null;
  const handle = candidate.handle ? normalizeHandle(candidate.handle) : null;
  if (!id && !handle) return null;
  if (id && allowed?.ids.has(id)) return null;
  if (handle && allowed?.handles.has(handle)) return null;

  for (const group of index.channelGroups) {
    if (id && group.ids.has(id)) {
      return { sourceId: group.sourceId, pattern: id, ...(id ? { channelId: id } : {}) };
    }
    if (handle && group.handles.has(handle)) {
      return { sourceId: group.sourceId, pattern: handle, ...(handle ? { handle } : {}) };
    }
  }
  return null;
}

export function buildAllowedChannels(allowed: string[] | undefined): {
  ids: Set<string>;
  handles: Set<string>;
} {
  const ids = new Set<string>();
  const handles = new Set<string>();
  for (const raw of allowed ?? []) {
    const id = normalizeChannelId(raw);
    if (id) {
      ids.add(id);
      continue;
    }
    const handle = normalizeHandle(raw);
    if (handle) {
      handles.add(handle);
      continue;
    }
    const parsed = channelFromUrlOrText(raw);
    if (parsed?.channelId) ids.add(parsed.channelId);
    if (parsed?.handle) handles.add(parsed.handle);
  }
  return { ids, handles };
}

export function matchChannelUrl(
  index: SieveIndex,
  url: string,
  allowed?: { ids: Set<string>; handles: Set<string> },
): ChannelMatch | null {
  const parsed = safeUrl(url);
  if (!parsed) return null;
  const channel = channelFromUrlOrText(parsed.pathname);
  if (!channel) return null;
  return matchChannel(index, channel, allowed);
}
