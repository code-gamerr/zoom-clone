const FLAG_KEY = 'redesign_navigation_popular_test'

const SDK_KEY_PRODUCTION = 'Cqoy8odRGzRELg3xLX9M1'
const SDK_KEY_NON_PRODUCTION = 'Qua3Kg4Ss5GVhoFfsXtGc'
const IS_PRODUCTION = window.location.hostname === 'www.zoom.com'

function resolveSdkKey (marker) {
  const fromMarkup = marker && marker.dataset && marker.dataset.sdkKey
  if (fromMarkup && fromMarkup.trim()) return fromMarkup.trim()
  return IS_PRODUCTION ? SDK_KEY_PRODUCTION : SDK_KEY_NON_PRODUCTION
}

function resolveDistBase () {
  if (typeof window !== 'undefined' && window.__ZOOM_DIST_BASE__) {
    return window.__ZOOM_DIST_BASE__
  }
  const scripts = document.querySelectorAll('script[src]')
  for (let i = 0; i < scripts.length; i++) {
    const src = scripts[i].src
    if (src.includes('/dist/') && src.includes('main')) {
      return src.substring(0, src.lastIndexOf('/') + 1)
    }
  }
  return '/dist/'
}

const DIST_BASE = resolveDistBase()
const SDK_URL = DIST_BASE + 'assets/vendor/optimizely.browser.umd.min.js'
const NAV_POPULAR_CSS_URL = DIST_BASE + 'components/product-hub-components/NavigationWorkplace/NavPopularRedesignTest.css'

let navPopularCssLoaded = false

function loadNavPopularCss () {
  if (navPopularCssLoaded) return
  navPopularCssLoaded = true
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = NAV_POPULAR_CSS_URL
  document.head.appendChild(link)
}

let sdkLoadPromise

function loadOptimizelySdk () {
  if (!sdkLoadPromise) {
    sdkLoadPromise = new Promise(function (resolve) {
      if (window.optimizelySdk) {
        resolve(window.optimizelySdk)
        return
      }
      const script = document.createElement('script')
      script.src = SDK_URL
      script.onload = function () {
        resolve(globalThis.optimizelySdk || window.optimizelySdk || null)
      }
      script.onerror = function (err) {
        console.error('[Optimizely] failed to load script', SDK_URL, err)
        resolve(null)
      }
      document.head.appendChild(script)
    })
  }
  return sdkLoadPromise
}

function getForcedVariationFromUrl () {
  return new URLSearchParams(window.location.search).get('optly_variation')
}

function getCookie (name) {
  const match = document.cookie.match(
    new RegExp(
      '(?:^|; )' + name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)'
    )
  )
  return match ? decodeURIComponent(match[1]) : null
}

function setCookie (name, value, days) {
  const d = new Date()
  d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000)
  document.cookie =
    encodeURIComponent(name) +
    '=' +
    encodeURIComponent(value) +
    '; expires=' +
    d.toUTCString() +
    '; path=/'
}

function uuidv4 () {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = window.crypto.getRandomValues(new Uint8Array(1))[0] & 0xf
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

// This site's own OptanonWrapper (see backup/en.html) reads consent the same
// way: a comma-separated list of category ids in window.OnetrustActiveGroups.
// C0002 = Performance Cookies, the category OneTrust configs typically use
// for analytics/experimentation tools like Optimizely. Confirm this mapping
// with privacy/legal for this property before relying on it.
const ONETRUST_ANALYTICS_CATEGORY = 'C0002'

function hasAnalyticsConsent () {
  if (typeof window.OnetrustActiveGroups !== 'string') return false
  return window.OnetrustActiveGroups.split(',').indexOf(ONETRUST_ANALYTICS_CATEGORY) !== -1
}

function getOrCreateVisitorId () {
  if (!hasAnalyticsConsent()) {
    return uuidv4()
  }
  let id = getCookie('_zm_visitor_guid')
  if (!id) {
    id = uuidv4()
    setCookie('_zm_visitor_guid', id, 365)
  }
  return id
}

function resolveDecisionIds (optimizelyClient, decision) {
  const config =
    typeof optimizelyClient.getOptimizelyConfig === 'function'
      ? optimizelyClient.getOptimizelyConfig()
      : null
  const feature = config && config.featuresMap && config.featuresMap[decision.flagKey]
  if (!feature) return null

  const experimentRules = feature.experimentRules || []
  const allRules = experimentRules.concat(feature.deliveryRules || [])
  let rule = allRules.find(function (r) {
    return r.key === decision.ruleKey
  })
  if (!rule) {
    // Forced decisions (setForcedDecision without a ruleKey) come back with
    // an empty decision.ruleKey, so fall back to whichever rule actually
    // defines the decided variation.
    rule = allRules.find(function (r) {
      return r.variationsMap && Object.prototype.hasOwnProperty.call(r.variationsMap, decision.variationKey)
    })
  }
  const variation = rule && rule.variationsMap && rule.variationsMap[decision.variationKey]
  const isExperiment = experimentRules.indexOf(rule) !== -1

  return {
    flagId: feature.id,
    experimentId: isExperiment && rule ? rule.id : null,
    variationId: variation ? variation.id : null,
    ruleId: rule ? rule.key : null
  }
}

function formatExperimentVariant (ids) {
  const parts = ['flagId:' + ids.flagId]
  if (ids.variationId) parts.push('variationId:' + ids.variationId)
  if (ids.experimentId) parts.push('experimentId:' + ids.experimentId)
  if (ids.ruleId) parts.push('ruleId:' + ids.ruleId)
  return parts.join('|')
}

function pushExperimentViewed (entry, decisionTimestamp) {
  window.dataLayer = window.dataLayer || []
  window.experimentVariantArray = window.experimentVariantArray || []
  if (window.experimentVariantArray.indexOf(entry) !== -1) return
  window.experimentVariantArray.push(entry)
  window.__experimentViewedTimestamp = window.__experimentViewedTimestamp || decisionTimestamp
  window.clearTimeout(window.__experimentViewedArrayTimer)
  window.__experimentViewedArrayTimer = window.setTimeout(function () {
    window.dataLayer.push({
      event: 'experimentViewedArray',
      serverEventTimestamp: window.__experimentViewedTimestamp,
      experimentVariantArray: window.experimentVariantArray.slice()
    })
  }, 0)
}

function trackDecision (optimizelyClient, decision, decisionTimestamp) {
  const ids = resolveDecisionIds(optimizelyClient, decision)
  if (!ids || !ids.flagId) {
    console.warn('[Optimizely] could not resolve ids for decision', decision)
    return
  }
  const entry = formatExperimentVariant(ids)

  if (hasAnalyticsConsent()) {
    pushExperimentViewed(entry, decisionTimestamp)
    return
  }
  window.addEventListener('OneTrustGroupsUpdated', function onGroupsUpdated () {
    if (!hasAnalyticsConsent()) return
    window.removeEventListener('OneTrustGroupsUpdated', onGroupsUpdated)
    pushExperimentViewed(entry, decisionTimestamp)
  })
}

function resolveFade () {
  window.clearTimeout(window.__optlyRevealTimeout)
  if (typeof window.__optlyReveal === 'function') window.__optlyReveal()
}

const NAV_POPULAR_TITLE_SELECTOR = '[data-nav-panel="popular"] .nav-main__title'
const NAV_POPULAR_MOBILE_TITLE_SELECTOR = '.nav-sidebar__accordion-btn[data-nav-panel="popular"]'
const NAV_POPULAR_TITLE_TEXT = 'Popular Products'
const NAV_POPULAR_GRID_SELECTOR = '[data-nav-panel="popular"] .nav-main__grid'

// Order here is also the display order applied to the surviving cards.
const NAV_POPULAR_CARDS = [
  {
    iconClass: 'icon-my-notes',
    imageSrc: DIST_BASE + 'assets/zoommedia/nav-popular-my-notes.webp',
    description: 'Capture and summarize every meeting with this AI note-taker.'
  },
  {
    iconClass: 'icon-zoommate',
    imageSrc: DIST_BASE + 'assets/zoommedia/nav-popular-zoommate.webp',
    description: 'AI that searches, automates, and completes action items.'
  }
]

function applyNavPopularVariation () {
  loadNavPopularCss()

  const title = document.querySelector(NAV_POPULAR_TITLE_SELECTOR)
  if (title) title.textContent = NAV_POPULAR_TITLE_TEXT

  const mobileTitle = document.querySelector(NAV_POPULAR_MOBILE_TITLE_SELECTOR)
  if (mobileTitle) {
    mobileTitle.textContent = NAV_POPULAR_TITLE_TEXT
    mobileTitle.setAttribute('aria-label', NAV_POPULAR_TITLE_TEXT)
  }

  const grid = document.querySelector(NAV_POPULAR_GRID_SELECTOR)
  if (!grid) return

  const cardsByIconClass = {}
  Array.prototype.slice.call(grid.querySelectorAll('.nav-main__card')).forEach(function (card) {
    const icon = card.querySelector('.nav-main__card-icon')
    const match = icon && NAV_POPULAR_CARDS.find(function (spec) { return icon.classList.contains(spec.iconClass) })
    if (!match) {
      card.remove()
      return
    }
    if (!card.querySelector('img')) {
      const img = document.createElement('img')
      img.loading = 'lazy'
      img.src = match.imageSrc
      card.insertBefore(img, icon)
    }
    if (!card.querySelector('.nav-main__card-label')) {
      const label = document.createElement('span')
      label.className = 'nav-main__card-label'
      let node = card.querySelector('.nav-main__card-icon')
      while (node) {
        const next = node.nextSibling
        label.appendChild(node)
        node = next
      }
      card.appendChild(label)
    }
    if (!card.querySelector('.nav-main__card-description') && match.description) {
      const description = document.createElement('p')
      description.className = 'nav-main__card-description'
      description.textContent = match.description
      card.appendChild(description)
    }
    card.classList.add('nav-main__card--popular-redesign')
    cardsByIconClass[match.iconClass] = card
  })

  NAV_POPULAR_CARDS.forEach(function (spec) {
    const card = cardsByIconClass[spec.iconClass]
    if (card) grid.appendChild(card)
  })
}

function applyDecision (variationKey) {
  if (variationKey === 'variation_b') applyNavPopularVariation()
}

const INIT_FLAG = '__optlyInitStarted__'

export function initOptimizely (marker) {
  if (window[INIT_FLAG]) return
  window[INIT_FLAG] = true

  const sdkKey = resolveSdkKey(marker)

  return loadOptimizelySdk().then(function (sdk) {
    if (!sdk?.createInstance) {
      console.warn('[Optimizely] SDK failed to load from', SDK_URL)
      resolveFade()
      return null
    }

    const optimizelyClient = sdk.createInstance({
      projectConfigManager: sdk.createPollingProjectConfigManager({
        sdkKey: sdkKey,
        autoUpdate: true,
        updateInterval: 60000
      }),
      eventProcessor: sdk.createBatchEventProcessor(),
      odpManager: sdk.createOdpManager()
    })

    optimizelyClient
      .onReady({ timeout: 5000 })
      .then(function () {
        const userId = getOrCreateVisitorId()
        const user = optimizelyClient.createUserContext(userId, {
          locale: navigator.language || 'en-US'
        })

        const forcedVariation = getForcedVariationFromUrl()
        if (forcedVariation) {
          user.setForcedDecision(
            { flagKey: FLAG_KEY },
            { variationKey: forcedVariation }
          )
        }

        const decision = user.decide(FLAG_KEY)
        const decisionTimestamp = new Date().toISOString()
        
        document.body.setAttribute('data-ab-variation', decision.variationKey)

        trackDecision(optimizelyClient, decision, decisionTimestamp)

        if (decision.enabled) applyDecision(decision.variationKey)
        resolveFade()
      })
      .catch(function (err) {
        console.warn(
          '[Optimizely] onReady failed; using static fallback content',
          err
        )
        resolveFade()
      })

    return optimizelyClient
  })
}
