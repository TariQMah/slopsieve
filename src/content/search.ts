import { matchDomainParts } from '../lib/match';
import type { PageInfo, PageType, SearchEngine } from '../lib/types';
import { ContentController } from './base';
import { detectSearchEngine, SEARCH_ENGINE_CONFIG } from './engines';
import {
  findAiOverviewContainer,
  findResultContainer,
  isAiOverviewHeading,
  resolveResultTarget,
} from './search-logic';

class SearchController extends ContentController {
  private readonly engine: SearchEngine | null;

  constructor() {
    super();
    this.engine = detectSearchEngine(location.hostname);
  }

  async init(): Promise<void> {
    await this.bootstrap();
  }

  protected getPageType(): PageType {
    return 'search';
  }

  override getPageInfo(): PageInfo {
    return {
      ...super.getPageInfo(),
      ...(this.engine ? { searchEngine: this.engine } : {}),
    };
  }

  protected scan(): void {
    if (!this.engine) return;
    if (this.settings.hideAiOverviews && this.engine === 'google') this.scanAiOverviews();
    if (this.settings.blockSearchResults) this.scanResults();
  }

  private scanAiOverviews(): void {
    if (location.pathname !== '/search') return;

    const roots = [
      document.querySelector('#rso'),
      document.querySelector('#search'),
      document.querySelector('#botstuff'),
      document.querySelector('[role="main"]'),
    ].filter((node): node is Element => Boolean(node));

    const seenContainers = new Set<Element>();
    const selectors = [
      'h1',
      'h2',
      'h3',
      '[role="heading"]',
      '[aria-level]',
      '[data-attrid*="AI Overview" i]',
      '[data-attrid*="AIOverview" i]',
      '[data-attrid*="ai_overview" i]',
      '[data-attrid*="ai-overview" i]',
    ].join(',');

    for (const root of roots) {
      const candidates = root.querySelectorAll<HTMLElement>(selectors);
      for (const candidate of candidates) {
        const text = (candidate.textContent || '').replace(/\s+/g, ' ').trim();
        if (!isAiOverviewHeading(text)) continue;
        const container = findAiOverviewContainer(candidate);
        if (!container) continue;
        if (seenContainers.has(container)) continue;
        seenContainers.add(container);
        this.recordHidden(container, 'ai-overview');
      }
    }
  }

  private scanResults(): void {
    if (!this.engine) return;
    const config = SEARCH_ENGINE_CONFIG[this.engine];
    const anchors = new Set<Element>();

    const titleNodes = document.querySelectorAll<HTMLElement>(config.resultTitleSelector);
    for (const node of titleNodes) {
      const anchor = node.closest('a[href]');
      if (anchor) anchors.add(anchor);
    }
    // Fallback for layouts the per-engine selector missed.
    for (const anchor of document.querySelectorAll<HTMLAnchorElement>('a[href] h2, a[href] h3')) {
      const parent = anchor.closest('a[href]');
      if (parent) anchors.add(parent);
    }

    for (const anchor of anchors) {
      const target = resolveResultTarget(anchor.getAttribute('href') || '', location.href);
      if (!target) continue;
      if (target.hostname.toLowerCase() === location.hostname.toLowerCase()) continue;
      const rule = matchDomainParts(
        this.index,
        target.hostname,
        target.pathname,
        this.allowedDomains,
      );
      if (!rule) continue;
      const container = findResultContainer(anchor, this.engine);
      if (!container) continue;
      if (this.hiddenRecords.has(container)) continue;
      this.recordHidden(container, 'search-result');
    }
  }
}

new SearchController().init().catch((error) => {
  console.error('[SlopSieve] search controller failed:', error);
});
