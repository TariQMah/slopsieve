export interface DomainPattern {
  host: string;
  path?: string;
}

/** Hosts are compared case-insensitively. A leading www. is treated as optional. */
export function normalizeHost(host: string): string {
  let h = host.trim().toLowerCase();
  h = h.replace(/^\.+/, '').replace(/\.+$/, '');
  if (h.startsWith('www.')) h = h.slice(4);
  return h;
}

export function isValidHost(host: string): boolean {
  if (!host || host.length > 253) return false;
  if (host === 'localhost') return true;
  // Labels may contain letters, digits and hyphens; underscores appear in some real hosts.
  return /^(?=.{1,253}$)(?:[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(
    host,
  );
}

export function normalizePath(path: string | undefined): string | undefined {
  if (!path) return undefined;
  let p = path.trim();
  if (p === '' || p === '/' || p === '/*') return undefined;
  if (!p.startsWith('/')) p = '/' + p;
  // A trailing wildcard or slash adds nothing to a prefix match.
  p = p.replace(/\*+$/, '').replace(/\/+$/, '');
  if (p === '') return undefined;
  return p.toLowerCase();
}

/**
 * Parse a list pattern such as:
 *   example.com
 *   *.example.com
 *   *://*.example.com/*
 *   medium.com/@some-account
 *   ||example.com^
 */
export function parseDomainPattern(raw: string): DomainPattern | null {
  let s = raw.trim();
  if (!s) return null;
  s = s.replace(/^@@?/, '').replace(/^\|\|?/, '').replace(/^\*:\/\//, '');
  s = s.replace(/^\*\./, '');
  s = s.split('$')[0] ?? s;
  s = s.replace(/[\^]$/, '');
  // Remove query/fragment from the pattern.
  s = s.split('#')[0]!.split('?')[0]!;
  const slash = s.indexOf('/');
  let hostPart = slash === -1 ? s : s.slice(0, slash);
  const pathPart = slash === -1 ? undefined : s.slice(slash);
  hostPart = normalizeHost(hostPart);
  if (!isValidHost(hostPart)) return null;
  const path = normalizePath(pathPart);
  return path ? { host: hostPart, path } : { host: hostPart };
}

export function hostMatchesRule(hostname: string, ruleHost: string): boolean {
  const h = normalizeHost(hostname);
  const r = normalizeHost(ruleHost);
  if (!h || !r) return false;
  return h === r || h.endsWith('.' + r);
}

export function pathMatchesRule(pathname: string, rulePath: string | undefined): boolean {
  if (!rulePath) return true;
  const p = (pathname || '/').toLowerCase();
  const prefix = rulePath.toLowerCase();
  if (p === prefix) return true;
  if (prefix.endsWith('/')) return p.startsWith(prefix);
  return p.startsWith(prefix + '/');
}

/** Channel IDs: UC + 22 URL-safe characters (24 total). */
export function normalizeChannelId(value: string): string | null {
  const v = value.trim();
  return /^UC[\w-]{22}$/.test(v) ? v : null;
}

export function normalizeHandle(value: string): string | null {
  let v = value.trim();
  if (!v) return null;
  if (!v.startsWith('@')) v = '@' + v;
  if (!/^@[\w.-]{2,100}$/.test(v)) return null;
  return v.toLowerCase();
}

/**
 * Parse the channel portion of a YouTube URL (or a bare handle / channel ID).
 */
export function channelFromUrlOrText(
  value: string,
): { channelId?: string; handle?: string; name?: string } | null {
  let v = value.trim();
  if (!v) return null;
  if (v.startsWith('@')) {
    const handle = normalizeHandle(v);
    return handle ? { handle } : null;
  }
  const id = normalizeChannelId(v);
  if (id) return { channelId: id };

  try {
    const url = new URL(v, 'https://www.youtube.com');
    if (!/(^|\.)youtube\.com$/i.test(url.hostname) && !/(^|\.)youtu\.be$/i.test(url.hostname)) {
      return null;
    }
    const m = url.pathname.match(/^\/channel\/(UC[\w-]{22})(?:\/|$)/);
    if (m?.[1]) return { channelId: m[1] };
    const h = url.pathname.match(/^\/(@[\w.-]{2,100})(?:\/|$)/);
    if (h?.[1]) {
      const handle = normalizeHandle(h[1]);
      return handle ? { handle } : null;
    }
  } catch {
    // fall through
  }
  return null;
}

export function dateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function joinCsv(values: Iterable<string>): string {
  return Array.from(new Set(values)).join(',');
}

export function splitCsv(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(',').map((v) => v.trim()).filter(Boolean);
}

export function safeUrl(value: string, base?: string): URL | null {
  try {
    const url = new URL(value, base);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url;
  } catch {
    return null;
  }
}
