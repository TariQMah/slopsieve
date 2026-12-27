import type { SearchEngine } from '../lib/types';

export function detectSearchEngine(hostname: string): SearchEngine | null {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  if (/(^|\.)google\.[a-z.]+$/.test(host) || host === 'google.com') return 'google';
  if (host === 'bing.com') return 'bing';
  if (host === 'duckduckgo.com' || host === 'html.duckduckgo.com' || host === 'lite.duckduckgo.com') {
    return 'duckduckgo';
  }
  if (host === 'search.brave.com') return 'brave';
  if (host === 'startpage.com') return 'startpage';
  if (host === 'ecosia.org') return 'ecosia';
  if (host === 'qwant.com') return 'qwant';
  if (host === 'mojeek.com') return 'mojeek';
  if (/(^|\.)yandex\.[a-z.]+$/.test(host) || host === 'yandex.com' || host === 'yandex.ru') {
    return 'yandex';
  }
  if (host === 'kagi.com') return 'kagi';
  return null;
}

export interface SearchEngineConfig {
  resultTitleSelector: string;
  resultContainerSelector: string;
}

/**
 * Selectors are ordered from most specific/outer to generic. Content scripts
 * still apply a size check before hiding, so a layout change cannot wipe out a
 * whole results page.
 */
export const SEARCH_ENGINE_CONFIG: Record<SearchEngine, SearchEngineConfig> = {
  google: {
    resultTitleSelector: 'a h3',
    resultContainerSelector: '.MjjYud, div.g, div[data-hveid]',
  },
  bing: {
    resultTitleSelector: 'li.b_algo h2 a, li.b_algo h3 a',
    resultContainerSelector: 'li.b_algo',
  },
  duckduckgo: {
    resultTitleSelector: 'article a[data-testid="result-title-a"], .result a.result__a',
    resultContainerSelector: 'article[data-testid="result"], .result',
  },
  brave: {
    resultTitleSelector: 'a .title, .snippet a h2, .snippet a h3',
    resultContainerSelector: '.snippet',
  },
  startpage: {
    resultTitleSelector: '.w-gl__result-title a, .result-title a',
    resultContainerSelector: '.w-gl__result, .result',
  },
  ecosia: {
    resultTitleSelector: 'article h2 a, article h3 a, a.result-title',
    resultContainerSelector: 'article.result, [data-testid="web-result"]',
  },
  qwant: {
    resultTitleSelector: 'article h2 a, article h3 a, a[data-testid="result-title-a"]',
    resultContainerSelector: 'article',
  },
  mojeek: {
    resultTitleSelector: 'ul.results-standard h2 a, ul.results-standard h3 a',
    resultContainerSelector: 'ul.results-standard > li',
  },
  yandex: {
    resultTitleSelector: '.OrganicTitle-Link, .serp-item h2 a, .serp-item h3 a',
    resultContainerSelector: '.serp-item, .Organic',
  },
  kagi: {
    resultTitleSelector: '.search-result h3 a, .search-result h2 a, ._result h3 a',
    resultContainerSelector: '.search-result, ._result',
  },
};
