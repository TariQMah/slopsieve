import {
  ensureBundledCommunityCache,
  refreshIfStale,
  refreshLists,
} from '../lib/refresh';
import {
  ensureInitialized,
  ext,
  recordBlocked,
} from '../lib/storage';

const ALARM_NAME = 'slopsieve-refresh-lists';
const STALE_AFTER_MS = 12 * 60 * 60 * 1000;

function ensureAlarm(): void {
  ext.alarms.create(ALARM_NAME, { delayInMinutes: 2, periodInMinutes: 24 * 60 });
}

async function openWelcome(): Promise<void> {
  try {
    await ext.tabs.create({ url: ext.runtime.getURL('welcome.html') });
  } catch (error) {
    console.warn('[SlopSieve] could not open welcome page:', error);
  }
}

ext.runtime.onInstalled.addListener((details) => {
  void (async () => {
    try {
      await ensureInitialized();
      await ensureBundledCommunityCache();
      ensureAlarm();
      if (details.reason === 'install') await openWelcome();
      await refreshLists();
    } catch (error) {
      console.error('[SlopSieve] install setup failed:', error);
    }
  })();
});

ext.runtime.onStartup.addListener(() => {
  void (async () => {
    try {
      await ensureInitialized();
      await ensureBundledCommunityCache();
      ensureAlarm();
      await refreshIfStale(STALE_AFTER_MS);
    } catch (error) {
      console.error('[SlopSieve] startup refresh failed:', error);
    }
  })();
});

ext.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM_NAME) return;
  void refreshLists().catch((error) => console.error('[SlopSieve] alarm refresh failed:', error));
});

type Message = {
  type?: string;
  sourceId?: string;
  delta?: number;
  breakdown?: Record<string, number>;
};

ext.runtime.onMessage.addListener((rawMessage: unknown, _sender, sendResponse) => {
  const message = rawMessage as Message | null;
  if (!message || typeof message.type !== 'string') return false;

  void (async () => {
    try {
      if (message.type === 'REFRESH_LISTS') {
        const results = message.sourceId
          ? await refreshLists({ sourceIds: [message.sourceId], includeDisabled: true })
          : await refreshLists();
        sendResponse({ ok: true, results });
        return;
      }
      if (message.type === 'RECORD_BLOCKED') {
        await recordBlocked(Number(message.delta) || 0, message.breakdown ?? {});
        sendResponse({ ok: true });
        return;
      }
      if (message.type === 'PING') {
        sendResponse({ ok: true });
        return;
      }
      sendResponse({ ok: false, error: 'Unknown message' });
    } catch (error) {
      sendResponse({ ok: false, error: (error as Error).message });
    }
  })();

  return true;
});
