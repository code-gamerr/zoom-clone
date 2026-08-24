import {
  initCommonHeaderWaffle,
  initCommonHeaderProfile,
  hideLegacyTrailing,
  revealLegacyTrailing,
  isLikelyAnonymous
} from './common-header-waffle.js';

export const AUTH_RESOLVED_EVENT = 'zoom:auth-resolved';
const MARKET_VERIFY_EVENT = 'marketVerifyResponse';
const DEFAULT_LANG_COOKIE_VALUE = 'en_US';

const getCookieValue = (name) => {
  const cookies = document.cookie ? document.cookie.split(';') : [];
  for (const raw of cookies) {
    const [key, ...rest] = raw.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return '';
};

const normalizeLangCookieValue = (rawLang) => {
  const lang = (rawLang || '').trim().toLowerCase();
  if (!lang) return DEFAULT_LANG_COOKIE_VALUE;
  const normalized = lang.replace('_', '-');
  const langMap = {
    de: 'de_DE',
    en: 'en_US',
    es: 'es_ES',
    fr: 'fr_FR',
    id: 'id_ID',
    it: 'it_IT',
    ja: 'ja_JP',
    ko: 'ko_KO',
    nl: 'nl_NL',
    pl: 'pl_PL',
    pt: 'pt_PT',
    ru: 'ru_RU',
    sv: 'sv_SE',
    tr: 'tr_TR',
    vi: 'vi_VN',
    'zh-cn': 'zh_CN',
    'zh-tw': 'zh_TW'
  };
  if (langMap[normalized]) return langMap[normalized];
  const base = normalized.split('-')[0];
  return langMap[base] || DEFAULT_LANG_COOKIE_VALUE;
};

const ensureLangCookieFromDocument = () => {
  const cookieValue = normalizeLangCookieValue(document.documentElement?.lang);
  const currentCookieValue = getCookieValue('_zm_lang');
  if (currentCookieValue === cookieValue) return;
  const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
  const maxAge = 60 * 60 * 24 * 365;
  document.cookie = `_zm_lang=${encodeURIComponent(cookieValue)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secureFlag}`;
};

let langCookieSyncEventsBound = false;
const bindLangCookieSyncEvents = () => {
  if (langCookieSyncEventsBound) return;
  langCookieSyncEventsBound = true;
  window.addEventListener('pageshow', ensureLangCookieFromDocument);
  window.addEventListener('languagechange', ensureLangCookieFromDocument);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') ensureLangCookieFromDocument();
  });
};

const showLegacyDefaultUi = () => {
  const sdkContainer = document.querySelector('.nav-utils__group--common-header-sdk');
  if (sdkContainer) {
    sdkContainer.dataset.zoomFallbackActive = 'true';
    sdkContainer.dataset.zoomFallbackReason = 'default';
    sdkContainer.style.display = 'none';
  }
  const legacyProfile = document.querySelector('.nav-utils__group--profile.is-sdk-fallback');
  if (legacyProfile) {
    legacyProfile.style.removeProperty('display');
  }
  revealLegacyTrailing();
};

const decide = (authenticated) => {
  if (authenticated) {
    hideLegacyTrailing();
    return Promise.all([
      initCommonHeaderWaffle(),
      initCommonHeaderProfile()
    ]);
  }
  showLegacyDefaultUi();
  return Promise.resolve();
};

export const initCommonHeaderMenus = () => {
  ensureLangCookieFromDocument();
  bindLangCookieSyncEvents();
  const hasWaffleMarkup = document.querySelector('[data-zoom-waffle-menu]');
  const hasProfileMarkup = document.querySelector('[data-zoom-profile-menu]');
  if (!hasWaffleMarkup && !hasProfileMarkup) return Promise.resolve();

  const resolved = window.zoomAuthResolved;
  if (resolved && typeof resolved.authenticated === 'boolean') {
    return decide(resolved.authenticated);
  }

  if (!document.querySelector('#market-verify')) {
    return decide(!isLikelyAnonymous());
  }

  return new Promise((resolve) => {
    const timeoutId = window.setTimeout(() => {
      document.removeEventListener(MARKET_VERIFY_EVENT, onResolved);
      // A market-verify answer we missed beats the cookie heuristic; the cookie is only
      // trustworthy when there is no auth answer at all.
      const persisted = window.zoomAuthResolved;
      const authenticated = persisted && typeof persisted.authenticated === 'boolean'
        ? persisted.authenticated
        : !isLikelyAnonymous();
      decide(authenticated).finally(resolve);
    }, 1500);

    const onResolved = (event) => {
      window.clearTimeout(timeoutId);
      document.removeEventListener(MARKET_VERIFY_EVENT, onResolved);
      const userStatus = event?.detail?.body?.userStatus;
      const authenticated = userStatus === 'authenticated';
      window.zoomAuthResolved = { authenticated };
      decide(authenticated).finally(resolve);
    };
    document.addEventListener(MARKET_VERIFY_EVENT, onResolved);
  });
};
