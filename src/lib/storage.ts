import type {
  CustomRules,
  ListCache,
  ListSource,
  ListStatus,
  Settings,
  Stats,
} from './types';
import { defaultSources } from './sources';
import { dateKey } from './normalize';

type AnyRecord = Record<string, unknown>;
const extAny = globalThis as unknown as { browser?: typeof chrome; chrome?: typeof chrome };
export const ext = (extAny.browser ?? extAny.chrome) as typeof chrome;

export const DEFAULT_SETTINGS: Settings = {
  enabled: true,
  hideAiOverviews: true,
  blockSearchResults: true,
  blockYouTube: true,
  hideShorts: true,
  showToast: true,
  showDisclosureLabels: true,
};

export const EMPTY_CUSTOM_RULES: CustomRules = {
  blockedDomains: [],
  allowedDomains: [],
  blockedChannels: [],
  allowedChannels: [],
};

export const EMPTY_STATS: Stats = { totalBlocked: 0, byDay: {}, breakdown: {} };

export function hasExtensionApi(): boolean {
  return Boolean(ext && ext.storage && ext.storage.local);
}

function requireExt(): typeof chrome {
  if (!ext) throw new Error('Extension APIs are not available in this context');
  return ext;
}

export function mergeDefaultSources(existing: ListSource[]): ListSource[] {
  const defaults = defaultSources();
  const byId = new Map(existing.map((source) => [source.id, source]));
  const merged: ListSource[] = defaults.map((source) => {
    const old = byId.get(source.id);
    if (!old) return source;
    // Keep the user's on/off choice, but refresh recommendation metadata.
    return { ...source, enabled: old.enabled };
  });
  for (const source of existing) {
    if (!defaults.some((d) => d.id === source.id) && source.custom) merged.push(source);
  }
  return merged;
}

export async function getSettings(): Promise<Settings> {
  const stored = await requireExt().storage.local.get('settings');
  const value = (stored.settings ?? {}) as Partial<Settings>;
  return { ...DEFAULT_SETTINGS, ...value };
}

export async function saveSettings(settings: Partial<Settings>): Promise<Settings> {
  const current = await getSettings();
  const next = { ...current, ...settings };
  await requireExt().storage.local.set({ settings: next });
  return next;
}

export async function getSources(): Promise<ListSource[]> {
  const stored = await requireExt().storage.local.get('sources');
  const sources = Array.isArray(stored.sources) ? (stored.sources as ListSource[]) : [];
  return sources.length ? sources : defaultSources();
}

export async function saveSources(sources: ListSource[]): Promise<void> {
  await requireExt().storage.local.set({ sources });
}

export async function getCustomRules(): Promise<CustomRules> {
  const stored = await requireExt().storage.local.get('customRules');
  const value = (stored.customRules ?? {}) as Partial<CustomRules>;
  return {
    blockedDomains: Array.isArray(value.blockedDomains) ? value.blockedDomains : [],
    allowedDomains: Array.isArray(value.allowedDomains) ? value.allowedDomains : [],
    blockedChannels: Array.isArray(value.blockedChannels) ? value.blockedChannels : [],
    allowedChannels: Array.isArray(value.allowedChannels) ? value.allowedChannels : [],
  };
}

export async function saveCustomRules(rules: Partial<CustomRules>): Promise<CustomRules> {
  const current = await getCustomRules();
  const next = { ...current, ...rules };
  await requireExt().storage.local.set({ customRules: next });
  return next;
}

export async function getCaches(): Promise<Record<string, ListCache>> {
  const stored = await requireExt().storage.local.get('listCache');
  return (stored.listCache ?? {}) as Record<string, ListCache>;
}

export async function saveCaches(caches: Record<string, ListCache>): Promise<void> {
  await requireExt().storage.local.set({ listCache: caches });
}

export async function getStatuses(): Promise<Record<string, ListStatus>> {
  const stored = await requireExt().storage.local.get('listStatus');
  return (stored.listStatus ?? {}) as Record<string, ListStatus>;
}

export async function saveStatuses(statuses: Record<string, ListStatus>): Promise<void> {
  await requireExt().storage.local.set({ listStatus: statuses });
}

export async function getStats(): Promise<Stats> {
  const stored = await requireExt().storage.local.get('stats');
  const value = (stored.stats ?? {}) as Partial<Stats>;
  return {
    totalBlocked: Number.isFinite(value.totalBlocked) ? Number(value.totalBlocked) : 0,
    byDay: value.byDay && typeof value.byDay === 'object' ? value.byDay : {},
    breakdown: value.breakdown && typeof value.breakdown === 'object' ? value.breakdown : {},
    ...(value.lastBlockedAt ? { lastBlockedAt: value.lastBlockedAt } : {}),
  };
}

export async function resetStats(): Promise<void> {
  await requireExt().storage.local.set({ stats: { ...EMPTY_STATS } });
}

let statsQueue: Promise<unknown> = Promise.resolve();

/**
 * Record hidden items. The queue avoids lost updates when several tabs finish
 * scanning at once. No URLs, titles, or search terms are ever stored.
 */
export function recordBlocked(delta: number, breakdown: Record<string, number> = {}): Promise<void> {
  const amount = Math.max(0, Math.min(500, Math.floor(Number(delta) || 0)));
  if (!amount) return Promise.resolve();
  const task = statsQueue.then(async () => {
    const stats = await getStats();
    const now = new Date();
    const key = dateKey(now);
    stats.totalBlocked += amount;
    stats.byDay[key] = (stats.byDay[key] ?? 0) + amount;
    for (const [kind, count] of Object.entries(breakdown)) {
      const n = Math.max(0, Math.floor(Number(count) || 0));
      if (!n) continue;
      stats.breakdown[kind] = (stats.breakdown[kind] ?? 0) + n;
    }
    stats.lastBlockedAt = now.getTime();
    const cutoff = new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000);
    const cutoffKey = dateKey(cutoff);
    for (const day of Object.keys(stats.byDay)) {
      if (day < cutoffKey) delete stats.byDay[day];
    }
    await requireExt().storage.local.set({ stats });
  });
  statsQueue = task.catch(() => undefined);
  return task;
}

export async function ensureInitialized(): Promise<void> {
  const api = requireExt();
  const stored = await api.storage.local.get(['settings', 'sources', 'customRules', 'stats']);
  const updates: AnyRecord = {};

  if (!stored.settings) {
    updates.settings = { ...DEFAULT_SETTINGS };
  } else {
    const value = stored.settings as Partial<Settings>;
    const merged = { ...DEFAULT_SETTINGS, ...value };
    if (Object.keys(merged).some((k) => merged[k as keyof Settings] !== value[k as keyof Settings])) {
      updates.settings = merged;
    }
  }

  if (!Array.isArray(stored.sources)) {
    updates.sources = defaultSources();
  } else {
    const merged = mergeDefaultSources(stored.sources as ListSource[]);
    updates.sources = merged;
  }

  if (!stored.customRules) {
    updates.customRules = { ...EMPTY_CUSTOM_RULES };
  } else {
    const value = stored.customRules as Partial<CustomRules>;
    const merged = {
      blockedDomains: Array.isArray(value.blockedDomains) ? value.blockedDomains : [],
      allowedDomains: Array.isArray(value.allowedDomains) ? value.allowedDomains : [],
      blockedChannels: Array.isArray(value.blockedChannels) ? value.blockedChannels : [],
      allowedChannels: Array.isArray(value.allowedChannels) ? value.allowedChannels : [],
    };
    if (JSON.stringify(merged) !== JSON.stringify(value)) updates.customRules = merged;
  }

  if (!stored.stats) updates.stats = { ...EMPTY_STATS };

  if (Object.keys(updates).length) await api.storage.local.set(updates);
}

export async function deleteSourceData(sourceId: string): Promise<void> {
  const sources = await getSources();
  const caches = await getCaches();
  const statuses = await getStatuses();
  delete caches[sourceId];
  delete statuses[sourceId];
  await saveCaches(caches);
  await saveStatuses(statuses);
  await saveSources(sources.filter((source) => source.id !== sourceId));
}

export interface EngineData {
  settings: Settings;
  sources: ListSource[];
  caches: Record<string, ListCache>;
  custom: CustomRules;
}

export async function loadEngineData(): Promise<EngineData> {
  const [settings, sources, caches, custom] = await Promise.all([
    getSettings(),
    getSources(),
    getCaches(),
    getCustomRules(),
  ]);
  return { settings, sources, caches, custom };
}
