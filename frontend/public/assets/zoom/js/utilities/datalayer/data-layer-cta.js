import { checkUiLocation } from './common-ui-location-mapping.js'
import { contentTitleMap } from './contentTitleMap.js';

const specialCtaHandlers = [
  {
    selector: '.fdn-alert-banner--homepage-v2',
    handler: (linkElement, e) => {
      const bannerText =
        linkElement.querySelector('.fdn-alert-banner__text')?.innerText.trim().toLowerCase() || '';
      const linkText =
        linkElement.querySelector('.fdn-alert-banner__link')?.innerText.trim().toLowerCase() ||
        linkElement.dataset.enText?.trim().toLowerCase() ||
        'learn more';

      return {
        event: 'linkClick',
        linkText,
        linkUrl: linkElement.href,
        uiLocation: 'alert banner',
        contentTitle: bannerText
      };
    }
  },
];

function DataLayerCta() {
  this.buttonCta = Array.from(document.querySelectorAll(
    'a.fdn-button:not(.fdn-zdcm-feature-accordion__accordion a), .fdn-resource-link li a, .fdn-image-card, .fdn-video-card a, .fdn-box-card a, .fdn-blog-card a, .fdn-alert-banner,.custom-swiper-slider__slide-content a, .fdn-basic-cta__footnote a, a.fdn-zdcm-cards.zdcm-fdn-announcement-card'
  )).filter(el => !el.closest('header'));
}

DataLayerCta.prototype._init = function () {
  this._trackLinkClicks()
  this._featureAccordionClicks()
  this._trackAlertBannerClose();
  this._trackCarouselClicks();
  this._trackSliderLinkClicks();
  this._pricingSectionClicks()
  this._heroTabClicks()
}

DataLayerCta.prototype._trackLinkClicks = function () {
  this.buttonCta.forEach((link) =>
    link.addEventListener('click', (e) => this._handleLinkClick(e))
  )
}

DataLayerCta.prototype._featureAccordionClicks = function () {
  document.addEventListener('click', event => {
    try {
      const anchor = event.target.closest('.fdn-zdcm-feature-accordion__accordion a');
      if (!anchor) return;

      const sectionHeading = event.target
        .closest('.fdn-zdcm-feature-accordion')
        ?.querySelector(
          '.fdn-zdcm-feature-accordion__tab-active .fdn-zdcm-feature-accordion__tab-title'
        )
        ?.innerText
        ?.trim()
        .toLowerCase();

      let linkText =
        [...anchor.childNodes]
          .filter(node => node.nodeType === Node.TEXT_NODE)
          .map(node => node.textContent.trim())
          .join(' ')
          .toLowerCase() ||
        anchor.innerText.trim().toLowerCase();

      let contentTitle =
        anchor
          .closest('.wrapper')
          ?.querySelector('.module-columns-title')
          ?.innerText
          ?.trim() || '';

      if (sectionHeading) {
        contentTitle = contentTitle + ' - ' + sectionHeading;
      }

      const href = anchor.href || '';

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'linkClick',
        linkText,
        linkUrl: href,
        uiLocation: 'Cta Container',
        contentTitle
      });
    } catch (error) {
      // optional: console.log for debugging
      console.error('Error tracking link click:', error);
    }
  })
}

DataLayerCta.prototype._trackCarouselClicks = function () {
  document.addEventListener('click', (e) => {
    const slider = e.target.closest('.custom-swiper-slider');
    if (!slider) return;

    const nextBtn = e.target.closest('.custom-swiper-slider__button--next');
    const prevBtn = e.target.closest('.custom-swiper-slider__button--prev');
    const dot     = e.target.closest('.custom-swiper-slider__dot');

    if (!nextBtn && !prevBtn && !dot) return;
    let carouselName =
      slider.getAttribute('data-cmp-is') ||
      slider.closest('section')?.querySelector('h1, h2')?.innerText.trim();
    if (!carouselName) {
      const allSliders = document.querySelectorAll('.custom-swiper-slider');
      const index = Array.from(allSliders).indexOf(slider) + 1;
      carouselName = `carousel-${index}`;
    }
    requestAnimationFrame(() => {
      const dots = slider.querySelectorAll('.custom-swiper-slider__dot');
      let activeIndex = Array.from(dots).findIndex(d =>
        d.classList.contains('custom-swiper-slider__dot--active')
      );

      if (activeIndex < 0) activeIndex = 0;

      let type = '';
      let step = activeIndex + 1;

      if (nextBtn) type = 'next';
      else if (prevBtn) type = 'back';
      else if (dot) {
        type = 'dot';
        step = Array.from(dots).indexOf(dot) + 1;
      }

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'carouselClick',
        carouselName: carouselName,
        carouselInteraction: `${type} - ${step}`
      });
    });

  }, true);
};


DataLayerCta.prototype._pricingSectionClicks = function () {
  document.addEventListener('click', event => {
    try {
      const link = event.target.closest('.pricing-section a');
      if (!link || !link.href) return;

      const planTypeEl = link.querySelector('.plan-type');
      const linkText = planTypeEl ? planTypeEl.textContent.trim().toLowerCase() : '';

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'linkClick',
        linkText,
        linkUrl: link.href,
        uiLocation: 'small pricing card'
      });
    } catch (error) {
      console.error('Error tracking pricing section click:', error);
    }
  });
}

DataLayerCta.prototype._heroTabClicks = function () {
  document.addEventListener('click', event => {
    try {
      const tab = event.target.closest('.tabs a.tab');
      if (!tab || !tab.href) return;

      const linkText = tab.textContent.trim().toLowerCase();
      const baseLocation = checkUiLocation(tab);
      const uiLocation = baseLocation ? `${baseLocation} - tab` : 'tab';

      const contentTitle = tab.closest('.hero__content')
        ?.querySelector('.hero__title')?.innerText?.trim() || '';

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'linkClick',
        linkText,
        linkUrl: tab.href,
        uiLocation,
        contentTitle
      });
    } catch (error) {
      console.error('Error tracking hero tab click:', error);
    }
  });
}


DataLayerCta.prototype._trackAlertBannerClose = function () {
  document.addEventListener(
    'click',
    (e) => {
      const closeBtn = e.target.closest('.fdn-alert-banner__close');
      if (!closeBtn) return;

      const banner = closeBtn.closest('.fdn-alert-banner--homepage-v2');
      if (!banner) return;

      const contentTitle =
        banner.querySelector('.fdn-alert-banner__text')?.innerText.trim().toLowerCase() || '';

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'linkClick',
        linkText: 'close',
        linkUrl: undefined,
        uiLocation: 'alert banner',
        contentTitle
      });
    },
    true 
  );
};

DataLayerCta.prototype._getSpecialHandler = function (element) {
  for (const item of specialCtaHandlers) {
    if (element.matches(item.selector) || element.closest(item.selector)) {
      return item.handler;
    }
  }
  return null;
};


DataLayerCta.prototype._bindClickOnce = function (element) {
  if (element.dataset.dlBound === "true") return; // already bound
  element.addEventListener('click', (e) => this._handleLinkClick(e));
  element.dataset.dlBound = "true"; // mark as bound
}

DataLayerCta.prototype.rebindInsideContainer = function (containerId) {
  const selectors = [
    'a.fdn-button',
    '.fdn-resource-link li a',
    '.fdn-image-card',
    '.fdn-video-card a',
    '.fdn-box-card a',
    '.fdn-blog-card a',
    '.fdn-alert-banner'
  ];

  const container = document.getElementById(containerId);
  if (!container) return;

  const links = Array.from(container.querySelectorAll(selectors.join(',')));

  links.forEach(link => this._bindClickOnce(link));
}

DataLayerCta.prototype._isInExcludedSection = function (element) {
  const excludedSelectors = [
    '.bandwidth-calculator',
    '.fdn-zdcm-pricing-cards'
  ]
  return excludedSelectors.some(selector => {
    const section = document.querySelector(selector)
    return section && section.contains(element)
  })
}

DataLayerCta.prototype._trackSliderLinkClicks = function () {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('.custom-swiper-slider__slide-content a');
    if (!link) return;
    if (this.buttonCta.includes(link)) return;
    this._handleLinkClick(e);
  });
};

DataLayerCta.prototype._handleLinkClick = function (e) {
  let linkElement = e.target.closest('a')
  if (!linkElement) return

  const isInSlider = !!linkElement.closest('.custom-swiper-slider__slide-content');
  if (!isInSlider && !Array.from(this.buttonCta).includes(linkElement)) return

  e.stopPropagation()

  const specialHandler = this._getSpecialHandler(linkElement);

  if (specialHandler) {
    const eventData = specialHandler(linkElement, e);
    if (eventData) {
      window.dataLayer.push(eventData);
    }
    return;
  }

  const pricingCard = linkElement.closest('.fdn-zdcm-pricing-card')
  if (pricingCard) {
    e.preventDefault()

    const productElem = pricingCard.querySelector('.fdn-zdcm-plan')
    const product = productElem?.innerText?.replace(/\s+/g, ' ').trim() || 'Unknown Plan'
    const linkText = linkElement.innerText.split('\n')[0].trim()
    const linkUrl = linkElement.href
    const uiLocation = checkUiLocation(linkElement)
    const contentTitle = this._getContentTitle(linkElement)

    const formattedLinkText = `${product} - ${linkText}`

    const eventData = {
      event: 'linkClick',
      linkText: formattedLinkText,
      linkUrl: linkUrl,
      uiLocation: uiLocation,
      contentTitle: contentTitle
    }

    window.dataLayer.push(eventData)

    setTimeout(() => {
      window.location.href = linkUrl
    }, 200)

    return
  }

  if (this._isInExcludedSection(linkElement)) return

  let linkText = this._getVisibleText(linkElement).toLowerCase()
  const storyContent = linkElement.closest('.fdn-zdcm-customer-stories__story-content')
  if (storyContent) {
    const storyTitleEl = storyContent.querySelector('.fdn-zdcm-customer-stories__story-title')
    if (storyTitleEl?.innerText?.trim()) {
      linkText = storyTitleEl.innerText.replace(/\s+/g, ' ').trim().toLowerCase()
    }
  }
  let linkUrl = linkElement.href
  let uiLocation = checkUiLocation(linkElement)
  const extensionRegex = /\.(doc|txt|zip|exe|pdf|ppt|mp3|mp4)/i
  const isDownload = extensionRegex.test(linkUrl)

  if (isDownload) {
    this._handleDownloadEvent(linkElement, linkText, linkUrl, uiLocation)
  } else {
    this._handleLinkClickEvent(linkElement, linkText, linkUrl, uiLocation)
  }
}

DataLayerCta.prototype._handleDownloadEvent = function (linkElement, linkText, linkUrl, uiLocation) {
  const extensionRegex = /\.(doc|txt|zip|exe|pdf|ppt|mp3|mp4)/i
  const match = linkUrl.match(extensionRegex)
  const contentTitle = this._getContentTitle(linkElement) || ''

  if (match) {
    let eventData = {
      event: 'fileDownload',
      linkUrl: linkUrl,
      linkText: linkText,
      uiLocation: uiLocation,
      fileExtension: match[1]?.toLowerCase(),
      contentTitle: contentTitle
    }

    window.dataLayer.push(eventData)
  }
}

DataLayerCta.prototype._handleLinkClickEvent = function (linkElement, linkText, linkUrl, uiLocation) {
  const contentTitle = this._getContentTitle(linkElement)

  const eventData = {
    event: 'linkClick',
    linkText: linkText,
    linkUrl: linkUrl,
    uiLocation: uiLocation,
    contentTitle: contentTitle
  }

  window.dataLayer.push(eventData)
}

DataLayerCta.prototype._getContentTitle = function (element) {
  const normalizeTitle = (text = '') => text.replace(/\s+/g, ' ').trim()
  const extractTitle = (titleEl) => {
    if (!titleEl) return '';

    const normalizedText = normalizeTitle(titleEl.innerText || titleEl.textContent || '');
    if (normalizedText) {
      return normalizedText;
    }

    if (typeof titleEl.getAttribute === 'function') {
      const normalizedAttr = normalizeTitle(titleEl.getAttribute('alt') || titleEl.getAttribute('title') || '');
      if (normalizedAttr) {
        return normalizedAttr;
      }
    }

    return '';
  };

  const pricingCard = element.closest('.fdn-zdcm-pricing-card');
  if (pricingCard) {
    let parent = pricingCard.parentElement
    while (parent) {
      const titleWrapper = parent.querySelector('.zdcm-top-title-wrapper .module-columns-title');
      if (titleWrapper && titleWrapper.innerText.trim()) {
        return titleWrapper.innerText.trim();
      }
      parent = parent.parentElement;
    }
  }

  let parent = element;
  while (parent) {
    for (const { blockClass, titleSelector, parentSelector } of contentTitleMap) {
      const matchesBlock = parent.classList?.contains(blockClass);
      const matchesParent = !parentSelector || parent.closest(parentSelector);
      if (matchesBlock && matchesParent) {
        const titleEl = parentSelector
          ? (parent.closest('.hero__content')?.querySelector(titleSelector) || document.querySelector(titleSelector))
          : parent.querySelector(titleSelector);
        const normalizedTitle = extractTitle(titleEl);
        if (normalizedTitle) {
          return normalizedTitle;
        }
      }
    }
    parent = parent.parentElement;
  }

  const moduleSection = element.closest('.module-columns');
  if (moduleSection) {
    const mainTitle = moduleSection.querySelector('.module-columns-title');
    if (mainTitle?.innerText?.trim()) {
      return normalizeTitle(mainTitle.innerText);
    }
  }

  const closestModuleSection = element.closest('.module-columns');
  if (closestModuleSection) {
    const scopedModuleTitle = closestModuleSection.querySelector('.module-columns-title');
    if (scopedModuleTitle?.innerText?.trim() && !scopedModuleTitle.contains(element)) {
      return normalizeTitle(scopedModuleTitle.innerText);
    }
  }

  parent = element;
  while (parent) {
    const found = parent.querySelector('h1, h2, h3, h4');
    const normalizedTitle = normalizeTitle(found?.innerText);
    if (normalizedTitle) {
      return normalizedTitle;
    }
    parent = parent.parentElement;
  }
  const globalModuleTitle = document.querySelector('.zdcm-top-title-wrapper .module-columns-title');
  if (globalModuleTitle?.innerText?.trim()) {
    return normalizeTitle(globalModuleTitle.innerText);
  }

  const altText =
    element.querySelector('img')?.alt?.trim() ||
    element.querySelector('.sr-only')?.innerText?.trim();

  if (altText) {
    return altText;
  }

  return ''
}

DataLayerCta.prototype._getVisibleText = function (element) {
  const buttonElement = element.querySelector('[class*="fdn-button"], .fdn-resource-link__title')

  if (buttonElement) {
    return buttonElement.innerText.trim()
  }

  const textElements = element.querySelectorAll('span, h3, p')
  for (const el of textElements) {
    if (el.innerText.trim() && !el.classList.contains('visually-hidden')) {
      return el.innerText.trim()
    }
  }

  let visibleText = ''
  element.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement
      if (parent && !parent.classList.contains('visually-hidden')) {
        visibleText += node.textContent.trim() + ' '
      }
    }
  })

  return visibleText.trim()
}

export { DataLayerCta } 
