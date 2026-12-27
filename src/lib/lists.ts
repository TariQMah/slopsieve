import type { DomainRule, RuleFormat } from './types';
import {
  normalizeChannelId,
  normalizeHandle,
  parseDomainPattern,
} from './normalize';

export interface ParsedList {
  domainRules: DomainRule[];
  channelIds: string[];
  channelHandles: string[];
  entryCount: number;
  format: Exclude<RuleFormat, 'auto'>;
  meta: {
    name?: string;
    version?: string;
    updated?: string;
    license?: string;
    homepage?: string;
  };
}

export interface ParseOptions {
  sourceId: string;
  format?: RuleFormat;
  defaultReason?: string;
}

function uniq<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}

function emptyResult(format: Exclude<RuleFormat, 'auto'>): ParsedList {
  return {
    domainRules: [],
    channelIds: [],
    channelHandles: [],
    entryCount: 0,
    format,
    meta: {},
  };
}

function isJsonLike(content: string): boolean {
  const t = content.trimStart();
  return t.startsWith('{') || t.startsWith('[');
}

export function detectFormat(content: string): Exclude<RuleFormat, 'auto'> {
  const trimmed = content.trimStart();
  if (isJsonLike(trimmed)) return 'slopsieve-json';

  // uBlacklist subscription files often start with a YAML-style frontmatter block.
  if (/^---\s*$/m.test(trimmed) && /^name:\s*/m.test(trimmed)) return 'ublacklist';
  if (/^\s*\*:\/\//m.test(trimmed)) return 'ublacklist';
  if (/^\s*\|\|/m.test(trimmed)) return 'ublock';

  const meaningful = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('!') && !line.startsWith('#') && line !== '---');
  if (meaningful.length > 0) {
    const channelLike = meaningful.filter(
      (line) => line.startsWith('@') || /^UC[\w-]{22}\s*$/.test(line),
    ).length;
    // Real-world lists occasionally contain a stray note; treat a mostly
    // channel-shaped file as a YouTube channel list.
    if (channelLike > 0 && channelLike / meaningful.length >= 0.5) return 'youtube-channels';
  }

  // Plain domain-per-line lists are treated as uBlacklist-style rules.
  return 'ublacklist';
}

function parseMetaComments(content: string): ParsedList['meta'] {
  const meta: ParsedList['meta'] = {};
  for (const line of content.split(/\r?\n/).slice(0, 80)) {
    const m = line.match(/^[!#]\s*(Title|Name|Version|Updated|Last Modified|License|Homepage)\s*:\s*(.+?)\s*$/i);
    if (!m) continue;
    const key = m[1]!.toLowerCase();
    const value = m[2]!.trim();
    if (key === 'title' || key === 'name') meta.name ??= value;
    else if (key === 'version') meta.version ??= value;
    else if (key === 'updated' || key === 'last modified') meta.updated ??= value;
    else if (key === 'license') meta.license ??= value;
    else if (key === 'homepage') meta.homepage ??= value;
  }
  return meta;
}

function parseUBlacklist(content: string, opts: ParseOptions): ParsedList {
  const result = emptyResult('ublacklist');
  const reason = opts.defaultReason ?? 'AI content farm / AI slop';
  const seen = new Set<string>();
  const lines = content.split(/\r?\n/);
  let inFrontmatter = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]!.trim();
    if (!line) continue;
    if (line === '---') {
      inFrontmatter = !inFrontmatter;
      continue;
    }
    if (inFrontmatter) {
      const m = line.match(/^(name|homepage|license|version|updated)\s*:\s*(.*)$/i);
      if (m) {
        const key = m[1]!.toLowerCase();
        const value = m[2]!.replace(/^["']|["']$/g, '').trim();
        if (value) {
          if (key === 'name') result.meta.name = value;
          else if (key === 'homepage') result.meta.homepage = value;
          else if (key === 'license') result.meta.license = value;
          else if (key === 'version') result.meta.version = value;
          else if (key === 'updated') result.meta.updated = value;
        }
      }
      continue;
    }
    if (line.startsWith('#') || line.startsWith('!') || line.startsWith('@@')) continue;
    if (line.includes('##') || line.includes('#@#') || line.includes('#?#') || line.includes('#$#')) {
      continue; // uBlock cosmetic/scriptlet rule
    }
    line = line.replace(/\s+#.*$/, '');
    const pattern = parseDomainPattern(line);
    if (!pattern) continue;
    const key = `${pattern.host}${pattern.path ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.domainRules.push({
      kind: 'domain',
      host: pattern.host,
      ...(pattern.path ? { path: pattern.path } : {}),
      reason,
      sourceId: opts.sourceId,
    });
  }

  result.domainRules.sort((a, b) => (b.path?.length ?? 0) - (a.path?.length ?? 0));
  Object.assign(result.meta, parseMetaComments(content));
  result.entryCount = result.domainRules.length;
  return result;
}

function parseUBlock(content: string, opts: ParseOptions): ParsedList {
  const result = emptyResult('ublock');
  const seen = new Set<string>();
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('!') || line.startsWith('[') || line.startsWith('@@')) continue;
    if (line.includes('##') || line.includes('#@#')) continue;
    if (!line.startsWith('||') && !line.includes('$')) continue;
    const reasonMatch = line.match(/reason="([^"]+)"/i);
    const ruleBody = line.split('$')[0]!;
    const pattern = parseDomainPattern(ruleBody);
    if (!pattern) continue;
    const key = `${pattern.host}${pattern.path ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.domainRules.push({
      kind: 'domain',
      host: pattern.host,
      ...(pattern.path ? { path: pattern.path } : {}),
      reason: reasonMatch?.[1] ?? opts.defaultReason ?? 'AI content farm / AI slop',
      sourceId: opts.sourceId,
    });
  }
  result.domainRules.sort((a, b) => (b.path?.length ?? 0) - (a.path?.length ?? 0));
  Object.assign(result.meta, parseMetaComments(content));
  result.entryCount = result.domainRules.length;
  return result;
}

function parseYouTubeChannels(content: string, opts: ParseOptions): ParsedList {
  const result = emptyResult('youtube-channels');
  const ids = new Set<string>();
  const handles = new Set<string>();

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('!') || line.startsWith('#') || line === '---') continue;
    // Tolerate simple CSV exports: take the first field.
    const value = line.split(',')[0]!.trim();
    const id = normalizeChannelId(value);
    if (id) {
      ids.add(id);
      continue;
    }
    const handle = normalizeHandle(value);
    if (handle) handles.add(handle);
  }

  result.channelIds = Array.from(ids);
  result.channelHandles = Array.from(handles);
  Object.assign(result.meta, parseMetaComments(content));
  result.entryCount = result.channelIds.length + result.channelHandles.length;
  return result;
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string');
  if (typeof value === 'string') return [value];
  return [];
}

function parseJsonList(content: string, opts: ParseOptions): ParsedList {
  const result = emptyResult('slopsieve-json');
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch (err) {
    throw new Error(`Invalid JSON list: ${(err as Error).message}`);
  }

  const seenDomains = new Set<string>();
  const ids = new Set<string>();
  const handles = new Set<string>();

  const addDomain = (rawPattern: string, raw: Record<string, unknown> | null = null): void => {
    const pattern = parseDomainPattern(rawPattern);
    if (!pattern) return;
    const key = `${pattern.host}${pattern.path ?? ''}`;
    if (seenDomains.has(key)) return;
    seenDomains.add(key);
    const evidence = raw
      ? uniq([...asStringArray(raw.evidence), ...asStringArray(raw.references)])
      : [];
    result.domainRules.push({
      kind: 'domain',
      host: pattern.host,
      ...(pattern.path ? { path: pattern.path } : {}),
      reason:
        (raw && typeof raw.reason === 'string' && raw.reason.trim()) ||
        opts.defaultReason ||
        'AI slop',
      sourceId: opts.sourceId,
      ...(raw && typeof raw.category === 'string' ? { category: raw.category } : {}),
      ...(evidence.length ? { evidence } : {}),
    });
  };

  const addChannel = (raw: string | Record<string, unknown>): void => {
    const obj = typeof raw === 'string' ? { handle: raw } : raw;
    const id = typeof obj.channelId === 'string' ? normalizeChannelId(obj.channelId) : null;
    const handle = typeof obj.handle === 'string' ? normalizeHandle(obj.handle) : null;
    if (id) ids.add(id);
    if (handle) handles.add(handle);
    if (!id && !handle && typeof obj.name === 'string') {
      // Name-only entries are too ambiguous to block safely. They are intentionally ignored.
    }
  };

  const processEntry = (entry: unknown): void => {
    if (typeof entry === 'string') {
      const channel = entry.startsWith('@') || /^UC[\w-]{22}$/.test(entry);
      if (channel) {
        const id = normalizeChannelId(entry);
        if (id) ids.add(id);
        else {
          const h = normalizeHandle(entry);
          if (h) handles.add(h);
        }
      } else {
        addDomain(entry);
      }
      return;
    }
    if (!entry || typeof entry !== 'object') return;
    const obj = entry as Record<string, unknown>;
    const type = typeof obj.type === 'string' ? obj.type.toLowerCase() : '';
    const isChannel =
      type === 'youtube-channel' ||
      type === 'channel' ||
      type === 'youtube' ||
      typeof obj.channelId === 'string' ||
      typeof obj.handle === 'string';
    if (isChannel) {
      addChannel(obj);
      return;
    }
    const pattern =
      (typeof obj.pattern === 'string' && obj.pattern) ||
      (typeof obj.site === 'string' && obj.site) ||
      (typeof obj.domain === 'string' && obj.domain) ||
      '';
    if (pattern) addDomain(pattern, obj);
  };

  if (Array.isArray(data)) {
    for (const entry of data) processEntry(entry);
  } else if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.name === 'string') result.meta.name = obj.name;
    if (typeof obj.version === 'string' || typeof obj.version === 'number') {
      result.meta.version = String(obj.version);
    }
    if (typeof obj.updated === 'string') result.meta.updated = obj.updated;
    if (typeof obj.license === 'string') result.meta.license = obj.license;
    if (typeof obj.homepage === 'string') result.meta.homepage = obj.homepage;

    const entries = obj.entries ?? obj.sites ?? obj.rules;
    if (Array.isArray(entries)) for (const entry of entries) processEntry(entry);
    else if (typeof obj.channelIds === 'string' || Array.isArray(obj.channelIds)) {
      const list = Array.isArray(obj.channelIds)
        ? obj.channelIds
        : String(obj.channelIds).split(/[,\n]/);
      for (const id of list) if (typeof id === 'string') addChannel(id);
    }
    if (typeof obj.channelHandles === 'string' || Array.isArray(obj.channelHandles)) {
      const list = Array.isArray(obj.channelHandles)
        ? obj.channelHandles
        : String(obj.channelHandles).split(/[,\n]/);
      for (const handle of list) if (typeof handle === 'string') addChannel(handle);
    }
  } else {
    throw new Error('JSON list must be an object or an array');
  }

  result.domainRules.sort((a, b) => (b.path?.length ?? 0) - (a.path?.length ?? 0));
  result.channelIds = Array.from(ids);
  result.channelHandles = Array.from(handles);
  result.entryCount = result.domainRules.length + ids.size + handles.size;
  return result;
}

export function parseList(content: string, opts: ParseOptions): ParsedList {
  const format = opts.format && opts.format !== 'auto' ? opts.format : detectFormat(content);
  switch (format) {
    case 'slopsieve-json':
      return parseJsonList(content, opts);
    case 'ublacklist':
      return parseUBlacklist(content, opts);
    case 'ublock':
      return parseUBlock(content, opts);
    case 'youtube-channels':
      return parseYouTubeChannels(content, opts);
    default:
      throw new Error(`Unsupported list format: ${String(format)}`);
  }
}

export function parseCommunityList(content: string, sourceId: string): ParsedList {
  return parseJsonList(content, {
    sourceId,
    format: 'slopsieve-json',
    defaultReason: 'AI slop',
  });
}
