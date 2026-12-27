import { VERSION } from '../lib/env';
import { applyI18n, formatNumber, t } from '../lib/i18n';
import {
  ext,
  getCaches,
  getSources,
  getStatuses,
} from '../lib/storage';
import type { ListCache, ListSource, ListStatus } from '../lib/types';

function $(id: string): HTMLElement | null {
  return document.getElementById(id);
}

async function renderLists(): Promise<void> {
  const [sources, caches, statuses] = await Promise.all([getSources(), getCaches(), getStatuses()]);
  const enabled = sources.filter((source) => source.enabled);
  const rows = $('listRows');
  const count = $('listCount');
  const statusLine = $('listStatus');
  if (!rows || !count || !statusLine) return;

  rows.replaceChildren();
  count.textContent = String(enabled.length);
  statusLine.classList.remove('is-error');

  let failed = 0;
  let pending = 0;

  for (const source of enabled) {
    const cache: ListCache | undefined = caches[source.id];
    const status: ListStatus | undefined = statuses[source.id];
    if (!cache) {
      if (status && !status.ok) failed++;
      else pending++;
    } else if (status && !status.ok) {
      failed++;
    }

    const row = document.createElement('div');
    row.className = 'w-list-row';
    const name = document.createElement('span');
    name.className = 'w-list-name';
    name.textContent = source.name;
    const meta = document.createElement('span');
    meta.className = 'w-list-meta';
    if (cache) {
      meta.textContent = t('listEntries', [formatNumber(cache.entryCount)]);
    } else if (status && !status.ok) {
      meta.textContent = t('listStatusError', [status.error || t('updateFailed')]);
      meta.style.color = 'var(--orange)';
    } else {
      meta.textContent = t('welcomeListsLoading');
    }
    row.append(name, meta);
    rows.appendChild(row);
  }

  if (failed > 0) {
    statusLine.textContent = t('welcomeListsFailed');
    statusLine.classList.add('is-error');
  } else if (pending > 0) {
    statusLine.textContent = t('welcomeListsLoading');
  } else {
    statusLine.textContent = t('welcomeListsDone');
  }
}

function setup(): void {
  applyI18n(document);
  try {
    const lang = ext.i18n.getUILanguage();
    if (lang) document.documentElement.lang = lang;
  } catch {
    // locale is cosmetic
  }
  const chip = $('versionChip');
  if (chip) chip.textContent = `v${VERSION}`;

  $('start')?.addEventListener('click', () => {
    window.close();
    void (async () => {
      try {
        const tab = await ext.tabs.getCurrent();
        if (tab?.id) await ext.tabs.remove(tab.id);
      } catch {
        // window.close() already did the job in most cases
      }
    })();
  });
  $('openSettings')?.addEventListener('click', () => {
    void ext.runtime.openOptionsPage();
  });

  void renderLists();
  ext.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && (changes.sources || changes.listCache || changes.listStatus)) {
      void renderLists();
    }
  });
}

setup();
