const GOOGLE_SUFFIXES = [
  'com',
  'co.uk',
  'ca',
  'com.au',
  'co.in',
  'de',
  'fr',
  'co.jp',
  'com.hk',
  'com.tw',
  'com.sg',
  'com.br',
  'com.mx',
  'es',
  'it',
  'nl',
  'se',
  'ch',
  'at',
  'be',
  'pl',
  'co.kr',
  'com.tr',
  'co.id',
  'com.ar',
  'cl',
  'co.th',
  'com.vn',
  'com.ph',
  'co.za',
  'co.nz',
  'pt',
  'gr',
  'cz',
  'ro',
  'hu',
  'dk',
  'no',
  'fi',
  'ie',
  'co.il',
  'com.ua',
  'com.my',
  'com.pk',
  'com.bd',
  'com.eg',
  'com.sa',
  'ae',
];

const SEARCH_MATCHES = [
  ...GOOGLE_SUFFIXES.map((suffix) => `https://www.google.${suffix}/search*`),
  'https://www.bing.com/search*',
  'https://cn.bing.com/search*',
  'https://duckduckgo.com/*',
  'https://html.duckduckgo.com/html*',
  'https://lite.duckduckgo.com/lite*',
  'https://search.brave.com/search*',
  'https://www.startpage.com/sp/search*',
  'https://www.startpage.com/do/search*',
  'https://www.ecosia.org/search*',
  'https://www.qwant.com/*',
  'https://www.mojeek.com/search*',
  'https://yandex.com/search*',
  'https://yandex.ru/search*',
  'https://kagi.com/search*',
];

export function buildManifest(target, version) {
  const chrome = target === 'chrome';
  const manifest = {
    manifest_version: 3,
    name: '__MSG_extName__',
    short_name: 'SlopSieve',
    version,
    description: '__MSG_extDescription__',
    default_locale: 'en',
    icons: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
    action: {
      default_title: '__MSG_actionTitle__',
      default_popup: 'popup.html',
      default_icon: {
        16: 'icons/icon-16.png',
        32: 'icons/icon-32.png',
      },
    },
    background: chrome
      ? { service_worker: 'background.js' }
      : { scripts: ['background.js'] },
    permissions: ['storage', 'alarms', 'activeTab', 'scripting', 'unlimitedStorage'],
    host_permissions: ['https://raw.githubusercontent.com/*', 'https://cdn.jsdelivr.net/*'],
    optional_host_permissions: ['https://*/*'],
    content_scripts: [
      {
        matches: SEARCH_MATCHES,
        js: ['content-search.js'],
        css: ['content.css'],
        run_at: 'document_idle',
      },
      {
        matches: ['https://www.youtube.com/*', 'https://youtube.com/*'],
        js: ['content-youtube.js'],
        css: ['content.css'],
        run_at: 'document_idle',
      },
    ],
    options_ui: {
      page: 'options.html',
      open_in_tab: true,
    },
  };

  if (chrome) {
    manifest.minimum_chrome_version = '114';
  } else {
    manifest.browser_specific_settings = {
      gecko: {
        id: 'slopsieve@xiaoy-ovo.github.io',
        strict_min_version: '115.0',
        data_collection_permissions: {
          required: ['none'],
        },
      },
    };
  }

  return manifest;
}
