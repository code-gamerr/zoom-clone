import NavigationWorkplace from './components/product-hub-components/NavigationWorkplace/NavigationWorkplace.js';
import Hero from './components/modules/Hero/Hero.js';
import AlertBanner from './components/foundation/AlertBanner/AlertBanner.js';
import CustomSwiperSlider from './components/product-hub-components/CustomSwiperSlider/CustomSwiperSlider.js';
import Column from './components/modules/Columns/Column.js';
import FeatureTabAccordion from './components/product-hub-components/feature-tab-accordion/feature-tab-accordion.js';
import LogoSlide from './components/foundation/LogoSlide/LogoSlide.js';
import BasicCta from './components/foundation/BasicCta/BasicCta.js';
import CustomerStoriesExpandedCardsHover from './components/product-hub-components/CustomerStoriesExpandedCards/CustomerStoriesExpandedCards.js';
import CustomerStoriesNewCards from './components/product-hub-components/CustomerStoriesNewCards/CustomerStoriesNewCards.js';
import AnnouncementCardGridLayout from './components/product-hub-components/AnnouncementCardGridLayout/AnnouncementCardGridLayout.js';
import FooterV1 from './components/product-hub-components/Footer-v1/Footer-v1.js';
import Tabs from './components/foundation/Tabs/Tabs.js';
import OptimizelyInit from './components/foundation/OptimizelyInit/OptimizelyInit.js';

function initCustomerStoriesComponents(root = document) {
  root.querySelectorAll('[data-cmp-is="zdcm-customer-stories-expanded-card"]').forEach(el => new CustomerStoriesExpandedCardsHover(el));
  root.querySelectorAll('[data-cmp-is="fdn-zdcm-customer-stories"]').forEach(el => new CustomerStoriesNewCards(el));
}

function initLogoSlideComponents(root = document) {
  const targets = Array.from(root.querySelectorAll('[data-cmp-is="fdn-logo-slide"]'));
  if (root.matches && root.matches('[data-cmp-is="fdn-logo-slide"]')) targets.push(root);
  targets.forEach(el => new LogoSlide(el));
}

// Exposed so non-module scripts (e.g. the market-based UK content swap in en.html/index.html)
// can re-attach these components after replacing the swapped-in markup at runtime.
window.initializeSwiperModules = initCustomerStoriesComponents;
window.initializeLogoSlideModule = initLogoSlideComponents;

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-cmp-is="optimizely-init"]').forEach(el => new OptimizelyInit(el));
  document.querySelectorAll('[data-cmp-is="navigation-workplace"]').forEach(el => new NavigationWorkplace(el));
  document.querySelectorAll('[data-cmp-is="hero"]').forEach(el => new Hero(el));
  document.querySelectorAll('[data-cmp-is="alert-banner"]').forEach(el => new AlertBanner(el));
  document.querySelectorAll('[data-cmp-is="custom-swiper-slider"]').forEach(el => new CustomSwiperSlider(el));
  document.querySelectorAll('[data-cmp-is="column"]').forEach(el => new Column(el));
  document.querySelectorAll('[data-cmp-is="fdn-zdcm-accordion-tab"]').forEach(el => new FeatureTabAccordion(el));
  initLogoSlideComponents();
  document.querySelectorAll('[data-cmp-is="basic-cta"]').forEach(el => new BasicCta(el));
  initCustomerStoriesComponents();
  document.querySelectorAll('[data-cmp-is="announcement-card"]').forEach(el => new AnnouncementCardGridLayout(el));
  document.querySelectorAll('[data-cmp-is="zdcm-module-footer"]').forEach(el => new FooterV1(el));
  document.querySelectorAll('[data-cmp-is="tabs"]').forEach(el => new Tabs(el));

  const hasCommonHeaderSdkTargets = () => {
    return Boolean(document.querySelector('[data-zoom-waffle-menu], [data-zoom-profile-menu]'));
  };
  const isDesktopViewport = () => window.matchMedia('(min-width: 1025px)').matches;
  const hasCommonHeaderSdkFailure = () => {
    const failureStatuses = ['sdk-missing', 'unsupported', 'init-error'];
    return Array.from(document.querySelectorAll('[data-zoom-waffle-menu], [data-zoom-profile-menu]'))
      .some((target) => failureStatuses.includes(target.dataset.zoomHeaderStatus));
  };
  let commonHeaderAuthenticated = window.zoomAuthResolved?.authenticated === true;
  const isCommonHeaderAuthenticated = () => {
    return commonHeaderAuthenticated || window.zoomAuthResolved?.authenticated === true;
  };
  const showCommonHeaderSdkContainer = () => {
    if (hasCommonHeaderSdkFailure()) {
      activateLegacyCommonHeaderFallback('sdk');
      return false;
    }
    const sdkContainer = document.querySelector('.nav-utils__group--common-header-sdk');
    if (sdkContainer) {
      sdkContainer.dataset.zoomFallbackActive = 'false';
      sdkContainer.removeAttribute('data-zoom-fallback-reason');
      sdkContainer.style.removeProperty('display');
    }
    const legacyProfile = document.querySelector('.nav-utils__group--profile.is-sdk-fallback');
    if (legacyProfile) legacyProfile.style.display = 'none';
    const legacyTrailing = document.querySelector('.nav-utils__group--trailing');
    if (legacyTrailing) {
      if (isCommonHeaderAuthenticated()) {
        legacyTrailing.style.display = 'none';
      } else {
        legacyTrailing.style.removeProperty('display');
      }
    }
    return true;
  };
  const activateLegacyCommonHeaderFallback = (reason = 'viewport') => {
    const sdkContainer = document.querySelector('.nav-utils__group--common-header-sdk');
    if (sdkContainer) {
      sdkContainer.dataset.zoomFallbackActive = 'true';
      sdkContainer.dataset.zoomFallbackReason = reason;
      sdkContainer.style.display = 'none';
    }
    const legacyProfile = document.querySelector('.nav-utils__group--profile.is-sdk-fallback');
    if (legacyProfile) {
      legacyProfile.style.removeProperty('display');
    }
    const legacyTrailing = document.querySelector('.nav-utils__group--trailing');
    if (legacyTrailing) legacyTrailing.style.removeProperty('display');
  };

  let commonHeaderMenusInitPromise = null;
  const hasMountedCommonHeaderSdk = () => {
    return Array.from(document.querySelectorAll('[data-zoom-waffle-menu], [data-zoom-profile-menu]'))
      .some((target) => target.dataset.zoomHeaderStatus === 'mounted');
  };
  // Auth state cannot change without a navigation, so a late "authenticated" answer means the
  // earlier decision was a guess made before market-verify replied. Drop the memoized attempt
  // and the failure statuses so the SDK gets one real try. No-op once something is mounted.
  const resetCommonHeaderSdkStateForRetry = () => {
    if (hasMountedCommonHeaderSdk()) return;
    document.querySelectorAll('[data-zoom-waffle-menu], [data-zoom-profile-menu]').forEach((target) => {
      delete target.dataset.zoomHeaderStatus;
    });
    commonHeaderMenusInitPromise = null;
  };
  const loadCommonHeaderMenusForAuthenticatedUser = () => {
    if (!hasCommonHeaderSdkTargets()) return Promise.resolve();
    if (!isDesktopViewport()) {
      activateLegacyCommonHeaderFallback();
      return Promise.resolve();
    }
    if (!showCommonHeaderSdkContainer()) return Promise.resolve();
    if (commonHeaderMenusInitPromise) return commonHeaderMenusInitPromise;
    commonHeaderMenusInitPromise = import('./js/utilities/common-header-menus.js')
      .then(({ initCommonHeaderMenus }) => initCommonHeaderMenus())
      .catch((error) => {
        commonHeaderMenusInitPromise = null;
        console.error('[common-header] Failed to initialize profile/waffle menus', error);
      });
    return commonHeaderMenusInitPromise;
  };
  const syncCommonHeaderByViewport = () => {
    if (isDesktopViewport()) {
      loadCommonHeaderMenusForAuthenticatedUser();
      return;
    }
    activateLegacyCommonHeaderFallback();
  };

  document.addEventListener('marketVerifyResponse', (event) => {
    const authenticated = event?.detail?.body?.userStatus === 'authenticated';
    window.zoomAuthResolved = { authenticated };
    const wasAuthenticated = commonHeaderAuthenticated === true;
    commonHeaderAuthenticated = authenticated;
    if (authenticated) {
      if (!wasAuthenticated) resetCommonHeaderSdkStateForRetry();
      loadCommonHeaderMenusForAuthenticatedUser();
    } else {
      activateLegacyCommonHeaderFallback('default');
    }
  });

  // Keep desktop/tablet/mobile behavior in sync on initial load and viewport resize.
  syncCommonHeaderByViewport();
  const desktopMediaQuery = window.matchMedia('(min-width: 1025px)');
  desktopMediaQuery.addEventListener('change', syncCommonHeaderByViewport);
  if (typeof desktopMediaQuery.addListener === 'function') {
    desktopMediaQuery.addListener(syncCommonHeaderByViewport);
  }
});
