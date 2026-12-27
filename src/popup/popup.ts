import {
  buildAllowedChannels,
  buildIndex,
  isDomainAllowed,
  matchChannel,
  matchDomainParts,
  parseAllowPatterns,
} from '../lib/match';
import { scanDisclosures } from '../lib/disclosure';
import { REPO } from '../lib/env';
import {
  applyI18n,
  countText,
  formatNumber,
  formatRelative,
  t,
} from '../lib/i18n';
import {
  channelFromUrlOrText,
  normalizeChannelId,
  normalizeHandle,
  normalizeHost,
  parseDomainPattern,
} from '../lib/normalize';
import { probePage } from '../lib/probe';
import {
  buildCopyText,
  buildReportUrl,
  type ReportInput,
} from '../lib/report';
import {
  ext,
  getCaches,
  getCustomRules,
  getSettings,
  getSources,
  getStats,
  getStatuses,
  saveCustomRules,
  saveSettings,
} from '../lib/storage';
import type {
  CustomRules,
  DisclosureSignal,
  ListCache,
  ListSource,
  ListStatus,
  PageInfo,
  PageProbe,
  PageType,
  SearchEngine,
  Settings,
  SieveIndex,
  Stats,
} from '../lib/types';

const SETTING_KEYS: Array<keyof Settings> = [
  'enabled',
  'hideAiOverviews',
  'blockSearchResults',
  'blockYouTube',
  'hideShorts',
  'showToast',
  'showDisclosureLabels',
];

const ENGINE_LABELS: Record<SearchEngine, string> = {
  google: 'Google',
  bing: 'Bing',
  duckduckgo: 'DuckDuckGo',
  brave: 'Brave',
  startpage: 'Startpage',
  ecosia: 'Ecosia',
  qwant: 'Qwant',
  mojeek: 'Mojeek',
  yandex: 'Yandex',
  kagi: 'Kagi',
};

interface PageDetails {
  signals: DisclosureSignal[];
  metaSignals: string[];
  activeTabId?: number;
  activeTabUrl?: string;
  unavailable?: boolean;
  note?: string;
}

interface State {
  settings: Settings;
  sources: ListSource[];
  caches: Record<string, ListCache>;
  statuses: Record<string, ListStatus>;
  custom: CustomRules;
  stats: Stats;
  index: SieveIndex;
  allowedDomains: ReturnType<typeof parseAllowPatterns>;
  allowedChannels: ReturnType<typeof buildAllowedChannels>;
  pageInfo: PageInfo | null;
  details: PageDetails;
  updateBusy: boolean;
  activeTabId?: number;
  activeTabUrl?: string;
}

const state: State = {
  settings: {
    enabled: true,
    hideAiOverviews: true,
    blockSearchResults: true,
    blockYouTube: true,
    hideShorts: true,
    showToast: true,
    showDisclosureLabels: true,
  },
  sources: [],
  caches: {},
  statuses: {},
  custom: {
    blockedDomains: [],
    allowedDomains: [],
    blockedChannels: [],
    allowedChannels: [],
  },
  stats: { totalBlocked: 0, byDay: {}, breakdown: {} },
  index: { domainRules: [], channelGroups: [] },
  allowedDomains: [],
  allowedChannels: { ids: new Set(), handles: new Set() },
  pageInfo: null,
  details: { signals: [], metaSignals: [] },
  updateBusy: false,
};

function $(id: string): HTMLElement | null {
  return document.getElementById(id);
}

function makeButton(label: string, className: string, onClick: () => void | Promise<void>): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `btn ${className}`.trim();
  button.textContent = label;
  button.addEventListener('click', () => {
    void Promise.resolve(onClick()).catch((error) => {
      console.error('[SlopSieve] popup action failed:', error);
      setNote(t('addListFailed'));
    });
  });
  return button;
}

function setNote(note: string): void {
  state.details.note = note;
  const el = $('probeNote');
  if (el) {
    el.hidden = !note;
    el.textContent = note;
  }
}

function rebuildDerived(): void {
  state.index = buildIndex(state.sources, state.caches, state.custom);
  state.allowedDomains = parseAllowPatterns(state.custom.allowedDomains);
  state.allowedChannels = buildAllowedChannels(state.custom.allowedChannels);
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
  rebuildDerived();
}

function sourceName(sourceId: string): string {
  if (sourceId === 'custom') return t('sourceCustom');
  return state.sources.find((source) => source.id === sourceId)?.name ?? sourceId;
}

function currentReport(): ReportInput | null {
  const info = state.pageInfo;
  if (!info) return null;
  if (info.channel && (info.channel.handle || info.channel.channelId)) {
    const channelUrl = info.channel.handle
      ? `https://www.youtube.com/${info.channel.handle}`
      : `https://www.youtube.com/channel/${info.channel.channelId}`;
    return {
      repo: REPO,
      url: channelUrl,
      kind: 'channel',
      ...(info.channel.name ? { channelName: info.channel.name } : {}),
      ...(info.channel.handle ? { handle: info.channel.handle } : {}),
      ...(info.channel.channelId ? { channelId: info.channel.channelId } : {}),
    };
  }
  if (info.pageType === 'search' || info.pageType === 'youtube') return null;
  return {
    repo: REPO,
    url: info.url,
    ...(info.siteBlocked ? { kind: 'site' as const } : { kind: 'page' as const }),
  };
}

async function openReport(): Promise<void> {
  const report = currentReport();
  if (!report) return;
  await ext.tabs.create({ url: buildReportUrl(report) });
}

async function copyReport(): Promise<void> {
  const report = currentReport();
  if (!report) return;
  try {
    await navigator.clipboard.writeText(buildCopyText(report));
    setNote(t('reportCopied'));
  } catch {
    setNote(t('reportCopyFailed'));
  }
}

function channelMatchesRaw(raw: string, channel: { channelId?: string; handle?: string }): boolean {
  const id = normalizeChannelId(raw);
  if (id) return Boolean(channel.channelId) && id === channel.channelId;
  const handle = normalizeHandle(raw);
  if (handle) return Boolean(channel.handle) && handle === channel.handle;
  const parsed = channelFromUrlOrText(raw);
  if (!parsed) return false;
  return (
    (Boolean(channel.channelId) && parsed.channelId === channel.channelId) ||
    (Boolean(channel.handle) && parsed.handle === channel.handle)
  );
}

function removeChannelFrom(list: string[], channel: { channelId?: string; handle?: string }): string[] {
  return list.filter((raw) => !channelMatchesRaw(raw, channel));
}

function addChannelValue(list: string[], channel: { channelId?: string; handle?: string }): string[] {
  const value = channel.channelId || channel.handle;
  if (!value) return list;
  return list.includes(value) ? list : [...list, value];
}

async function applyCustomPatch(patch: Partial<CustomRules>): Promise<void> {
  state.custom = await saveCustomRules(patch);
  rebuildDerived();
}

async function blockSite(): Promise<void> {
  const info = state.pageInfo;
  if (!info) return;
  const host = normalizeHost(info.host);
  if (!host) return;
  const blockedDomains = state.custom.blockedDomains.includes(host)
    ? state.custom.blockedDomains
    : [...state.custom.blockedDomains, host];
  await applyCustomPatch({ blockedDomains });
  info.siteBlocked = { pattern: host, sourceId: 'custom', reason: 'Blocked by you' };
  info.siteAllowed = false;
  setNote(t('blockSiteNote'));
  renderPageCard();
}

async function allowSite(): Promise<void> {
  const info = state.pageInfo;
  if (!info) return;
  const host = normalizeHost(info.host);
  if (!host) return;
  const allowedDomains = state.custom.allowedDomains.filter((raw) => {
    const pattern = parseDomainPattern(raw);
    return pattern?.host !== host;
  });
  allowedDomains.push(host);
  await applyCustomPatch({ allowedDomains });
  info.siteAllowed = true;
  info.siteBlocked = null;
  renderPageCard();
}

async function stopAllowingSite(): Promise<void> {
  const info = state.pageInfo;
  if (!info) return;
  const host = normalizeHost(info.host);
  const allowedDomains = state.custom.allowedDomains.filter((raw) => {
    const pattern = parseDomainPattern(raw);
    return pattern?.host !== host;
  });
  await applyCustomPatch({ allowedDomains });
  info.siteAllowed = false;
  try {
    const pathname = new URL(info.url).pathname;
    const rule = matchDomainParts(state.index, info.host, pathname, state.allowedDomains);
    info.siteBlocked = rule
      ? {
          pattern: rule.path ? `${rule.host}${rule.path}` : rule.host,
          sourceId: rule.sourceId,
          reason: rule.reason,
        }
      : null;
  } catch {
    info.siteBlocked = null;
  }
  renderPageCard();
}

async function blockChannel(): Promise<void> {
  const info = state.pageInfo;
  const channel = info?.channel;
  if (!info || !channel) return;
  const blockedChannels = addChannelValue(state.custom.blockedChannels, channel);
  const allowedChannels = removeChannelFrom(state.custom.allowedChannels, channel);
  await applyCustomPatch({ blockedChannels, allowedChannels });
  channel.allowed = false;
  channel.blockedBy = { sourceId: 'custom', pattern: channel.channelId || channel.handle || 'custom' };
  renderPageCard();
}

async function allowChannel(): Promise<void> {
  const info = state.pageInfo;
  const channel = info?.channel;
  if (!info || !channel) return;
  const allowedChannels = addChannelValue(state.custom.allowedChannels, channel);
  const blockedChannels = removeChannelFrom(state.custom.blockedChannels, channel);
  await applyCustomPatch({ allowedChannels, blockedChannels });
  channel.allowed = true;
  channel.blockedBy = null;
  renderPageCard();
}

async function stopAllowingChannel(): Promise<void> {
  const info = state.pageInfo;
  const channel = info?.channel;
  if (!info || !channel) return;
  const allowedChannels = removeChannelFrom(state.custom.allowedChannels, channel);
  await applyCustomPatch({ allowedChannels });
  channel.allowed = false;
  channel.blockedBy = matchChannel(state.index, channel, state.allowedChannels)
    ? {
        sourceId: matchChannel(state.index, channel, state.allowedChannels)!.sourceId,
        pattern: matchChannel(state.index, channel, state.allowedChannels)!.pattern,
      }
    : null;
  renderPageCard();
}

async function toggleHidden(): Promise<void> {
  const info = state.pageInfo;
  if (!info || !state.activeTabId) return;
  const next = !info.revealed;
  try {
    await ext.tabs.sendMessage(state.activeTabId, { type: 'SET_REVEALED', revealed: next });
    info.revealed = next;
  } catch {
    // The page may have navigated since the popup opened.
  }
  renderPageCard();
}

async function toggleSetting(key: keyof Settings): Promise<void> {
  const next = !state.settings[key];
  state.settings = await saveSettings({ [key]: next } as Partial<Settings>);
  renderPower();
  renderSwitches();
  window.setTimeout(() => {
    void fetchPageInfo();
  }, 300);
}

function buildGenericPageInfo(probe: PageProbe): PageInfo {
  let host = '';
  let pathname = '/';
  try {
    const url = new URL(probe.url);
    host = url.hostname;
    pathname = url.pathname;
  } catch {
    host = '';
  }
  const rule = matchDomainParts(state.index, host, pathname, state.allowedDomains);
  return {
    url: probe.url,
    host,
    pageType: 'article',
    hidden: { aiOverviews: 0, searchResults: 0, youtubeVideos: 0, shorts: 0 },
    hiddenTotal: 0,
    revealed: false,
    enabled: state.settings.enabled,
    siteBlocked: rule
      ? {
          pattern: rule.path ? `${rule.host}${rule.path}` : rule.host,
          sourceId: rule.sourceId,
          reason: rule.reason,
        }
      : null,
    siteAllowed: isDomainAllowed(host, pathname, state.allowedDomains),
  };
}

async function fetchPageInfo(): Promise<void> {
  let tab: chrome.tabs.Tab | undefined;
  try {
    [tab] = await ext.tabs.query({ active: true, currentWindow: true });
  } catch {
    tab = undefined;
  }
  state.activeTabId = tab?.id;
  state.activeTabUrl = tab?.url;
  state.details = { signals: [], metaSignals: [], ...(tab?.id ? { activeTabId: tab.id } : {}), ...(tab?.url ? { activeTabUrl: tab.url } : {}) };

  if (!tab?.id || !tab.url || !/^https?:\/\//i.test(tab.url)) {
    state.pageInfo = null;
    state.details.unavailable = true;
    renderPageCard();
    return;
  }

  let contentInfo: PageInfo | null = null;
  for (let attempt = 0; attempt < 2 && !contentInfo; attempt++) {
    try {
      contentInfo = (await ext.tabs.sendMessage(tab.id, { type: 'GET_PAGE_INFO' })) as PageInfo;
    } catch {
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 80));
    }
  }

  if (contentInfo) {
    state.pageInfo = contentInfo;
    renderPageCard();
    return;
  }

  try {
    const results = await ext.scripting.executeScript({
      target: { tabId: tab.id },
      func: probePage,
    });
    const probe = results[0]?.result as PageProbe | undefined;
    if (!probe) throw new Error('Page probe returned no data');
    state.pageInfo = buildGenericPageInfo(probe);
    if (state.settings.showDisclosureLabels) {
      state.details.signals = scanDisclosures([probe.title, probe.description, probe.text].join('\n'));
      state.details.metaSignals = probe.metaSignals;
    }
    renderPageCard();
  } catch {
    state.pageInfo = null;
    state.details.unavailable = true;
    renderPageCard();
  }
}

function renderPower(): void {
  const toggle = $('masterToggle');
  const title = $('statusTitle');
  const desc = $('statusDesc');
  if (toggle) toggle.setAttribute('aria-checked', String(state.settings.enabled));
  if (title) title.textContent = t(state.settings.enabled ? 'statusOn' : 'statusOff');
  if (desc) desc.textContent = t(state.settings.enabled ? 'statusOnDesc' : 'statusOffDesc');
}

function renderSwitches(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-setting]').forEach((button) => {
    const key = button.dataset.setting as keyof Settings | undefined;
    if (!key || !SETTING_KEYS.includes(key)) return;
    button.setAttribute('aria-checked', String(Boolean(state.settings[key])));
  });
}

function renderStats(): void {
  const line = $('statsLine');
  if (!line) return;
  line.textContent = countText('statsTotalOne', 'statsTotal', state.stats.totalBlocked);
}

function renderUpdateStatus(override?: { text: string; error?: boolean }): void {
  const button = $('updateLists') as HTMLButtonElement | null;
  const label = $('updateLabel');
  const status = $('updateStatus');
  if (button) button.disabled = state.updateBusy;
  if (label) label.textContent = t(state.updateBusy ? 'updatingLists' : 'updateLists');
  if (!status) return;
  status.classList.remove('is-error');
  if (override) {
    status.textContent = override.text;
    if (override.error) status.classList.add('is-error');
    return;
  }
  if (state.updateBusy) {
    status.textContent = '';
    return;
  }
  const enabled = state.sources.filter((source) => source.enabled);
  const failed = enabled.filter((source) => state.statuses[source.id] && !state.statuses[source.id]!.ok);
  if (failed.length) {
    status.textContent = t('listsFailed', [formatNumber(failed.length)]);
    status.classList.add('is-error');
    return;
  }
  const timestamps = enabled
    .map((source) => state.caches[source.id]?.fetchedAt)
    .filter((value): value is number => typeof value === 'number');
  if (!timestamps.length) {
    status.textContent = t('listsNever');
    return;
  }
  status.textContent = `${t('navLists')} · ${formatRelative(Math.max(...timestamps))}`;
}

function renderPageCard(): void {
  const info = state.pageInfo;
  const eyebrow = $('pageEyebrow');
  const host = $('pageHost');
  const summary = $('pageSummary');
  const actions = $('pageActions');
  const signals = $('signals');
  const note = $('probeNote');
  if (!eyebrow || !host || !summary || !actions || !signals || !note) return;
  actions.replaceChildren();
  signals.replaceChildren();
  signals.hidden = true;
  note.hidden = true;
  note.textContent = '';
  summary.classList.remove('is-muted');
  host.textContent = '';

  if (!info) {
    eyebrow.textContent = t('thisPage');
    summary.textContent = state.details.unavailable ? t('popupUnavailable') : t('pageChecking');
    summary.classList.add('is-muted');
    return;
  }

  const type =
    info.pageType === 'search'
      ? t('pageTypeSearch')
      : info.pageType === 'youtube'
        ? t('pageTypeYoutube')
        : info.pageType === 'article'
          ? t('pageTypeSite')
          : t('pageTypeOther');
  eyebrow.textContent =
    info.pageType === 'search' && info.searchEngine
      ? `${type} · ${ENGINE_LABELS[info.searchEngine]}`
      : type;
  host.textContent =
    info.pageType === 'youtube' && info.channel
      ? info.channel.handle || info.channel.name || info.host.replace(/^www\./, '')
      : info.host.replace(/^www\./, '');

  if (!info.enabled) {
    summary.textContent = t('statusOffDesc');
    summary.classList.add('is-muted');
    return;
  }

  if (info.hiddenTotal > 0) {
    summary.textContent = countText('hiddenSummaryOne', 'hiddenSummary', info.hiddenTotal);
  } else if (info.channel) {
    if (info.channel.allowed) {
      summary.textContent = t('channelAllowed');
      summary.classList.add('is-muted');
    } else if (info.channel.blockedBy) {
      summary.textContent = t('channelListedBy', [sourceName(info.channel.blockedBy.sourceId)]);
    } else {
      summary.textContent = t('channelClean');
      summary.classList.add('is-muted');
    }
  } else if (info.siteAllowed) {
    summary.textContent = t('siteAllowed');
    summary.classList.add('is-muted');
  } else if (info.siteBlocked) {
    summary.textContent = t('siteListedBy', [sourceName(info.siteBlocked.sourceId)]);
  } else if (info.pageType === 'search' || info.pageType === 'youtube') {
    summary.textContent = t('nothingHidden');
    summary.classList.add('is-muted');
  } else {
    summary.textContent = t('siteClean');
    summary.classList.add('is-muted');
  }

  if ((info.pageType === 'search' || info.pageType === 'youtube') && info.hiddenTotal > 0) {
    actions.appendChild(
      makeButton(info.revealed ? t('hideAgain') : t('showHidden'), info.revealed ? 'btn-ghost' : 'btn-accent', toggleHidden),
    );
  }

  if (info.channel) {
    const channel = info.channel;
    if (channel.allowed) {
      actions.appendChild(makeButton(t('stopAllowing'), 'btn-ghost', stopAllowingChannel));
    } else if (channel.blockedBy) {
      actions.appendChild(makeButton(t('allowChannel'), 'btn-ghost', allowChannel));
    } else if (channel.channelId || channel.handle) {
      actions.appendChild(makeButton(t('blockChannel'), 'btn-ghost', blockChannel));
    }
  }

  if (info.pageType !== 'search' && info.pageType !== 'youtube') {
    if (info.siteAllowed) {
      actions.appendChild(makeButton(t('stopAllowing'), 'btn-ghost', stopAllowingSite));
    } else if (info.siteBlocked) {
      actions.appendChild(makeButton(t('allowSite'), 'btn-ghost', allowSite));
    } else {
      actions.appendChild(makeButton(t('blockSite'), 'btn-ghost', blockSite));
    }
  }

  const report = currentReport();
  if (report) {
    actions.appendChild(makeButton(t('reportSlop'), 'btn-ghost', openReport));
    actions.appendChild(makeButton(t('copyReport'), 'btn-ghost', copyReport));
  }

  if (state.details.signals.length || state.details.metaSignals.length) {
    signals.hidden = false;
    if (state.details.signals.length) {
      const label = document.createElement('div');
      label.className = 'signal-label';
      label.textContent = t('disclosureFound');
      signals.appendChild(label);
      for (const signal of state.details.signals.slice(0, 3)) {
        const item = document.createElement('div');
        item.className = 'signal';
        const phrase = document.createElement('div');
        phrase.className = 'signal-label';
        phrase.textContent = signal.phrase;
        const context = document.createElement('div');
        context.className = 'signal-context';
        context.textContent = signal.context;
        item.append(phrase, context);
        signals.appendChild(item);
      }
    }
    if (state.details.metaSignals.length) {
      const label = document.createElement('div');
      label.className = 'signal-label';
      label.textContent = t('metaFound');
      signals.appendChild(label);
      for (const meta of state.details.metaSignals.slice(0, 3)) {
        const item = document.createElement('div');
        item.className = 'meta-signal';
        item.textContent = meta;
        signals.appendChild(item);
      }
    }
  }

  if (state.details.note) {
    note.hidden = false;
    note.textContent = state.details.note;
  }
}

async function updateLists(): Promise<void> {
  if (state.updateBusy) return;
  state.updateBusy = true;
  setNote('');
  renderUpdateStatus();
  let response: { ok?: boolean; results?: Array<{ ok: boolean }> } | undefined;
  try {
    response = (await ext.runtime.sendMessage({ type: 'REFRESH_LISTS' })) as typeof response;
  } catch {
    response = undefined;
  }
  state.updateBusy = false;
  await loadData();
  if (!response?.ok) {
    renderUpdateStatus({ text: t('updateFailed'), error: true });
  } else {
    const failures = (response.results ?? []).filter((result) => !result.ok).length;
    if (failures) renderUpdateStatus({ text: t('listsFailed', [formatNumber(failures)]), error: true });
    else renderUpdateStatus({ text: t('updateDone') });
  }
  renderPower();
  renderSwitches();
  renderStats();
  window.setTimeout(() => {
    void fetchPageInfo();
  }, 350);
}

function bindEvents(): void {
  $('masterToggle')?.addEventListener('click', () => void toggleSetting('enabled'));
  document.querySelectorAll<HTMLButtonElement>('[data-setting]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.setting as keyof Settings | undefined;
      if (key && SETTING_KEYS.includes(key)) void toggleSetting(key);
    });
  });
  $('openSettings')?.addEventListener('click', () => {
    void ext.runtime.openOptionsPage();
  });
  $('updateLists')?.addEventListener('click', () => void updateLists());
}

async function init(): Promise<void> {
  applyI18n(document);
  bindEvents();
  const updateLabel = $('updateLabel');
  if (updateLabel) updateLabel.textContent = t('updateLists');
  try {
    await loadData();
  } catch (error) {
    console.error('[SlopSieve] popup failed to load data:', error);
  }
  renderPower();
  renderSwitches();
  renderStats();
  renderUpdateStatus();
  const summary = $('pageSummary');
  if (summary) {
    summary.textContent = t('pageChecking');
    summary.classList.add('is-muted');
  }
  await fetchPageInfo();
  // A list update can finish right after the popup opens; reflect its result.
  ext.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes.stats) {
      void getStats().then((stats) => {
        state.stats = stats;
        renderStats();
      });
    }
    if (changes.listCache || changes.listStatus) {
      void loadData().then(() => {
        renderUpdateStatus();
        void fetchPageInfo();
      });
    }
  });
}

void init().catch((error) => {
  console.error('[SlopSieve] popup init failed:', error);
});
