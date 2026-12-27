import type { PageProbe } from './types';

/**
 * Self-contained function injected into the active tab from the popup.
 * It must not reference imports or module-scope helpers: browsers serialize
 * this function's source when running it with chrome.scripting.executeScript.
 */
export function probePage(): PageProbe {
  function meta(selector: string): string {
    const el = document.querySelector(selector);
    return el ? el.getAttribute('content') || '' : '';
  }

  const metaSignals: string[] = [];
  const metas = Array.from(document.querySelectorAll('meta'));
  for (const node of metas) {
    const name = (node.getAttribute('name') || node.getAttribute('property') || '').toLowerCase();
    const content = (node.getAttribute('content') || '').trim();
    if (!name || !content) continue;
    if (
      /(ai[-_ ]?generated|synthetic[-_ ]?media|automatically[-_ ]?generated)/.test(name) ||
      /(ai[-_ ]?generated|synthetic[-_ ]?media)/.test(content) ||
      (name === 'generator' && /(ai|gpt|claude|gemini|llm)/i.test(content))
    ) {
      metaSignals.push(`${name}=${content.slice(0, 140)}`);
      if (metaSignals.length >= 5) break;
    }
  }

  const bodyText = document.body ? document.body.innerText || '' : '';
  return {
    url: location.href,
    title: document.title || meta('meta[property="og:title"]'),
    description: meta('meta[name="description"]') || meta('meta[property="og:description"]'),
    text: bodyText.slice(0, 30_000),
    metaSignals,
  };
}
