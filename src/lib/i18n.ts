const extAny = globalThis as unknown as { browser?: typeof chrome; chrome?: typeof chrome };
const ext = (extAny.browser ?? extAny.chrome) as typeof chrome | undefined;

const FALLBACK_EN: Record<string, string> = {
  toastHidden: 'Sieve hid {COUNT} slop items here',
  toastHiddenOne: 'Sieve hid 1 slop item here',
  toastShow: 'Show',
  toastHideAgain: 'Hide again',
  toastClose: 'Close',
  channelBanner: 'This channel is on the SlopSieve list.',
  pageTypeSearch: 'Search results',
  pageTypeYoutube: 'YouTube',
  pageTypeSite: 'Site check',
  pageTypeOther: 'Page',
  hiddenSummary: 'Sieve hid {COUNT} slop items on this page',
  hiddenSummaryOne: 'Sieve hid 1 slop item on this page',
};

export function getUiLanguage(): string {
  try {
    return ext?.i18n?.getUILanguage?.() || 'en';
  } catch {
    return 'en';
  }
}

export function t(key: string, substitutions?: string | string[]): string {
  let message = '';
  try {
    message = ext?.i18n?.getMessage?.(key) || '';
  } catch {
    message = '';
  }
  if (!message) message = FALLBACK_EN[key] ?? key;
  if (!substitutions) return message;
  const values = Array.isArray(substitutions) ? substitutions : [substitutions];
  // Tokens like {COUNT} are substituted locally in order of first appearance.
  // This avoids browser-specific quirks in chrome.i18n placeholder handling.
  const tokens = Array.from(message.matchAll(/\{([A-Z0-9_]+)\}/g), (match) => match[1]!);
  let index = 0;
  return message.replace(/\{([A-Z0-9_]+)\}/g, (token) => {
    const position = tokens.indexOf(token);
    const value = values[position] ?? values[index] ?? '';
    index++;
    return String(value);
  });
}

export function countText(oneKey: string, manyKey: string, count: number): string {
  if (count === 1) return t(oneKey);
  return t(manyKey, [formatNumber(count)]);
}

export function formatNumber(value: number): string {
  try {
    return new Intl.NumberFormat(getUiLanguage()).format(value);
  } catch {
    return String(value);
  }
}

export function formatRelative(timestamp: number | undefined): string {
  if (!timestamp) return t('listNever');
  const diffSeconds = Math.round((timestamp - Date.now()) / 1000);
  const abs = Math.abs(diffSeconds);
  let unit: Intl.RelativeTimeFormatUnit = 'second';
  let value = diffSeconds;
  if (abs >= 365 * 24 * 3600) {
    unit = 'year';
    value = Math.round(diffSeconds / (365 * 24 * 3600));
  } else if (abs >= 30 * 24 * 3600) {
    unit = 'month';
    value = Math.round(diffSeconds / (30 * 24 * 3600));
  } else if (abs >= 24 * 3600) {
    unit = 'day';
    value = Math.round(diffSeconds / (24 * 3600));
  } else if (abs >= 3600) {
    unit = 'hour';
    value = Math.round(diffSeconds / 3600);
  } else if (abs >= 60) {
    unit = 'minute';
    value = Math.round(diffSeconds / 60);
  }
  try {
    return new Intl.RelativeTimeFormat(getUiLanguage(), { numeric: 'auto' }).format(value, unit);
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}

/** Apply data-i18n attributes to a document or subtree. */
export function applyI18n(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const key = el.dataset.i18nTitle;
    if (key) el.setAttribute('title', t(key));
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (key) el.setAttribute('placeholder', t(key));
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-aria-label]').forEach((el) => {
    const key = el.dataset.i18nAriaLabel;
    if (key) el.setAttribute('aria-label', t(key));
  });
}
