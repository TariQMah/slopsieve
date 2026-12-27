import { matchChannel, type ChannelMatch } from '../lib/match';
import type { PageInfo, PageType } from '../lib/types';
import { channelFromUrlOrText } from '../lib/normalize';
import { ContentController } from './base';

const ITEM_SELECTORS = [
  'ytd-rich-item-renderer',
  'ytd-video-renderer',
  'ytd-grid-video-renderer',
  'ytd-compact-video-renderer',
  'ytd-playlist-video-renderer',
  'ytd-reel-item-renderer',
  'yt-lockup-view-model',
].join(',');

const CHANNEL_LINK_SELECTORS = [
  '#channel-name a[href]',
  'ytd-channel-name a[href]',
  '.ytd-channel-name a[href]',
  'a.yt-simple-endpoint[href^="/@"]',
  'a.yt-simple-endpoint[href^="/channel/"]',
  'a[href^="/@"]',
  'a[href^="/channel/"]',
].join(',');

function isElement(node: Node | null): node is Element {
  return Boolean(node && node.nodeType === 1);
}

class YouTubeController extends ContentController {
  async init(): Promise<void> {
    await this.bootstrap();
  }

  protected getPageType(): PageType {
    return 'youtube';
  }

  protected scan(): void {
    if (this.settings.hideShorts) this.scanShortsShelves();
    this.scanItems();
  }

  private scanShortsShelves(): void {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('ytd-rich-section-renderer'));
    for (const section of sections) {
      if (this.hiddenRecords.has(section)) continue;
      if (section.querySelector('ytd-rich-shelf-renderer[is-shorts], ytd-reel-shelf-renderer')) {
        this.recordHidden(section, 'shorts');
      }
    }

    const shelves = Array.from(
      document.querySelectorAll<HTMLElement>('ytd-reel-shelf-renderer, ytd-rich-shelf-renderer'),
    );
    for (const shelf of shelves) {
      if (this.hiddenRecords.has(shelf)) continue;
      const isShorts =
        shelf.hasAttribute('is-shorts') ||
        shelf.matches('ytd-reel-shelf-renderer') ||
        this.looksLikeShortsShelf(shelf);
      if (!isShorts) continue;
      const section = shelf.closest('ytd-rich-section-renderer');
      if (section && this.hiddenRecords.has(section)) continue;
      this.recordHidden(shelf, 'shorts');
    }
  }

  private looksLikeShortsShelf(shelf: Element): boolean {
    if (shelf.querySelector('ytd-reel-item-renderer')) return true;
    const title = (shelf.querySelector('#title, .shorts-redirect-title, h2, h3')?.textContent || '')
      .trim()
      .toLowerCase();
    return (title === 'shorts' || title === 'short videos') && Boolean(shelf.querySelector('a[href^="/shorts/"], a[href*="/shorts/"]'));
  }

  private isShortItem(item: Element): boolean {
    if (item.matches('ytd-reel-item-renderer')) return true;
    return Boolean(item.querySelector('a[href^="/shorts/"], a[href*="/shorts/"]'));
  }

  private hasItemAncestor(item: Element): boolean {
    let parent = item.parentElement;
    for (let i = 0; i < 8 && parent; i++) {
      if (parent.matches(ITEM_SELECTORS)) return true;
      parent = parent.parentElement;
    }
    return false;
  }

  private isInsideRecorded(element: Element): boolean {
    let parent = element.parentElement;
    for (let i = 0; i < 8 && parent; i++) {
      if (this.hiddenRecords.has(parent)) return true;
      parent = parent.parentElement;
    }
    return false;
  }

  private scanItems(): void {
    if (location.pathname.startsWith('/shorts/') && !this.settings.blockYouTube) return;

    const items = Array.from(document.querySelectorAll<HTMLElement>(ITEM_SELECTORS));
    for (const item of items) {
      if (!item.isConnected) continue;
      if (this.hasItemAncestor(item)) continue;
      if (this.isInsideRecorded(item)) continue;
      if (this.hiddenRecords.has(item)) continue;

      const short = this.isShortItem(item);
      if (short && this.settings.hideShorts && !location.pathname.startsWith('/shorts/')) {
        this.recordHidden(item, 'shorts');
        continue;
      }

      if (!this.settings.blockYouTube) continue;
      const match = this.findBlockedChannel(item);
      if (match) this.recordHidden(item, 'youtube-video');
    }
  }

  private findBlockedChannel(item: Element): ChannelMatch | null {
    const anchors = Array.from(item.querySelectorAll<HTMLAnchorElement>(CHANNEL_LINK_SELECTORS));
    const seen = new Set<string>();
    for (const anchor of anchors) {
      const href = anchor.getAttribute('href') || '';
      if (!href) continue;
      const parsed = channelFromUrlOrText(href);
      if (!parsed) continue;
      const key = `${parsed.channelId || ''}|${parsed.handle || ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const match = matchChannel(this.index, parsed, this.allowedChannels);
      if (match) return match;
    }
    return null;
  }

  private readCurrentChannel(): {
    channelId?: string;
    handle?: string;
    name?: string;
  } | null {
    const fromPath = channelFromUrlOrText(location.pathname);
    if (fromPath) {
      const name =
        document.querySelector('yt-page-header-renderer #text, ytd-channel-name #text, h1')?.textContent?.trim() ||
        undefined;
      return { ...fromPath, ...(name ? { name } : {}) };
    }
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/shorts/')) {
      return null;
    }

    const anchor = document.querySelector<HTMLAnchorElement>(
      [
        'ytd-watch-metadata a[href^="/@"], ytd-watch-metadata a[href^="/channel/"]',
        'ytd-video-owner-renderer a[href^="/@"], ytd-video-owner-renderer a[href^="/channel/"]',
        'ytd-shorts a[href^="/@"], ytd-shorts a[href^="/channel/"]',
        '#owner a[href^="/@"], #owner a[href^="/channel/"]',
      ].join(','),
    );
    if (!anchor) return null;
    const parsed = channelFromUrlOrText(anchor.getAttribute('href') || '');
    if (!parsed) return null;
    const name =
      anchor.querySelector('#text')?.textContent?.trim() || anchor.textContent?.trim() || undefined;
    return { ...parsed, ...(name ? { name } : {}) };
  }

  override getPageInfo(): PageInfo {
    const info = super.getPageInfo();
    const channel = this.readCurrentChannel();
    if (!channel) return info;

    const allowed =
      (Boolean(channel.channelId) && this.allowedChannels.ids.has(channel.channelId!)) ||
      (Boolean(channel.handle) && this.allowedChannels.handles.has(channel.handle!));
    const match = matchChannel(this.index, channel, this.allowedChannels);
    return {
      ...info,
      channel: {
        ...(channel.channelId ? { channelId: channel.channelId } : {}),
        ...(channel.handle ? { handle: channel.handle } : {}),
        ...(channel.name ? { name: channel.name } : {}),
        allowed,
        blockedBy: match ? { sourceId: match.sourceId, pattern: match.pattern } : null,
      },
    };
  }
}

new YouTubeController().init().catch((error) => {
  console.error('[SlopSieve] YouTube controller failed:', error);
});
