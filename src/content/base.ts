import {
  buildAllowedChannels,
  buildIndex,
  isDomainAllowed,
  matchDomainUrl,
  parseAllowPatterns,
} from '../lib/match';
import { countText, t } from '../lib/i18n';
import {
  DEFAULT_SETTINGS,
  ext,
  loadEngineData,
} from '../lib/storage';
import type {
  BlockKind,
  CustomRules,
  HiddenBreakdown,
  ListSource,
  PageInfo,
  PageType,
  Settings,
  SieveIndex,
  Stats,
} from '../lib/types';
import type { DomainPattern } from '../lib/normalize';
import { SieveToast } from './toast';

const STAT_KEY: Record<BlockKind, string> = {
  'ai-overview': 'ai-overviews',
  'search-result': 'search-results',
  'youtube-video': 'youtube-videos',
  shorts: 'shorts',
};

type AllowedChannelSets = { ids: Set<string>; handles: Set<string> };

/**
 * Shared behavior for the search and YouTube content scripts:
 * - loads settings + enabled lists into an index
 * - hides/unhides elements without touching the page's own DOM structure
 * - keeps a local count and exposes page status to the popup
 * - recalculates when lists or settings change
 */
export abstract class ContentController {
  protected settings: Settings = { ...DEFAULT_SETTINGS };
  protected sources: ListSource[] = [];
  protected custom: CustomRules = {
    blockedDomains: [],
    allowedDomains: [],
    blockedChannels: [],
    allowedChannels: [],
  };
  protected index: SieveIndex = { domainRules: [], channelGroups: [] };
  protected allowedDomains: DomainPattern[] = [];
  protected allowedChannels: AllowedChannelSets = { ids: new Set(), handles: new Set() };

  protected revealed = false;
  protected hiddenRecords = new Map<Element, BlockKind>();
  protected counted = new WeakSet<Element>();
  protected toast: SieveToast | null = null;
  protected toastDismissed = false;

  private scanTimer: number | null = null;
  private statsTimer: number | null = null;
  private pendingStats: Partial<Record<BlockKind, number>> = {};
  private observer: MutationObserver | null = null;
  private lastHref = '';
  private started = false;

  abstract init(): Promise<void>;
  protected abstract getPageType(): PageType;
  protected abstract scan(): void;

  protected async load(): Promise<void> {
    const data = await loadEngineData();
    this.settings = data.settings;
    this.sources = data.sources;
    this.custom = data.custom;
    this.index = buildIndex(data.sources, data.caches, data.custom);
    this.allowedDomains = parseAllowPatterns(data.custom.allowedDomains);
    this.allowedChannels = buildAllowedChannels(data.custom.allowedChannels);
  }

  protected async bootstrap(): Promise<void> {
    if (this.started) return;
    this.started = true;
    await this.load();
    this.lastHref = location.href;

    ext.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') return;
      if (
        changes.settings ||
        changes.sources ||
        changes.listCache ||
        changes.customRules
      ) {
        void this.onDataChanged();
      }
    });

    ext.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
      const msg = message as { type?: string; revealed?: boolean } | null;
      if (!msg || typeof msg.type !== 'string') return false;
      if (msg.type === 'GET_PAGE_INFO') {
        sendResponse(this.getPageInfo());
        return false;
      }
      if (msg.type === 'SET_REVEALED') {
        this.setRevealed(Boolean(msg.revealed));
        sendResponse({ ok: true });
        return false;
      }
      if (msg.type === 'RESCAN') {
        this.resetRecords();
        this.scheduleScan(0);
        sendResponse({ ok: true });
        return false;
      }
      return false;
    });

    this.observer = new MutationObserver(() => {
      this.scheduleScan(120);
    });
    this.observer.observe(document.documentElement, { childList: true, subtree: true });

    this.scheduleScan(0);
  }

  private async onDataChanged(): Promise<void> {
    const wasEnabled = this.settings.enabled;
    await this.load();
    if (!this.settings.enabled) {
      this.resetRecords();
      this.updateToast();
      return;
    }
    if (!wasEnabled && this.settings.enabled) this.revealed = false;
    // Existing matches may be stale after a list update; rebuild them.
    this.resetRecords();
    this.scheduleScan(60);
  }

  protected scheduleScan(delay = 120): void {
    if (this.scanTimer !== null) clearTimeout(this.scanTimer);
    this.scanTimer = window.setTimeout(() => {
      this.scanTimer = null;
      if (!this.settings.enabled) return;
      if (location.href !== this.lastHref) {
        this.lastHref = location.href;
        this.revealed = false;
        this.toastDismissed = false;
        this.resetRecords();
        this.onNavigation();
      }
      this.pruneDetached();
      this.scan();
      this.updateToast();
    }, delay);
  }

  protected onNavigation(): void {
    // Subclasses can clear route-specific UI state here.
  }

  protected pruneDetached(): void {
    for (const element of Array.from(this.hiddenRecords.keys())) {
      if (!element.isConnected) this.hiddenRecords.delete(element);
    }
  }

  protected recordHidden(element: Element, kind: BlockKind): boolean {
    if (!this.settings.enabled) return false;
    if (this.hiddenRecords.has(element)) return false;
    this.hiddenRecords.set(element, kind);

    if (!this.counted.has(element)) {
      this.counted.add(element);
      this.pendingStats[kind] = (this.pendingStats[kind] ?? 0) + 1;
      this.toastDismissed = false;
      this.scheduleStatsFlush();
    }

    this.applyVisibility(element);
    return true;
  }

  private applyVisibility(element: Element): void {
    const hide = this.settings.enabled && !this.revealed;
    element.classList.toggle('slopsieve-hidden', hide);
  }

  protected revealAll(): void {
    this.revealed = true;
    this.applyAllVisibility();
  }

  protected hideAllAgain(): void {
    this.revealed = false;
    this.applyAllVisibility();
  }

  private applyAllVisibility(): void {
    for (const element of this.hiddenRecords.keys()) this.applyVisibility(element);
  }

  protected resetRecords(): void {
    for (const element of this.hiddenRecords.keys()) {
      element.classList.remove('slopsieve-hidden');
    }
    this.hiddenRecords.clear();
  }

  protected setRevealed(revealed: boolean): void {
    if (revealed) this.revealAll();
    else this.hideAllAgain();
    this.updateToast();
  }

  protected getCounts(): { breakdown: HiddenBreakdown; total: number } {
    const breakdown: HiddenBreakdown = {
      aiOverviews: 0,
      searchResults: 0,
      youtubeVideos: 0,
      shorts: 0,
    };
    for (const kind of this.hiddenRecords.values()) {
      if (kind === 'ai-overview') breakdown.aiOverviews++;
      else if (kind === 'search-result') breakdown.searchResults++;
      else if (kind === 'youtube-video') breakdown.youtubeVideos++;
      else if (kind === 'shorts') breakdown.shorts++;
    }
    return {
      breakdown,
      total:
        breakdown.aiOverviews +
        breakdown.searchResults +
        breakdown.youtubeVideos +
        breakdown.shorts,
    };
  }

  private scheduleStatsFlush(): void {
    if (this.statsTimer !== null) return;
    this.statsTimer = window.setTimeout(() => {
      this.statsTimer = null;
      void this.flushStats();
    }, 300);
  }

  private async flushStats(): Promise<void> {
    const pending = this.pendingStats;
    this.pendingStats = {};
    const breakdown: Record<string, number> = {};
    let delta = 0;
    for (const [kind, count] of Object.entries(pending)) {
      if (!count) continue;
      delta += count;
      const key = STAT_KEY[kind as BlockKind];
      breakdown[key] = (breakdown[key] ?? 0) + count;
    }
    if (!delta) return;
    try {
      await ext.runtime.sendMessage({ type: 'RECORD_BLOCKED', delta, breakdown });
    } catch {
      // The background worker can be asleep or the extension can be updating.
      // Losing a local counter increment is harmless; restore the pending counts.
      for (const [kind, count] of Object.entries(pending)) {
        this.pendingStats[kind as BlockKind] =
          (this.pendingStats[kind as BlockKind] ?? 0) + (count ?? 0);
      }
    }
  }

  protected updateToast(): void {
    const { total } = this.getCounts();
    if (!this.settings.enabled || total === 0 || !this.settings.showToast || this.toastDismissed) {
      this.toast?.hide();
      return;
    }
    if (!this.toast || !this.toast.host.isConnected) {
      this.toast = new SieveToast({
        onToggle: () => {
          this.setRevealed(!this.revealed);
        },
        onClose: () => {
          this.toastDismissed = true;
          this.toast?.hide();
        },
      });
    }
    this.toast.update(
      countText('toastHiddenOne', 'toastHidden', total),
      t(this.revealed ? 'toastHideAgain' : 'toastShow'),
      true,
      this.revealed,
    );
  }

  protected getSiteInfo(): { siteBlocked: PageInfo['siteBlocked']; siteAllowed: boolean } {
    const rule = matchDomainUrl(this.index, location.href, this.allowedDomains);
    return {
      siteBlocked: rule
        ? {
            pattern: rule.path ? `${rule.host}${rule.path}` : rule.host,
            sourceId: rule.sourceId,
            reason: rule.reason,
          }
        : null,
      siteAllowed: isDomainAllowed(location.hostname, location.pathname, this.allowedDomains),
    };
  }

  protected getPageInfo(): PageInfo {
    const { breakdown, total } = this.getCounts();
    const site = this.getSiteInfo();
    return {
      url: location.href,
      host: location.hostname,
      pageType: this.getPageType(),
      hidden: breakdown,
      hiddenTotal: total,
      revealed: this.revealed,
      enabled: this.settings.enabled,
      siteBlocked: site.siteBlocked,
      siteAllowed: site.siteAllowed,
    };
  }

  /** Update the local stats (test helper). */
  protected _statsForTests(): Stats {
    return { totalBlocked: 0, byDay: {}, breakdown: {} };
  }
}
