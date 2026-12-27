import { GITHUB_URL, HOMEPAGE, REPO, VERSION } from '../lib/env';
import { applyI18n, formatNumber, formatRelative, t } from '../lib/i18n';
import {
  channelFromUrlOrText,
  normalizeChannelId,
  normalizeHandle,
  parseDomainPattern,
} from '../lib/normalize';
import { defaultSources } from '../lib/sources';
import {
  DEFAULT_SETTINGS,
  deleteSourceData,
  ext,
  getCaches,
  getCustomRules,
  getSettings,
  getSources,
  getStats,
  getStatuses,
  resetStats,
  saveCustomRules,
  saveSettings,
  saveSources,
} from '../lib/storage';
import type {
  CustomRules,
  ListCache,
  ListKind,
  ListSource,
  ListStatus,
  RuleFormat,
  Settings,
  Stats,
} from '../lib/types';

type TabName = 'general' | 'lists' | 'rules' | 'about';

interface OptionsState {
  settings: Settings;
  sources: ListSource[];
  caches: Record<string, ListCache>;
  statuses: Record<string, ListStatus>;
  custom: CustomRules;
  stats: Stats;
  updateBusy: boolean;
  toastTimer: number | null;
}

const state: OptionsState = {
  settings: { ...DEFAULT_SETTINGS },
  sources: [],
  caches: {},
  statuses: {},
  custom: { blockedDomains: [], allowedDomains: [], blockedChannels: [], allowedChannels: [] },
  stats: { totalBlocked: 0, byDay: {}, breakdown: {} },
  updateBusy: false,
  toastTimer: null,
};

function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function isHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function displayUrl(value: string, max = 54): string {
  const short = value.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return short.length > max ? `${short.slice(0, max - 1)}…` : short;
}

function link(href: string, text: string): HTMLAnchorElement {
  const a = make('a', undefined, text);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

function showToast(message: string, error = false): void {
  const toast = byId('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.toggle('is-error', error);
  toast.hidden = false;
  if (state.toastTimer !== null) clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    toast.hidden = true;
    state.toastTimer = null;
  }, 3200);
}

async function loadData(): Promise<void> {
  const [settings, sources, caches, statuses, custom, stats] = await Promise.all([
    getSettings(),
    getSources(),
    getCaches(),
    getStatuses(),
    getCustomRules(),
    getStats(),
  ]);
  state.settings = settings;
  state.sources = sources;
  state.caches = caches;
  state.statuses = statuses;
  state.custom = custom;
  state.stats = stats;
}

function renderSettings(): void {
  document.querySelectorAll<HTMLButtonElement>('#panel-general [data-setting]').forEach((button) => {
    const key = button.dataset.setting as keyof Settings | undefined;
    if (key && key in state.settings) {
      button.setAttribute('aria-checked', String(Boolean(state.settings[key])));
    }
  });
}

function renderStats(): void {
  const big = byId('statsBig');
  if (big) big.textContent = formatNumber(state.stats.totalBlocked);
}

function latestCacheTime(): number | undefined {
  const times = state.sources
    .filter((source) => source.enabled)
    .map((source) => state.caches[source.id]?.fetchedAt)
    .filter((value): value is number => typeof value === 'number');
  return times.length ? Math.max(...times) : undefined;
}

function failedEnabledCount(): number {
  return state.sources.filter(
    (source) => source.enabled && state.statuses[source.id] && !state.statuses[source.id]!.ok,
  ).length;
}

function renderUpdate(): void {
  const button = byId<HTMLButtonElement>('updateNow');
  const status = byId('updateStatusOptions');
  if (button) {
    button.disabled = state.updateBusy;
    button.textContent = t(state.updateBusy ? 'updatingLists' : 'updateNow');
  }
  if (!status) return;
  status.classList.remove('is-error', 'is-ok');
  if (state.updateBusy) {
    status.textContent = '';
    return;
  }
  const failed = failedEnabledCount();
  if (failed) {
    status.textContent = t('listsFailed', [formatNumber(failed)]);
    status.classList.add('is-error');
    return;
  }
  const latest = latestCacheTime();
  status.textContent = t('recentUpdates', [latest ? formatRelative(latest) : t('listsNever')]);
  status.classList.add('is-ok');
}

function kindLabel(kind: ListKind): string {
  return t(kind === 'search' ? 'listKindSearch' : kind === 'youtube' ? 'listKindYoutube' : 'listKindMixed');
}

function renderLists(): void {
  const container = byId('listCards');
  const summary = byId('listSummary');
  if (!container) return;
  container.replaceChildren();
  const enabledCount = state.sources.filter((source) => source.enabled).length;
  if (summary) {
    summary.textContent = t('enabledListsCount', [
      formatNumber(enabledCount),
      formatNumber(state.sources.length),
    ]);
  }
  if (!enabledCount && state.sources.length) {
    container.appendChild(make('p', 'callout', t('noListsEnabled')));
  }

  for (const source of state.sources) {
    const cache = state.caches[source.id];
    const status = state.statuses[source.id];
    const card = make('article', 'list-card');
    if (!source.enabled) card.classList.add('is-off');

    const top = make('div', 'list-top');
    const titleWrap = make('div', 'list-title-wrap');
    const titleLine = make('div', 'list-title', source.name);
    const chips = make('div', 'list-chips');
    chips.appendChild(make('span', 'chip', kindLabel(source.kind)));
    if (source.license) chips.appendChild(make('span', 'chip', source.license));
    if (source.custom) chips.appendChild(make('span', 'chip chip-accent', t('sourceCustom')));
    else if (source.builtin) chips.appendChild(make('span', 'chip chip-accent', t('listBundled')));
    titleWrap.append(titleLine, chips);

    const toggle = make('button', 'ss-switch');
    toggle.type = 'button';
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-checked', String(source.enabled));
    toggle.setAttribute('aria-label', source.name);
    toggle.addEventListener('click', () => {
      void toggleSource(source.id);
    });
    top.append(titleWrap, toggle);

    const desc = make('p', 'list-desc', source.description || t('sourceCustom'));
    const meta = make('div', 'list-meta');
    if (cache) {
      meta.appendChild(make('span', undefined, t('listEntries', [formatNumber(cache.entryCount)])));
      meta.appendChild(make('span', undefined, formatRelative(cache.fetchedAt)));
      if (cache.bundled) meta.appendChild(make('span', undefined, t('listStatusBundled')));
    } else {
      meta.appendChild(make('span', undefined, t('listNever')));
    }
    if (status && !status.ok) {
      const error = make('span', 'is-error', t('listStatusError', [status.error || t('updateFailed')]));
      error.title = status.error || t('updateFailed');
      meta.appendChild(error);
    } else if (status?.fromBundled) {
      meta.appendChild(make('span', undefined, t('listStatusBundled')));
    }

    const links = make('div', 'list-links');
    if (isHttpUrl(source.homepage)) {
      links.appendChild(make('span', undefined, `${t('listSourceLabel')}:`));
      links.appendChild(link(source.homepage, displayUrl(source.homepage)));
    }
    if (isHttpUrl(source.url)) {
      links.appendChild(make('span', undefined, `${t('listUrlLabel')}:`));
      links.appendChild(link(source.url, displayUrl(source.url, 62)));
    }

    const actions = make('div', 'list-actions');
    const refresh = make('button', 'btn btn-sm', t('listRefresh'));
    refresh.type = 'button';
    refresh.disabled = state.updateBusy;
    refresh.addEventListener('click', () => {
      void refreshSources([source.id]);
    });
    actions.appendChild(refresh);
    if (source.custom) {
      const remove = make('button', 'btn btn-sm btn-ghost danger', t('listRemove'));
      remove.type = 'button';
      remove.disabled = state.updateBusy;
      remove.addEventListener('click', () => {
        void removeCustomSource(source.id);
      });
      actions.appendChild(remove);
    }

    card.append(top, desc, meta, links, actions);
    container.appendChild(card);
  }
}

function renderAll(includeRules = false): void {
  renderSettings();
  renderStats();
  renderUpdate();
  renderLists();
  if (includeRules) renderRules();
}

async function refreshSources(ids?: string[]): Promise<void> {
  if (state.updateBusy) return;
  state.updateBusy = true;
  renderUpdate();
  renderLists();
  let response: { ok?: boolean; results?: Array<{ ok: boolean }> } | undefined;
  try {
    response = (await ext.runtime.sendMessage(
      ids?.length ? { type: 'REFRESH_LISTS', sourceId: ids[0] } : { type: 'REFRESH_LISTS' },
    )) as typeof response;
  } catch {
    response = undefined;
  }
  state.updateBusy = false;
  await loadData();
  renderAll();
  if (!response?.ok) {
    showToast(t('updateFailed'), true);
    return;
  }
  const failures = (response.results ?? []).filter((result) => !result.ok).length;
  if (failures) showToast(t('listsFailed', [formatNumber(failures)]), true);
  else showToast(t('updateDone'));
}

async function toggleSource(sourceId: string): Promise<void> {
  const source = state.sources.find((item) => item.id === sourceId);
  if (!source) return;
  const nextEnabled = !source.enabled;
  await saveSources(state.sources.map((item) => (item.id === sourceId ? { ...item, enabled: nextEnabled } : item)));
  await loadData();
  renderAll();
  if (nextEnabled) {
    const cache = state.caches[sourceId];
    const stale = !cache || Date.now() - cache.fetchedAt > 12 * 60 * 60 * 1000;
    if (stale && source.url) await refreshSources([sourceId]);
  }
}

async function removeCustomSource(sourceId: string): Promise<void> {
  if (!confirm(t('listRemoveConfirm'))) return;
  await deleteSourceData(sourceId);
  await loadData();
  renderAll();
  showToast(t('settingsSaved'));
}

function requestHostPermission(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const origin = `${new URL(url).origin}/*`;
      ext.permissions.request({ origins: [origin] }, (granted) => resolve(Boolean(granted)));
    } catch {
      resolve(false);
    }
  });
}

function setAddListStatus(message: string, error = false): void {
  const status = byId('addListStatus');
  if (!status) return;
  status.textContent = message;
  status.classList.toggle('is-error', error);
}

async function addCustomList(): Promise<void> {
  const nameInput = byId<HTMLInputElement>('addListName');
  const urlInput = byId<HTMLInputElement>('addListUrl');
  if (!nameInput || !urlInput) return;
  const rawUrl = urlInput.value.trim();
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    setAddListStatus(t('addListBadUrl'), true);
    return;
  }
  if (parsed.protocol !== 'https:') {
    setAddListStatus(t('addListBadUrl'), true);
    return;
  }
  if (state.sources.some((source) => source.url === rawUrl)) {
    setAddListStatus(t('addListDuplicate'), true);
    return;
  }
  setAddListStatus(t('addListAdded'));
  const granted = await requestHostPermission(rawUrl);
  if (!granted) {
    setAddListStatus(t('addListPermission'), true);
    return;
  }

  let id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  while (state.sources.some((source) => source.id === id)) {
    id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }
  const name = nameInput.value.trim() || parsed.hostname;
  const source: ListSource = {
    id,
    name,
    description: t('sourceCustom'),
    kind: 'mixed',
    format: 'auto',
    enabled: true,
    custom: true,
    url: rawUrl,
  };
  await saveSources([...state.sources, source]);
  nameInput.value = '';
  urlInput.value = '';
  await loadData();
  renderAll();
  await refreshSources([id]);
}

function renderRules(): void {
  const fields: Array<[string, string[]]> = [
    ['rulesBlockedDomains', state.custom.blockedDomains],
    ['rulesAllowedDomains', state.custom.allowedDomains],
    ['rulesBlockedChannels', state.custom.blockedChannels],
    ['rulesAllowedChannels', state.custom.allowedChannels],
  ];
  for (const [id, values] of fields) {
    const field = byId<HTMLTextAreaElement>(id);
    if (field) field.value = values.join('\n');
  }
  const error = byId('rulesError');
  if (error) {
    error.hidden = true;
    error.textContent = '';
  }
  const status = byId('rulesStatus');
  if (status) status.textContent = '';
}

function linesOf(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
}

function canonicalDomains(text: string): { values: string[]; errors: string[] } {
  const values: string[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  linesOf(text).forEach((line, index) => {
    const pattern = parseDomainPattern(line);
    if (!pattern) {
      errors.push(`line ${index + 1}: ${line}`);
      return;
    }
    const value = pattern.path ? `${pattern.host}${pattern.path}` : pattern.host;
    if (!seen.has(value)) {
      seen.add(value);
      values.push(value);
    }
  });
  return { values, errors };
}

function canonicalChannels(text: string): { values: string[]; errors: string[] } {
  const values: string[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  linesOf(text).forEach((line, index) => {
    const parsed = channelFromUrlOrText(line);
    const value = parsed?.channelId || parsed?.handle || normalizeChannelId(line) || normalizeHandle(line);
    if (!value) {
      errors.push(`line ${index + 1}: ${line}`);
      return;
    }
    if (!seen.has(value)) {
      seen.add(value);
      values.push(value);
    }
  });
  return { values, errors };
}

async function saveRules(): Promise<void> {
  const blockedDomains = canonicalDomains(byId<HTMLTextAreaElement>('rulesBlockedDomains')?.value ?? '');
  const allowedDomains = canonicalDomains(byId<HTMLTextAreaElement>('rulesAllowedDomains')?.value ?? '');
  const blockedChannels = canonicalChannels(byId<HTMLTextAreaElement>('rulesBlockedChannels')?.value ?? '');
  const allowedChannels = canonicalChannels(byId<HTMLTextAreaElement>('rulesAllowedChannels')?.value ?? '');

  const errors = [
    ...blockedDomains.errors,
    ...allowedDomains.errors,
    ...blockedChannels.errors,
    ...allowedChannels.errors,
  ];
  const errorBox = byId('rulesError');
  const status = byId('rulesStatus');
  if (errors.length) {
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = errors.slice(0, 12).join('\n');
    }
    if (status) {
      status.textContent = t('rulesSaveFailed');
      status.classList.remove('is-ok');
      status.classList.add('is-error');
    }
    return;
  }

  state.custom = await saveCustomRules({
    blockedDomains: blockedDomains.values,
    allowedDomains: allowedDomains.values,
    blockedChannels: blockedChannels.values,
    allowedChannels: allowedChannels.values,
  });
  if (errorBox) {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }
  if (status) {
    status.textContent = t('rulesSaved');
    status.classList.remove('is-error');
    status.classList.add('is-ok');
  }
  renderRules();
  if (status) {
    status.textContent = t('rulesSaved');
    status.classList.remove('is-error');
    status.classList.add('is-ok');
  }
  showToast(t('rulesSaved'));
}

function exportData(): void {
  const payload = {
    app: 'slopsieve',
    format: 1,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    settings: state.settings,
    customRules: state.custom,
    listStates: state.sources.map((source) => ({ id: source.id, enabled: source.enabled })),
    customSources: state.sources.filter((source) => source.custom),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'slopsieve-settings.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

async function importData(file: File): Promise<void> {
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(await file.text()) as Record<string, unknown>;
  } catch {
    showToast(t('importFailed'), true);
    return;
  }
  if (!payload || payload.app !== 'slopsieve') {
    showToast(t('importFailed'), true);
    return;
  }

  const importedSettings = (payload.settings ?? {}) as Record<string, unknown>;
  const nextSettings: Settings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS) as Array<keyof Settings>) {
    if (typeof importedSettings[key] === 'boolean') nextSettings[key] = importedSettings[key] as boolean;
  }

  const importedRules = (payload.customRules ?? {}) as Record<string, unknown>;
  const nextRules: CustomRules = {
    blockedDomains: sanitizeStringArray(importedRules.blockedDomains),
    allowedDomains: sanitizeStringArray(importedRules.allowedDomains),
    blockedChannels: sanitizeStringArray(importedRules.blockedChannels),
    allowedChannels: sanitizeStringArray(importedRules.allowedChannels),
  };

  const listStates = Array.isArray(payload.listStates) ? payload.listStates : [];
  const nextSources: ListSource[] = defaultSources().map((source) => {
    const saved = listStates.find(
      (entry): entry is { id: string; enabled: boolean } =>
        Boolean(entry) &&
        typeof entry === 'object' &&
        (entry as { id?: unknown }).id === source.id &&
        typeof (entry as { enabled?: unknown }).enabled === 'boolean',
    );
    return saved ? { ...source, enabled: saved.enabled } : source;
  });
  const usedIds = new Set(nextSources.map((source) => source.id));

  const customSources = Array.isArray(payload.customSources) ? payload.customSources : [];
  for (const raw of customSources) {
    if (!raw || typeof raw !== 'object') continue;
    const value = raw as Record<string, unknown>;
    if (typeof value.url !== 'string' || !/^https:\/\//i.test(value.url)) continue;
    let id = typeof value.id === 'string' && value.id.startsWith('custom-') ? value.id : `custom-${Date.now().toString(36)}`;
    while (usedIds.has(id)) id = `${id}-${Math.random().toString(36).slice(2, 5)}`;
    usedIds.add(id);
    const kind: ListKind = value.kind === 'search' || value.kind === 'youtube' ? value.kind : 'mixed';
    const format: RuleFormat =
      value.format === 'slopsieve-json' ||
      value.format === 'ublacklist' ||
      value.format === 'ublock' ||
      value.format === 'youtube-channels'
        ? value.format
        : 'auto';
    nextSources.push({
      id,
      name: typeof value.name === 'string' && value.name.trim() ? value.name.trim() : new URL(value.url).hostname,
      description: typeof value.description === 'string' ? value.description : t('sourceCustom'),
      kind,
      format,
      enabled: value.enabled !== false,
      custom: true,
      url: value.url,
      ...(typeof value.homepage === 'string' && isHttpUrl(value.homepage) ? { homepage: value.homepage } : {}),
    });
  }

  await saveSettings(nextSettings);
  await saveCustomRules(nextRules);
  await saveSources(nextSources);
  await loadData();
  renderAll(true);
  showToast(t('importDone'));
  void refreshSources();
}

async function toggleSetting(key: keyof Settings): Promise<void> {
  const next = !state.settings[key];
  state.settings = await saveSettings({ [key]: next } as Partial<Settings>);
  renderSettings();
}

async function resetCounters(): Promise<void> {
  if (!confirm(t('resetStatsConfirm'))) return;
  await resetStats();
  state.stats = await getStats();
  renderStats();
}

function setTab(tab: TabName, focus = false): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>('.tab[data-tab]');
  tabs.forEach((button) => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    if (active && focus) button.focus();
  });
  document.querySelectorAll<HTMLElement>('.tab-panel').forEach((panel) => {
    panel.hidden = panel.id !== `panel-${tab}`;
  });
  try {
    history.replaceState(null, '', `#${tab}`);
  } catch {
    // extension pages can restrict history in some browsers
  }
}

function setupTabs(): void {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tab[data-tab]'));
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      setTab(button.dataset.tab as TabName);
    });
    button.addEventListener('keydown', (event) => {
      const current = buttons.indexOf(button);
      let next = current;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (current + 1) % buttons.length;
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (current - 1 + buttons.length) % buttons.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = buttons.length - 1;
      else return;
      event.preventDefault();
      const target = buttons[next];
      if (target) {
        setTab(target.dataset.tab as TabName, true);
      }
    });
  });
  const hash = location.hash.replace('#', '') as TabName;
  setTab(hash === 'lists' || hash === 'rules' || hash === 'about' ? hash : 'general');
}

function setupLinks(): void {
  const setHref = (id: string, href: string): void => {
    const element = document.querySelector<HTMLAnchorElement>(`#${id}`);
    if (element) element.href = href;
  };
  setHref('brandHome', HOMEPAGE);
  setHref('githubLink', GITHUB_URL);
  setHref('aboutSource', GITHUB_URL);
  setHref('aboutLists', `${GITHUB_URL}/blob/main/docs/LISTS.md`);
  setHref('aboutHome', HOMEPAGE);
  const sideVersion = byId('sideVersion');
  if (sideVersion) sideVersion.textContent = `v${VERSION}`;
  const aboutVersion = byId('aboutVersion');
  if (aboutVersion) aboutVersion.textContent = `${t('aboutVersion')} ${VERSION}`;
}

function bindEvents(): void {
  document.querySelectorAll<HTMLButtonElement>('#panel-general [data-setting]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.setting as keyof Settings | undefined;
      if (key) void toggleSetting(key);
    });
  });
  byId('updateNow')?.addEventListener('click', () => void refreshSources());
  byId('resetStats')?.addEventListener('click', () => void resetCounters());
  byId('addListForm')?.addEventListener('submit', (event) => {
    event.preventDefault();
    void addCustomList();
  });
  byId('saveRules')?.addEventListener('click', () => void saveRules());
  byId('exportData')?.addEventListener('click', () => exportData());
  const importButton = byId('importData');
  const importFile = byId<HTMLInputElement>('importFile');
  importButton?.addEventListener('click', () => importFile?.click());
  importFile?.addEventListener('change', () => {
    const file = importFile.files?.[0];
    importFile.value = '';
    if (file) void importData(file);
  });
}

async function init(): Promise<void> {
  applyI18n(document);
  setupLinks();
  setupTabs();
  bindEvents();
  try {
    await loadData();
  } catch (error) {
    console.error('[SlopSieve] options failed to load:', error);
  }
  renderAll(true);

  ext.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes.stats) {
      void getStats().then((stats) => {
        state.stats = stats;
        renderStats();
      });
      return;
    }
    if (changes.listCache || changes.listStatus || changes.sources || changes.settings || changes.customRules) {
      // Do not re-render the rules textareas here: the user may be typing in them.
      void loadData().then(() => {
        renderSettings();
        renderUpdate();
        renderLists();
      });
    }
  });
}

void init().catch((error) => {
  console.error('[SlopSieve] options init failed:', error);
});
