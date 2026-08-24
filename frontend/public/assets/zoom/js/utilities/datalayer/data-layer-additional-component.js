function DataLayerAdditionalComponent() {}

DataLayerAdditionalComponent.prototype._init = function () {
  this._ClickEvents()
}

DataLayerAdditionalComponent.prototype._ClickEvents = function () {
  this._linkClickTracking()
}

function _normalizeText(el) {
  return el?.textContent?.replace(/\s+/g, ' ').trim() || ''
}

DataLayerAdditionalComponent.prototype._linkClickTracking = function () {
  window.dataLayer = window.dataLayer || []

  const configs = [
    {
      uiLocation: 'Customer Stories Swiper',
      selector:
        '[data-cmp-is="zdcm-customer-stories-expanded-card"] .swiper-wrapper .swiper-slide a',
      getPayload: (anchor) => {
        const slide = anchor.closest('.zdcm-cs-expanded-card__swiper-slide.expanded')
        const section = anchor.closest('.wrapper') || document
        return {
          linkText: _normalizeText(slide?.querySelector('.zdcm-cs-expanded-card__content__heading')),
          contentTitle: _normalizeText(section?.querySelector('.module-columns-title'))
        }
      }
    },
    {
      uiLocation: 'Resources Carousel',
      selector: '[data-cmp-is="zdcm-resources-carousel"] .zdcm-resources a',
      getPayload: (anchor) => {
        const carousel = anchor.closest('.zdcm-resources-carousel')
        const titleEl = anchor.querySelector('h2.zdcm-resources-right__title p')
        return {
          linkText: _normalizeText(titleEl) || anchor.getAttribute('aria-label') || '',
          contentTitle: _normalizeText(carousel?.querySelector('h2.big-font.font-happy'))
        }
      }
    }
  ]

  try {
    configs.forEach(({ uiLocation, selector, getPayload }) => {
      document.querySelectorAll(selector).forEach((anchor) => {
        if (!anchor) return
        anchor.addEventListener('click', () => {
          try {
            const href = anchor.getAttribute('href')
            if (!href) return
            const { linkText, contentTitle } = getPayload(anchor)
            window.dataLayer.push({
              event: 'linkClick',
              linkText: linkText || '',
              linkUrl: href,
              uiLocation,
              contentTitle: contentTitle || 'undefined'
            })
          } catch (err) {
            console.error(`Link click tracking error (${uiLocation}):`, err)
          }
        })
      })
    })
  } catch (err) {
    console.error('Link click tracking initialization failed:', err)
  }
}

export { DataLayerAdditionalComponent }
