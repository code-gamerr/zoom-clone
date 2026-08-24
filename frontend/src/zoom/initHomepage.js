import NavigationWorkplace from "@zoom/components/product-hub-components/NavigationWorkplace/NavigationWorkplace.js";
import Hero from "@zoom/components/modules/Hero/Hero.js";
import AlertBanner from "@zoom/components/foundation/AlertBanner/AlertBanner.js";
import CustomSwiperSlider from "@zoom/components/product-hub-components/CustomSwiperSlider/CustomSwiperSlider.js";
import Column from "@zoom/components/modules/Columns/Column.js";
import FeatureTabAccordion from "@zoom/components/product-hub-components/feature-tab-accordion/feature-tab-accordion.js";
import LogoSlide from "@zoom/components/foundation/LogoSlide/LogoSlide.js";
import BasicCta from "@zoom/components/foundation/BasicCta/BasicCta.js";
import CustomerStoriesExpandedCardsHover from "@zoom/components/product-hub-components/CustomerStoriesExpandedCards/CustomerStoriesExpandedCards.js";
import CustomerStoriesNewCards from "@zoom/components/product-hub-components/CustomerStoriesNewCards/CustomerStoriesNewCards.js";
import AnnouncementCardGridLayout from "@zoom/components/product-hub-components/AnnouncementCardGridLayout/AnnouncementCardGridLayout.js";
import FooterV1 from "@zoom/components/product-hub-components/Footer-v1/Footer-v1.js";
import Tabs from "@zoom/components/foundation/Tabs/Tabs.js";
import OptimizelyInit from "@zoom/components/foundation/OptimizelyInit/OptimizelyInit.js";
import { AccordionWidget } from "@zoom/js/utilities/accordion.js";
import { allCurrencyList } from "./currencyList.js";
import { rewriteCloneLinks } from "./cloneLinks.js";
import { initCookieConsentStub } from "./cookieConsentStub.js";
import { hydrateLazyMedia } from "./hydrateLazyMedia.js";

function pinHeroSwiper(slider) {
  if (!slider?.setInitialPositions) return;
  slider.stopAuto();
  slider.startAuto = () => {};
  slider.el?.addEventListener("mouseleave", () => slider.stopAuto());
  slider.setInitialPositions();
  slider.stopAuto();
}

function initCustomerStoriesComponents(root = document) {
  root.querySelectorAll('[data-cmp-is="zdcm-customer-stories-expanded-card"]').forEach((el) => new CustomerStoriesExpandedCardsHover(el));
  root.querySelectorAll('[data-cmp-is="fdn-zdcm-customer-stories"]').forEach((el) => new CustomerStoriesNewCards(el));
}

function initLogoSlideComponents(root = document) {
  const targets = Array.from(root.querySelectorAll('[data-cmp-is="fdn-logo-slide"]'));
  if (root.matches && root.matches('[data-cmp-is="fdn-logo-slide"]')) targets.push(root);
  targets.forEach((el) => new LogoSlide(el));
}

function hydrateVideos(root = document) {
  root.querySelectorAll("video").forEach((video) => {
    const source = video.querySelector("source[data-src], source:not([src])");
    if (source?.getAttribute("data-src")) {
      source.setAttribute("src", source.getAttribute("data-src"));
      source.removeAttribute("data-src");
      video.load();
    }
    if (video.id === "lazy-video" || video.dataset.autoplayClone === "true") {
      const tryPlay = () => {
        const playResult = video.play();
        if (playResult?.catch) playResult.catch(() => {});
      };
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(
          (entries, obs) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              tryPlay();
              obs.unobserve(entry.target);
            });
          },
          { threshold: 0.35, rootMargin: "80px 0px" }
        ).observe(video);
      } else {
        tryPlay();
      }
    }
  });
}

function preloadCloneFonts() {
  const fonts = [
    "/assets/zoom/assets/fonts/almaden-sans/AlmadenSans-Regular-WebXL.woff2",
    "/assets/zoom/assets/fonts/almaden-sans/AlmadenSans-Medium-WebXL.woff2",
    "/assets/zoom/assets/fonts/happy-face/HappyDisplay-SemiBold.woff2",
  ];
  fonts.forEach((href) => {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "font";
    link.type = "font/woff2";
    link.crossOrigin = "anonymous";
    link.href = href;
    document.head.appendChild(link);
  });
}

function bindSkipToChat() {
  const skipToChat = document.querySelector(".skip_to_chat");
  if (!skipToChat) return;
  skipToChat.addEventListener("click", (event) => {
    event.preventDefault();
    const elementToFocus = document.querySelector(".livesdk__invitation");
    if (!elementToFocus) return;
    elementToFocus.focus();
    elementToFocus.addEventListener("keydown", (keyEvent) => {
      if (keyEvent.key === "Enter") elementToFocus.click();
    });
  });
}

function cleanStoryHeadingsAndSrcset() {
  document.querySelectorAll(".fdn-zdcm-customer-stories__side-content__point  h3:empty").forEach((el) => el.remove());
  document.querySelectorAll("main#main img").forEach((img) => {
    const srcset = img.getAttribute("srcset");
    if (srcset) img.setAttribute("srcset", srcset.replace(/\s*\d+x$/, ""));
  });
}

export async function initHomepage() {
  window.__ZOOM_DIST_BASE__ = "/dist/";
  preloadCloneFonts();

  const marketVerify = document.getElementById("market-verify");
  if (marketVerify) marketVerify.value = "/market_verify/v2";

  rewriteCloneLinks(document);

  window.allCurrencyList = allCurrencyList;
  window.extraPageLoadFields = {
    ...(window.extraPageLoadFields || {}),
    pageType: "marketing",
  };
  window.initializeSwiperModules = initCustomerStoriesComponents;
  window.initializeLogoSlideModule = initLogoSlideComponents;

  document.querySelectorAll('[data-cmp-is="optimizely-init"]').forEach((el) => {
    if (window.location.hostname === "www.zoom.com") new OptimizelyInit(el);
    else document.body.setAttribute("data-ab-variation", "variation_b");
  });
  document.querySelectorAll('[data-cmp-is="navigation-workplace"]').forEach((el) => new NavigationWorkplace(el));
  document.querySelectorAll('[data-cmp-is="hero"]').forEach((el) => new Hero(el));
  document.querySelectorAll('[data-cmp-is="alert-banner"]').forEach((el) => new AlertBanner(el));
  document.querySelectorAll('[data-cmp-is="custom-swiper-slider"]').forEach((el) => {
    try {
      const slider = new CustomSwiperSlider(el);
      if (el.closest(".hero")) pinHeroSwiper(slider);
    } catch (error) {
      console.error("Failed to load CustomSwiperSlider:", error);
    }
  });
  document.querySelectorAll('[data-cmp-is="column"]').forEach((el) => new Column(el));

  // Feature tabs copy images from accordion panels into the desktop placeholder.
  // Those panels use data-src; hydrate them before FeatureTabAccordion runs updateContent.
  hydrateLazyMedia(document);

  const featureAccordions = [];
  document.querySelectorAll('[data-cmp-is="fdn-zdcm-accordion-tab"]').forEach((el) => {
    featureAccordions.push(new FeatureTabAccordion(el));
  });
  document.addEventListener("click", (event) => {
    const tab = event.target?.closest?.(".fdn-zdcm-feature-accordion__tab, [role='tab']");
    if (!tab) return;
    window.setTimeout(() => hydrateVideos(document), 400);
  });
  initLogoSlideComponents();
  document.querySelectorAll('[data-cmp-is="basic-cta"]').forEach((el) => new BasicCta(el));
  initCustomerStoriesComponents();
  document.querySelectorAll('[data-cmp-is="announcement-card"]').forEach((el) => new AnnouncementCardGridLayout(el));
  document.querySelectorAll('[data-cmp-is="zdcm-module-footer"]').forEach((el) => new FooterV1(el));
  document.querySelectorAll('[data-cmp-is="tabs"]').forEach((el) => new Tabs(el));
  document.querySelectorAll('[data-cmp-is="accordion"]').forEach((el) => {
    // Harvested markup already has is-initialized; still bind click handlers.
    new AccordionWidget(el);
  });

  await import("@zoom/js/utilities/swiper-bundle.min.js");
  await import("@zoom/js/utilities/lazy-images.js");
  hydrateLazyMedia(document);
  featureAccordions.forEach((accordion) => {
    accordion.preloadContent();
    accordion.updateContent();
  });
  if (typeof window.registerLazyImages === "function") {
    window.registerLazyImages(document);
  }
  hydrateVideos(document);
  await import("@zoom/js/utilities/my-notes-video.js");
  hydrateVideos(document);

  bindSkipToChat();
  cleanStoryHeadingsAndSrcset();

  // Harvested images already have real src; mark them loaded so Zoom's
  // `img.lazy { filter: blur(...) }` CSS does not leave Key features blurred.
  document.querySelectorAll("img.lazy").forEach((img) => {
    const src = img.getAttribute("src") || "";
    if (!src || src.startsWith("data:")) return;
    img.classList.add("lazy-loaded");
    img.dataset.lazyLoaded = "true";
  });

  const desktopMediaQuery = window.matchMedia("(min-width: 1025px)");
  const activateLegacyCommonHeaderFallback = (reason = "viewport") => {
    const sdkContainer = document.querySelector(".nav-utils__group--common-header-sdk");
    if (sdkContainer) {
      sdkContainer.dataset.zoomFallbackActive = "true";
      sdkContainer.dataset.zoomFallbackReason = reason;
      sdkContainer.style.display = "none";
    }
    const legacyProfile = document.querySelector(".nav-utils__group--profile.is-sdk-fallback");
    if (legacyProfile) legacyProfile.style.removeProperty("display");
    const legacyTrailing = document.querySelector(".nav-utils__group--trailing");
    if (legacyTrailing) legacyTrailing.style.removeProperty("display");
  };
  const syncCommonHeaderByViewport = () => {
    if (!desktopMediaQuery.matches) activateLegacyCommonHeaderFallback();
  };
  syncCommonHeaderByViewport();
  desktopMediaQuery.addEventListener("change", syncCommonHeaderByViewport);

  initCookieConsentStub();
}
