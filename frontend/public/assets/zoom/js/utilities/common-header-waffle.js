const WAFFLE_SELECTOR = '[data-zoom-waffle-menu]';
const PROFILE_SELECTOR = '[data-zoom-profile-menu]';
const HEADER_SELECTOR = '[data-zoom-common-header]';
const WAFFLE_POPOVER_TOP_PX = 79;
const WAFFLE_POPOVER_FIX_STYLE_ID = 'zoomley-waffle-popover-position-fix';
const PROFILE_POPOVER_TOP_PX = 79;
const PROFILE_POPOVER_FIX_STYLE_ID = 'zoomley-profile-popover-position-fix';
const DROPDOWN_POPOVER_LOCKED_TOP_ATTR = 'data-zoomley-dropdown-locked-top';
const POPOVER_TOP_LOCK_MIN_WIDTH_PX = 769;

let sdkLoadPromise;

const HOST_TO_BASE_URL = {
  'www.zoom.com': 'https://zoom.us',
  'stage.zoom.com': 'https://zoomdev.us',
  'int.zoom.com': 'https://dev-integration.zoomdev.us',
  'int-optimizely.zoom.com': 'https://dev-integration.zoomdev.us',
  'ade.zoom.com': 'https://dev-integration.zoomdev.us'
};

const getCookieValue = (name) => {
  if (!document.cookie) return '';
  const allCookies = document.cookie.split(';');
  for (const rawCookie of allCookies) {
    const [key, ...rest] = rawCookie.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return '';
};

const getCmsGuid = () => {
  const value = getCookieValue('_zm_cms_guid');
  return value || undefined;
};

const normalizeBaseUrl = (value) => {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  return trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `https://${trimmed}`;
};

const resolveWebBaseUrl = (target) => {
  if (target?.dataset?.zoomWebBaseUrl) {
    return normalizeBaseUrl(target.dataset.zoomWebBaseUrl);
  }
  const cookieDomain = getCookieValue('zm_web_domain');
  if (cookieDomain) return normalizeBaseUrl(cookieDomain);
  const mapped = HOST_TO_BASE_URL[window.location.hostname];
  if (mapped) return mapped;
  return window.location.origin;
};

const loadCommonHeaderSdk = async () => {
  if (!sdkLoadPromise) {
    const sdkBaseUrl = new URL('../../../../package/dist', import.meta.url).toString().replace(/\/$/, '');
    if (!document.querySelector('link[data-zoom-common-header-style="true"]')) {
      const styleLink = document.createElement('link');
      styleLink.rel = 'stylesheet';
      styleLink.href = `${sdkBaseUrl}/style.css`;
      styleLink.dataset.zoomCommonHeaderStyle = 'true';
      document.head.appendChild(styleLink);
    }
    sdkLoadPromise = import(`${sdkBaseUrl}/index.esm.js`).catch(() => null);
  }
  return sdkLoadPromise;
};

const setStatus = (el, status) => {
  if (el) el.dataset.zoomHeaderStatus = status;
};

export const isLikelyAnonymous = () => {
  const cmsGuid = getCookieValue('_zm_cms_guid');
  return !cmsGuid || cmsGuid === 'false';
};

export const revealLegacyTrailing = () => {
  const trailing = document.querySelector('.nav-utils__group--trailing');
  if (trailing) trailing.style.removeProperty('display');
};

export const hideLegacyTrailing = () => {
  const trailing = document.querySelector('.nav-utils__group--trailing');
  if (trailing) trailing.style.display = 'none';
};

const revealLegacyFallback = (target) => {
  const sdkContainer = target?.closest?.('.nav-utils__group--common-header-sdk');
  if (!sdkContainer || sdkContainer.dataset.zoomFallbackActive === 'true') return;

  sdkContainer.dataset.zoomFallbackActive = 'true';
  sdkContainer.dataset.zoomFallbackReason = 'sdk';
  sdkContainer.style.display = 'none';

  const legacyProfile = sdkContainer.parentElement?.querySelector('.nav-utils__group--profile.is-sdk-fallback');
  if (legacyProfile) {
    legacyProfile.style.removeProperty('display');
  }

  revealLegacyTrailing();
};

const shouldApplyPopoverTopLock = () => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(`(min-width: ${POPOVER_TOP_LOCK_MIN_WIDTH_PX}px)`).matches;
};

const findWaffleFloatingRoot = () => {
  const inner = document.getElementById('waffle-menu-content');
  if (!inner) return null;
  let node = inner.parentElement;
  while (node && node !== document.body) {
    if ((node.classList?.contains('zm-floating') || node.classList?.contains('common-header-floating')) && node.hasAttribute?.('data-side')) return node;
    node = node.parentElement;
  }
  node = inner.parentElement;
  while (node && node !== document.body) {
    if (node.classList?.contains('zm-floating') || node.classList?.contains('common-header-floating')) return node;
    node = node.parentElement;
  }
  node = inner.parentElement;
  while (node && node !== document.body) {
    if (node.hasAttribute?.('data-side') && node.getAttribute('tabindex') === '-1') return node;
    node = node.parentElement;
  }
  return null;
};

const findProfileFloatingRoot = () => {
  const inner = document.getElementById('common-header-profile-popover-content');
  if (!inner) return null;
  let node = inner.parentElement;
  while (node && node !== document.body) {
    if ((node.classList?.contains('zm-floating') || node.classList?.contains('common-header-floating')) && node.hasAttribute?.('data-side')) return node;
    node = node.parentElement;
  }
  node = inner.parentElement;
  while (node && node !== document.body) {
    if (node.classList?.contains('zm-floating') || node.classList?.contains('common-header-floating')) return node;
    node = node.parentElement;
  }
  node = inner.parentElement;
  while (node && node !== document.body) {
    if (node.hasAttribute?.('data-side') && node.getAttribute('tabindex') === '-1') return node;
    node = node.parentElement;
  }
  node = inner.parentElement;
  while (node && node !== document.body) {
    if (node.classList?.contains('common-header-profile__popover')) return node;
    node = node.parentElement;
  }
  return null;
};

const findDropdownFloatingRoot = () => {
  const inner = document.querySelector('.common-header-dropdown-menu');
  if (!inner) return null;
  let node = inner.parentElement;
  while (node && node !== document.body) {
    if ((node.classList?.contains('zm-floating') || node.classList?.contains('common-header-floating')) && node.hasAttribute?.('data-side')) return node;
    node = node.parentElement;
  }
  node = inner.parentElement;
  while (node && node !== document.body) {
    if (node.classList?.contains('zm-floating') || node.classList?.contains('common-header-floating')) return node;
    node = node.parentElement;
  }
  node = inner.parentElement;
  while (node && node !== document.body) {
    if (node.hasAttribute?.('data-side') && node.getAttribute('tabindex') === '-1') return node;
    node = node.parentElement;
  }
  return null;
};

let popoverTopLockMqlBound = false;
const bindPopoverTopLockMediaQuery = () => {
  if (typeof window === 'undefined' || popoverTopLockMqlBound) return;
  popoverTopLockMqlBound = true;
  const mq = window.matchMedia(`(min-width: ${POPOVER_TOP_LOCK_MIN_WIDTH_PX}px)`);
  const clearLocksWhenBelowBreakpoint = () => {
    if (mq.matches) return;
    const w = findWaffleFloatingRoot();
    if (w) {
      w.style.removeProperty('position');
      w.style.removeProperty('top');
    }
    const p = findProfileFloatingRoot();
    if (p) {
      p.style.removeProperty('position');
      p.style.removeProperty('top');
    }
    const d = findDropdownFloatingRoot();
    if (d) {
      d.style.removeProperty('position');
      d.style.removeProperty('top');
      d.removeAttribute(DROPDOWN_POPOVER_LOCKED_TOP_ATTR);
    }
  };
  mq.addEventListener('change', clearLocksWhenBelowBreakpoint);
  if (typeof mq.addListener === 'function') mq.addListener(clearLocksWhenBelowBreakpoint);
};

let kickWafflePopoverPositionLoop = () => {};
let wafflePopoverPositionLockInstalled = false;

const installWafflePopoverPositionFix = () => {
  if (typeof document === 'undefined') return;

  if (!document.getElementById(WAFFLE_POPOVER_FIX_STYLE_ID)) {
    const styleEl = document.createElement('style');
    styleEl.id = WAFFLE_POPOVER_FIX_STYLE_ID;
    styleEl.textContent = `@media (min-width: ${POPOVER_TOP_LOCK_MIN_WIDTH_PX}px){.zm-floating:has(#waffle-menu-content){position:fixed!important;top:${WAFFLE_POPOVER_TOP_PX}px!important;}}`;
    document.head.appendChild(styleEl);
  }

  if (wafflePopoverPositionLockInstalled) {
    kickWafflePopoverPositionLoop();
    return;
  }
  wafflePopoverPositionLockInstalled = true;

  let rafLoopActive = false;
  const applyWafflePopoverLock = () => {
    const root = findWaffleFloatingRoot();
    if (!root || !shouldApplyPopoverTopLock()) return;
    root.style.setProperty('position', 'fixed', 'important');
    root.style.setProperty('top', `${WAFFLE_POPOVER_TOP_PX}px`, 'important');
  };
  const rafLoop = () => {
    if (!document.getElementById('waffle-menu-content')) {
      rafLoopActive = false;
      return;
    }
    applyWafflePopoverLock();
    requestAnimationFrame(rafLoop);
  };
  const ensureRafLoop = () => {
    if (rafLoopActive || !document.getElementById('waffle-menu-content')) return;
    rafLoopActive = true;
    requestAnimationFrame(rafLoop);
  };

  kickWafflePopoverPositionLoop = ensureRafLoop;

  const mo = new MutationObserver(() => {
    if (document.getElementById('waffle-menu-content')) ensureRafLoop();
  });
  mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('scroll', applyWafflePopoverLock, true);
  window.addEventListener('resize', applyWafflePopoverLock);
  bindPopoverTopLockMediaQuery();
};

let kickProfilePopoverPositionLoop = () => {};
let profilePopoverPositionLockInstalled = false;

const installProfilePopoverPositionFix = () => {
  if (typeof document === 'undefined') return;

  if (!document.getElementById(PROFILE_POPOVER_FIX_STYLE_ID)) {
    const styleEl = document.createElement('style');
    styleEl.id = PROFILE_POPOVER_FIX_STYLE_ID;
    styleEl.textContent = `@media (min-width: ${POPOVER_TOP_LOCK_MIN_WIDTH_PX}px){.zm-floating:has(#common-header-profile-popover-content){position:fixed!important;top:${PROFILE_POPOVER_TOP_PX}px!important;}}`;
    document.head.appendChild(styleEl);
  }

  if (profilePopoverPositionLockInstalled) {
    kickProfilePopoverPositionLoop();
    return;
  }
  profilePopoverPositionLockInstalled = true;

  let profileRafLoopActive = false;
  const applyProfilePopoverLock = () => {
    if (!shouldApplyPopoverTopLock()) return;
    const root = findProfileFloatingRoot();
    if (!root) return;
    root.style.setProperty('position', 'fixed', 'important');
    root.style.setProperty('top', `${PROFILE_POPOVER_TOP_PX}px`, 'important');
  };
  const profileRafLoop = () => {
    if (!document.getElementById('common-header-profile-popover-content')) {
      profileRafLoopActive = false;
      return;
    }
    applyProfilePopoverLock();
    requestAnimationFrame(profileRafLoop);
  };
  const ensureProfileRafLoop = () => {
    if (profileRafLoopActive || !document.getElementById('common-header-profile-popover-content')) return;
    profileRafLoopActive = true;
    requestAnimationFrame(profileRafLoop);
  };

  kickProfilePopoverPositionLoop = ensureProfileRafLoop;

  const mo = new MutationObserver(() => {
    if (document.getElementById('common-header-profile-popover-content')) ensureProfileRafLoop();
  });
  mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('scroll', applyProfilePopoverLock, true);
  window.addEventListener('resize', applyProfilePopoverLock);
  bindPopoverTopLockMediaQuery();
};

let kickDropdownPopoverPositionLoop = () => {};
let dropdownPopoverPositionLockInstalled = false;

const installDropdownPopoverPositionFix = () => {
  if (typeof document === 'undefined') return;

  if (dropdownPopoverPositionLockInstalled) {
    kickDropdownPopoverPositionLoop();
    return;
  }
  dropdownPopoverPositionLockInstalled = true;

  let dropdownRafLoopActive = false;
  const applyDropdownPopoverLock = () => {
    if (!shouldApplyPopoverTopLock()) return;
    const root = findDropdownFloatingRoot();
    if (!root) return;
    const lockedTop = root.getAttribute(DROPDOWN_POPOVER_LOCKED_TOP_ATTR);
    if (!lockedTop) {
      root.setAttribute(DROPDOWN_POPOVER_LOCKED_TOP_ATTR, `${Math.round(root.getBoundingClientRect().top)}`);
    }
    const nextTop = root.getAttribute(DROPDOWN_POPOVER_LOCKED_TOP_ATTR);
    root.style.setProperty('position', 'fixed', 'important');
    root.style.setProperty('top', `${nextTop}px`, 'important');
  };
  const refreshDropdownPopoverLock = () => {
    const root = findDropdownFloatingRoot();
    if (!root) return;
    root.removeAttribute(DROPDOWN_POPOVER_LOCKED_TOP_ATTR);
    root.style.removeProperty('position');
    root.style.removeProperty('top');
    requestAnimationFrame(applyDropdownPopoverLock);
  };
  const dropdownRafLoop = () => {
    if (!document.querySelector('.common-header-dropdown-menu')) {
      dropdownRafLoopActive = false;
      return;
    }
    applyDropdownPopoverLock();
    requestAnimationFrame(dropdownRafLoop);
  };
  const ensureDropdownRafLoop = () => {
    if (dropdownRafLoopActive || !document.querySelector('.common-header-dropdown-menu')) return;
    dropdownRafLoopActive = true;
    requestAnimationFrame(dropdownRafLoop);
  };

  kickDropdownPopoverPositionLoop = ensureDropdownRafLoop;

  const mo = new MutationObserver(() => {
    if (document.querySelector('.common-header-dropdown-menu')) ensureDropdownRafLoop();
  });
  mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('scroll', applyDropdownPopoverLock, true);
  window.addEventListener('resize', refreshDropdownPopoverLock);
  bindPopoverTopLockMediaQuery();
};

export const initCommonHeaderWaffle = () => {
  if (document.querySelector(HEADER_SELECTOR)) return Promise.resolve(null);
  const target = document.querySelector(WAFFLE_SELECTOR);
  if (!target || target.dataset.zoomWaffleMounted === 'true') return Promise.resolve(null);
  installWafflePopoverPositionFix();
  installDropdownPopoverPositionFix();

  target.dataset.zoomWaffleMounted = 'true';
  const cmsGuid = getCmsGuid();
  return loadCommonHeaderSdk().then((sdk) => {
    if (!sdk?.createWaffleMenu) {
      target.dataset.zoomWaffleMounted = 'false';
      setStatus(target, 'sdk-missing');
      revealLegacyFallback(target);
      return null;
    }

    return sdk.createWaffleMenu(target, {
      webBaseUrl: resolveWebBaseUrl(target),
      ...(cmsGuid ? { cmsGuid } : {}),
      useDark: false,
      systemFonts: true,
      meetingShortcut: true,
      productNameForTracking: 'zoom.com'
    }).then((result) => {
      queueMicrotask(() => kickWafflePopoverPositionLoop());
      queueMicrotask(() => kickDropdownPopoverPositionLoop());
      setStatus(target, result?.supported === false ? 'unsupported' : 'mounted');
      if (result?.supported === false) revealLegacyFallback(target);
      return result;
    }).catch(() => {
      target.dataset.zoomWaffleMounted = 'false';
      setStatus(target, 'init-error');
      revealLegacyFallback(target);
      return null;
    });
  });
};

export const initCommonHeaderProfile = () => {
  if (document.querySelector(HEADER_SELECTOR)) return Promise.resolve(null);
  const target = document.querySelector(PROFILE_SELECTOR);
  if (!target || target.dataset.zoomProfileMounted === 'true') return Promise.resolve(null);
  installProfilePopoverPositionFix();

  target.dataset.zoomProfileMounted = 'true';
  const cmsGuid = getCmsGuid();
  return loadCommonHeaderSdk().then((sdk) => {
    if (!sdk?.createProfileMenu) {
      target.dataset.zoomProfileMounted = 'false';
      setStatus(target, 'sdk-missing');
      revealLegacyFallback(target);
      return null;
    }

    return sdk.createProfileMenu(target, {
      webBaseUrl: resolveWebBaseUrl(target),
      ...(cmsGuid ? { cmsGuid } : {}),
      useDark: false,
      systemFonts: true,
      enableSwitchUserLogin: false,
      productNameForTracking: 'zoom.com'
    }).then((result) => {
      queueMicrotask(() => kickProfilePopoverPositionLoop());
      setStatus(target, result?.supported === false ? 'unsupported' : 'mounted');
      if (result?.supported === false) revealLegacyFallback(target);
      return result;
    }).catch(() => {
      target.dataset.zoomProfileMounted = 'false';
      setStatus(target, 'init-error');
      revealLegacyFallback(target);
      return null;
    });
  });
};
