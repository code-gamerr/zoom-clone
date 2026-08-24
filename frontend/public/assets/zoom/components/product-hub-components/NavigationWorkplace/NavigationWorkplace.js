import { getCookie, eraseCookieByPath } from '../../../js/utilities/utilities.js'
import { BlockVisibilityService } from '../../../js/utilities/block-visibility.js'
import { DataLayerTracking } from '../../../js/utilities/data-layer.js'
import { callPricingAPI } from '../../../js/utilities/pricing.js'
import { initializePricingComponents } from '../../../js/utilities/common-pricing-component.js'
import { initVisitorGuidSync } from '../../../js/utilities/visitor-guid-sync.js'

// Run at module evaluation, before `initNavigationWorkplace` reaches `createCookie('_zm_visitor_guid')`:
// a GUID arriving from zoom.us must be adopted *before* this domain mints one of its own, and the
// query param must be stripped as early as possible so it never reaches analytics or a Referer header.
// Outside the init function on purpose — the sync must not depend on the nav markup being present.
initVisitorGuidSync()

/**
 * Navigation Workplace (Zoom Workplace style) - init for drawer (mobile) and mega panel (desktop).
 * Binds hamburger → drawer toggle and primary nav links (Products, AI, Solutions) → mega slide-down.
 * Meet / More utils dropdowns close the mega panel when opened; document capture closes dropdowns and
 * mega on outside click (Escape closes all; Escape uses capture so search/Coveo inputs cannot block it).
 * @param {HTMLElement} el - Root element containing .nav-workspace
 */
export function initNavigationWorkplace(el) {
  if (!el) return
  const workspace = el.querySelector('.nav-workspace') || el
  const drawer = workspace.querySelector('#nav-drawer')
  const mega = workspace.querySelector('#nav-mega')
  if (!drawer || !mega) return

  const isTablet = () =>
    window.matchMedia('(min-width: 768px) and (max-width: 1024px)').matches

  const isMobile = () => window.matchMedia('(max-width: 767px)').matches
  const isDesktop = () => window.matchMedia('(min-width: 1025px)').matches
  const STICKY_SCROLL_THRESHOLD = 24
  const getViewportTier = () => (isMobile() ? 'mobile' : isTablet() ? 'tablet' : 'desktop')
  let lastViewportTier = getViewportTier()

  /** Primary mega trigger (button) for restoring focus when the mega panel closes. */
  let lastMegaMenuTrigger = null

  const MEGA_FOCUSABLE_SELECTOR = [
    'a[href]:not([tabindex="-1"])',
    'button:not([disabled]):not([tabindex="-1"])',
    'input:not([disabled]):not([tabindex="-1"])',
    'select:not([disabled]):not([tabindex="-1"])',
    'textarea:not([disabled]):not([tabindex="-1"])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',')

  const isMegaSubtreeHiddenForFocus = (el) => {
    if (!(el instanceof HTMLElement)) return true
    let node = el
    while (node && node !== mega) {
      if (node.hasAttribute('hidden')) return true
      if (node.getAttribute('aria-hidden') === 'true') return true
      const cs = window.getComputedStyle(node)
      if (cs.display === 'none' || cs.visibility === 'hidden') return true
      node = node.parentElement
    }
    return false
  }

  const getFirstFocusableInActiveMega = () => {
    const activeLayout = mega.querySelector('.nav-layout.nav-layout--active:not([hidden])')
    if (!activeLayout) return null
    const nodes = activeLayout.querySelectorAll(MEGA_FOCUSABLE_SELECTOR)
    for (const node of nodes) {
      if (node.disabled) continue
      if (isMegaSubtreeHiddenForFocus(node)) continue
      return node
    }
    return null
  }

  /**
   * Sidebar list row targets for roving keys: one focusable per `.nav-sidebar__item` (accordion
   * button or standalone `.nav-sidebar__link`).
   */
  const listMegaSidebarNavRows = (list) => {
    if (!list) return []
    return Array.from(list.querySelectorAll(':scope > .nav-sidebar__item'))
      .map((li) => li.querySelector(':scope > .nav-sidebar__accordion-btn') || li.querySelector(':scope > a.nav-sidebar__link[href]'))
      .filter(Boolean)
  }

  /** Tab order within the relocated main column (desktop/tablet mega host). */
  const listFocusablesInMegaPanelHost = (layout) => {
    const host = layout?.querySelector('[data-nav-mega-panel-host]')
    if (!host || host.hidden || host.getAttribute('aria-hidden') === 'true') return []
    return Array.from(host.querySelectorAll(MEGA_FOCUSABLE_SELECTOR)).filter((el) => {
      if (el.disabled) return false
      if (el.closest('[inert]')) return false
      let node = el
      while (node && node !== host) {
        if (node.hasAttribute('hidden')) return false
        if (node.getAttribute('aria-hidden') === 'true') return false
        const cs = window.getComputedStyle(node)
        if (cs.display === 'none' || cs.visibility === 'hidden') return false
        node = node.parentElement
      }
      return !isMegaSubtreeHiddenForFocus(el)
    })
  }

  /** First visible `a[href]` inside the mega strip footer (tab order after `.nav-main__promo-link`). */
  const getFirstFocusableMegaNavFooterContentAnchor = () => {
    const root = mega.querySelector(':scope > footer.nav-footer .nav-footer__content')
    if (!root) return null
    const nodes = root.querySelectorAll('a[href]:not([tabindex="-1"])')
    for (const el of nodes) {
      if (!(el instanceof HTMLAnchorElement)) continue
      let node = el
      while (node && node !== root) {
        if (node.hasAttribute('hidden')) break
        if (node.getAttribute('aria-hidden') === 'true') break
        const cs = window.getComputedStyle(node)
        if (cs.display === 'none' || cs.visibility === 'hidden') break
        node = node.parentElement
      }
      if (node !== root) continue
      if (isMegaSubtreeHiddenForFocus(el)) continue
      return el
    }
    return null
  }

  const tryFocusFirstNavMainCardInPanel = (layout, panelId) => {
    if (!layout || !panelId) return false
    const panel = layout.querySelector(`.nav-main__panel[data-nav-panel="${panelId}"]`)
    if (!panel || panel.hidden) return false
    const grid = panel.querySelector('.nav-main__grid')
    if (!grid) return false
    const cards = grid.querySelectorAll('a.nav-main__card[href], button.nav-main__card:not([disabled])')
    for (const el of cards) {
      if (isMegaSubtreeHiddenForFocus(el)) continue
      el.focus({ preventScroll: true })
      return true
    }
    return false
  }

  /**
   * #nav-mega follows the header in DOM order; the main column lives in [data-nav-mega-panel-host]
   * after the sidebar `<ul>`, so the first focusable in tree order is a sidebar control — Tab would
   * skip the grid. On desktop, open into the first card of the default section (Products/AI sidebar).
   */
  const focusFirstInActiveMegaDesktop = () => {
    if (!isDesktop()) return
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const activeLayout = mega.querySelector('.nav-layout.nav-layout--active:not([hidden])')
        if (
          activeLayout &&
          (activeLayout.classList.contains('nav-layout--products') ||
            activeLayout.classList.contains('nav-layout--ai')) &&
          activeLayout.querySelector('.nav-sidebar__list')
        ) {
          const expandedBtn = activeLayout.querySelector('.nav-sidebar__accordion-btn[aria-expanded="true"]')
          const pid = expandedBtn?.getAttribute('data-nav-panel')
          if (pid && tryFocusFirstNavMainCardInPanel(activeLayout, pid)) return
        }
        const target = getFirstFocusableInActiveMega()
        target?.focus({ preventScroll: true })
      })
    })
  }

  /**
   * Mega sidebar: after opening/switching a section, move focus to the first product card so Tab
   * order matches the main column.
   */
  const focusFirstNavMainCardInSidebarPanel = (layout, panelId) => {
    if (isMobile()) return
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        tryFocusFirstNavMainCardInPanel(layout, panelId)
      })
    })
  }

  /** “View more / less” card grids: mobile only. */
  const useCollapsibleMobileCardGrids = () =>
    isMobile()
  const viewMoreText = workspace.getAttribute('data-view-more') || 'View more'
  const viewLessText = workspace.getAttribute('data-view-less') || 'View less'

  /**
   * Single #nav-hamburger:
   * - ≤767px: park in .nav-utils after Meet dropdown (same as pre–waffle menu: beside .nav-utils__dropdown-panel).
   *   `.nav-utils__more` lives inside `.nav-utils__dropdown--more`, so never use trailing.insertBefore(h, more) — more is not a child of trailing.
   * - ≥768px: after back, before logo in .nav-header.
   */
  const syncHamburgerSlot = () => {
    const hamburger = workspace.querySelector('#nav-hamburger')
    const header = workspace.querySelector('.nav-header')
    const logo = header?.querySelector('.nav-header__logo')
    const back = header?.querySelector('.nav-header__back')
    if (!hamburger || !header) return

    if (isMobile()) {
      const profileGroup = workspace.querySelector('.nav-utils__group--profile')
      if (profileGroup?.parentNode) {
        profileGroup.insertAdjacentElement('afterend', hamburger)
      } else {
        const meetDropdownEl = workspace.querySelector('#nav-meet-trigger')?.closest('.nav-utils__dropdown')
        if (meetDropdownEl?.parentNode) {
          meetDropdownEl.insertAdjacentElement('afterend', hamburger)
        } else {
          const moreBtn = workspace.querySelector('#nav-more-trigger')
          const moreParent = moreBtn?.parentNode
          if (moreBtn && moreParent) {
            moreParent.insertBefore(hamburger, moreBtn)
          } else {
            workspace.querySelector('.nav-utils')?.appendChild(hamburger)
          }
        }
      }
    } else if (logo?.parentNode === header) {
      header.insertBefore(hamburger, logo)
    } else if (back) {
      back.insertAdjacentElement('afterend', hamburger)
    }

    // Mark ready only after first successful slot sync to prevent initial mobile jump.
    workspace.classList.add('is-hamburger-slot-ready')
  }

  /** Tablet or phone: mega uses overlay / narrow layout; Back should return to drawer. */
  const isNarrowMegaViewport = () =>
    window.matchMedia('(max-width: 1024px)').matches

  const layoutByPrimary = {
    products: 'products',
    ai: 'ai',
    solutions: 'solutions',
    language: 'language'
  }

  const firstPanelByLayout = {
    products: workspace.querySelector('.nav-layout--products .nav-sidebar__accordion-btn')?.getAttribute('data-nav-panel'),
    ai: workspace.querySelector('.nav-layout--ai .nav-sidebar__accordion-btn')?.getAttribute('data-nav-panel')
  }

  /** Mobile mega: show first two cards by default, reveal rest on demand. */
  const MOBILE_CARD_GRID_VISIBLE_MAX = 9
  const MOBILE_PANEL_SECTION_VISIBLE_MAX = 2

  const syncMobileNavMainCardGrids = () => {
    const resetAllCardOrderOverrides = () => {
      workspace.querySelectorAll('#nav-mega .nav-main__grid').forEach((grid) => {
        grid.classList.remove('nav-main__grid--mobile-odd-even-flow')
        grid.classList.remove('nav-main__grid--mobile-collapsible')
      })
      workspace.querySelectorAll('#nav-mega .nav-main__grid > .nav-main__card').forEach((card) => {
        card.style.removeProperty('order')
        card.removeAttribute('hidden')
      })
      workspace.querySelectorAll('#nav-mega .nav-main__panel-content').forEach((content) => {
        content.classList.remove('nav-main__grid--mobile-collapsible')
      })
      workspace.querySelectorAll('#nav-mega .nav-main-heading > [class*="nav-main__heading-col-"]').forEach((col) => {
        col.removeAttribute('hidden')
      })
      workspace.querySelectorAll('#nav-mega .nav-main__panel-toggle').forEach((toggle) => {
        toggle.remove()
      })
    }

    // On resize/rotate or desktop/tablet states, clear stale inline order values first.
    resetAllCardOrderOverrides()

    const panels = workspace.querySelectorAll(
      '#nav-mega .nav-layout--products .nav-sidebar__list .nav-main__panel[data-nav-panel], #nav-mega .nav-layout--ai .nav-sidebar__list .nav-main__panel[data-nav-panel]'
    )

    panels.forEach((panel) => {
      const panelId = panel.getAttribute('data-nav-panel')
      if (!panelId) return

      const panelContent = panel.querySelector(':scope > .nav-main__panel-content')
      const panelHeading = panelContent?.querySelector(':scope > .nav-main-heading')
      const panelSectionColumns = panelHeading
        ? Array.from(panelHeading.children).filter((node) =>
            /(^|\s)nav-main__heading-col-/.test(node.className)
          )
        : []

      if (panelHeading && panelSectionColumns.length > MOBILE_PANEL_SECTION_VISIBLE_MAX) {
        const expanded = panel.getAttribute('data-nav-panel-expanded') === 'true'
        let panelToggle = panelContent?.querySelector(':scope > .nav-main__panel-toggle')

        if (useCollapsibleMobileCardGrids()) {
          panelContent?.classList.add('nav-main__grid--mobile-collapsible')
          panelSectionColumns.forEach((sectionCol, index) => {
            if (index >= MOBILE_PANEL_SECTION_VISIBLE_MAX && !expanded) {
              sectionCol.setAttribute('hidden', '')
            } else {
              sectionCol.removeAttribute('hidden')
            }
          })

          if (!panelToggle && panelContent) {
            panelToggle = document.createElement('button')
            panelToggle.type = 'button'
            panelToggle.className = 'nav-main__grid-toggle nav-main__panel-toggle'
            panelContent.appendChild(panelToggle)
          }

          if (panelToggle) {
            panelToggle.setAttribute('aria-expanded', String(expanded))
            panelToggle.textContent = expanded ? viewLessText : viewMoreText
          }
        }
      }

      const grid = panel.querySelector(':scope > .nav-main__panel-content > .nav-main__grid')
      if (!grid) return

      const cards = Array.from(grid.querySelectorAll(':scope > .nav-main__card'))
      const applyMobileOddEvenVisualOrder = () => {
        const panelId = panel.getAttribute('data-nav-panel')
        // Keep AI Resources in source order on mobile; other panels use odd/even visual flow.
        if (panelId === 'ai-resources' || !useCollapsibleMobileCardGrids() || cards.length < 2) {
          grid.classList.remove('nav-main__grid--mobile-odd-even-flow')
          cards.forEach((card) => card.style.removeProperty('order'))
          return cards
        }

        grid.classList.add('nav-main__grid--mobile-odd-even-flow')
        const oddCount = Math.ceil(cards.length / 2)
        cards.forEach((card, index) => {
          const oneBased = index + 1
          const isOdd = oneBased % 2 === 1
          const order = isOdd ? Math.ceil(oneBased / 2) : oddCount + oneBased / 2
          card.style.order = String(order)
        })

        return [...cards].sort((a, b) => {
          const aOrder = parseInt(a.style.order || '0', 10)
          const bOrder = parseInt(b.style.order || '0', 10)
          return aOrder - bOrder
        })
      }

      const teardownCollapsible = () => {
        cards.forEach((c) => c.removeAttribute('hidden'))
        grid.classList.remove('nav-main__grid--mobile-collapsible')
        grid.removeAttribute('data-nav-grid-expanded')
        grid.querySelector(':scope > .nav-main__grid-toggle')?.remove()
      }

      applyMobileOddEvenVisualOrder()

      if (!useCollapsibleMobileCardGrids() || cards.length <= MOBILE_CARD_GRID_VISIBLE_MAX) {
        teardownCollapsible()
        return
      }

      grid.classList.add('nav-main__grid--mobile-collapsible')
      let toggle = grid.querySelector(':scope > .nav-main__grid-toggle')
      if (!toggle) {
        toggle = document.createElement('button')
        toggle.type = 'button'
        toggle.className = 'nav-main__grid-toggle'
        grid.appendChild(toggle)
      }

      const expanded = grid.getAttribute('data-nav-grid-expanded') === 'true'
      toggle.setAttribute('aria-expanded', String(expanded))
      toggle.textContent = expanded ? viewLessText : viewMoreText

      // Keep collapsed state anchored to original card sequence (1,2,3...)
      cards.forEach((card, index) => {
        if (index >= MOBILE_CARD_GRID_VISIBLE_MAX && !expanded) {
          card.setAttribute('hidden', '')
        } else {
          card.removeAttribute('hidden')
        }
      })
    })
  }

  /**
   * Tablet/desktop: move the visible .nav-main__panel into [data-nav-mega-panel-host] for grid layout.
   * Mobile (<=767px): panels stay under each .nav-sidebar__accordion-panel (accordion in place); host unused.
   */
  const getAccordionSlot = (layout, panelId) => {
    if (!layout || !panelId) return null
    const btn = Array.from(layout.querySelectorAll('.nav-sidebar__accordion-btn')).find(
      (b) => b.getAttribute('data-nav-panel') === panelId
    )
    const li = btn?.closest('li')
    return li?.querySelector('.nav-sidebar__accordion-panel') ?? null
  }

  const demountAllPanelsFromHost = (layout, host) => {
    Array.from(host.querySelectorAll(':scope > .nav-main__panel')).forEach((panel) => {
      const id = panel.getAttribute('data-nav-panel')
      const slot = id ? getAccordionSlot(layout, id) : null
      if (slot) slot.appendChild(panel)
    })
  }

  /** Panel targeted by the expanded accordion control (works when panels live in host or in-list). */
  const resolveVisibleMainPanel = (layout) => {
    if (!layout) return null
    const expandedBtn = layout.querySelector('.nav-sidebar__accordion-btn[aria-expanded="true"]')
    const pid = expandedBtn?.getAttribute('data-nav-panel')
    if (pid) {
      const p = layout.querySelector(`.nav-main__panel[data-nav-panel="${pid}"]`)
      if (p) return p
    }
    return layout.querySelector('.nav-main__panel:not([hidden])')
  }

  /**
   * Mobile: each row’s panel follows only that row’s button (multiple rows may be open).
   */
  const syncMobileAccordionPanelsFromButtons = (layout) => {
    if (
      !layout ||
      (!layout.classList.contains('nav-layout--products') && !layout.classList.contains('nav-layout--ai'))
    ) {
      return
    }

    layout.querySelectorAll('.nav-sidebar__accordion-btn').forEach((btn) => {
      const id = btn.getAttribute('data-nav-panel')
      if (!id) return
      const open = btn.getAttribute('aria-expanded') === 'true'
      const panel = layout.querySelector(`.nav-main__panel[data-nav-panel="${id}"]`)
      if (!panel) return

      panel.removeAttribute('hidden')
      panel.setAttribute('aria-hidden', String(!open))
      if (open) panel.removeAttribute('inert')
      else panel.setAttribute('inert', '')
      btn.classList.toggle('nav-sidebar__accordion-btn--active', open)
    })
  }

  /**
   * Tablet/desktop: one visible panel; use [hidden] for inactive (host layout).
   */
  const applySidebarPanelState = (layout, activePanelId) => {
    if (
      !layout ||
      (!layout.classList.contains('nav-layout--products') && !layout.classList.contains('nav-layout--ai')) ||
      activePanelId == null
    ) {
      return
    }

    layout.querySelectorAll('.nav-main__panel').forEach((panel) => {
      const id = panel.getAttribute('data-nav-panel')
      const isActive = id === activePanelId
      panel.hidden = !isActive
      panel.setAttribute('aria-hidden', String(!isActive))
      panel.removeAttribute('inert')
    })
  }

  /** Mobile: every accordion row starts collapsed until the user opens one. */
  const applySidebarAllCollapsedMobile = (layout) => {
    if (
      !layout ||
      (!layout.classList.contains('nav-layout--products') && !layout.classList.contains('nav-layout--ai'))
    ) {
      return
    }
    if (!isMobile()) return

    layout.querySelectorAll('.nav-sidebar__accordion-btn').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'false')
      btn.classList.remove('nav-sidebar__accordion-btn--active')
    })

    layout.querySelectorAll('.nav-main__panel').forEach((panel) => {
      panel.removeAttribute('hidden')
      panel.setAttribute('aria-hidden', 'true')
      panel.setAttribute('inert', '')
    })
  }

  const refreshSidebarPanelsAfterResize = () => {
    const activeLayout = workspace.querySelector('#nav-mega .nav-layout:not([hidden])')
    if (
      !activeLayout ||
      (!activeLayout.classList.contains('nav-layout--products') &&
        !activeLayout.classList.contains('nav-layout--ai'))
    ) {
      return
    }
    const expandedBtn = activeLayout.querySelector('.nav-sidebar__accordion-btn[aria-expanded="true"]')
    const pid = expandedBtn?.getAttribute('data-nav-panel')

    if (isMobile()) {
      if (pid) {
        syncMobileAccordionPanelsFromButtons(activeLayout)
      } else {
        applySidebarAllCollapsedMobile(activeLayout)
      }
      return
    }

    if (pid) {
      activeLayout.querySelectorAll('.nav-sidebar__accordion-btn').forEach((btn) => {
        const isActive = btn.getAttribute('data-nav-panel') === pid
        btn.setAttribute('aria-expanded', String(isActive))
        btn.classList.toggle('nav-sidebar__accordion-btn--active', isActive)
      })
      applySidebarPanelState(activeLayout, pid)
      return
    }

    // Tablet/desktop flyout: if nothing is expanded, default to first section
    const firstId = activeLayout.classList.contains('nav-layout--products')
      ? firstPanelByLayout.products
      : firstPanelByLayout.ai
    if (firstId) {
      activeLayout.querySelectorAll('.nav-sidebar__accordion-btn').forEach((btn) => {
        const isActive = btn.getAttribute('data-nav-panel') === firstId
        btn.setAttribute('aria-expanded', String(isActive))
        btn.classList.toggle('nav-sidebar__accordion-btn--active', isActive)
      })
      applySidebarPanelState(activeLayout, firstId)
    }
  }

  const syncMegaPanelHost = (layout) => {
    if (
      !layout ||
      (!layout.classList.contains('nav-layout--products') && !layout.classList.contains('nav-layout--ai'))
    ) {
      return
    }

    const host = layout.querySelector('[data-nav-mega-panel-host]')
    if (!host) return

    if (isMobile()) {
      demountAllPanelsFromHost(layout, host)
      host.hidden = true
      host.setAttribute('aria-hidden', 'true')
      return
    }

    const visible = resolveVisibleMainPanel(layout)

    Array.from(host.querySelectorAll(':scope > .nav-main__panel')).forEach((panel) => {
      if (panel !== visible) {
        const id = panel.getAttribute('data-nav-panel')
        const slot = id ? getAccordionSlot(layout, id) : null
        if (slot) slot.appendChild(panel)
      }
    })

    if (visible) {
      if (visible.parentNode !== host) host.appendChild(visible)
      host.hidden = false
      host.setAttribute('aria-hidden', 'false')
    } else {
      host.hidden = true
      host.setAttribute('aria-hidden', 'true')
    }
  }

  const syncAllMegaPanelHosts = () => {
    workspace.querySelectorAll('#nav-mega .nav-layout--products, #nav-mega .nav-layout--ai').forEach((layout) => {
      if (!layout.hidden) syncMegaPanelHost(layout)
    })
  }

  /**
   * One promo node in the document (#nav-main__promo-shared). Move it into the
   * visible .nav-main__panel when users switch Products/AI sidebar tabs or mega layouts.
   * If the active layout has no panels (e.g. Solutions), park it in #nav-main-promo-parking.
   */
  const placeSharedPromo = () => {
    const promo = workspace.querySelector('#nav-main__promo-shared')
    const parking = workspace.querySelector('#nav-main-promo-parking')
    if (!promo || !parking) return

    const activeLayout = workspace.querySelector('#nav-mega .nav-layout:not([hidden])')
    if (!activeLayout) return

    // Mobile Products: promo belongs in Workplace; park when that section is collapsed (multi-accordion)
    if (isMobile() && activeLayout.classList.contains('nav-layout--products')) {
      const workplacePanel = activeLayout.querySelector('.nav-main__panel[data-nav-panel="workplace"]')
      const workplaceBtn = activeLayout.querySelector('.nav-sidebar__accordion-btn[data-nav-panel="workplace"]')
      const workplaceOpen = workplaceBtn?.getAttribute('aria-expanded') === 'true'
      if (workplaceOpen && workplacePanel) {
        workplacePanel.appendChild(promo)
      } else {
        parking.appendChild(promo)
      }
      return
    }

    const visiblePanel = resolveVisibleMainPanel(activeLayout)
    if (visiblePanel) {
      visiblePanel.appendChild(promo)
    } else {
      parking.appendChild(promo)
    }
  }

  /**
   * - Moves #nav-drawer-ctas-anchor (single node) on mobile + mega: after .nav-sidebar when present
   *   (Products / AI), else after main.nav-main (AI without sidebar, Solutions). Otherwise after
   *   .nav-primary in #nav-drawer.
   * - #nav-drawer__ctas-shared: tablet + Solutions mega → after .nav-main__grid--4col; else inside anchor.
   */
  const placeDrawerCtas = () => {
    const ctas = workspace.querySelector('#nav-drawer__ctas-shared')
    const anchor = workspace.querySelector('#nav-drawer-ctas-anchor')
    const drawer = workspace.querySelector('#nav-drawer')
    const navPrimary = drawer?.querySelector('nav.nav-primary')
    const productsLayout = workspace.querySelector('#nav-mega .nav-layout--products')
    const aiLayout = workspace.querySelector('#nav-mega .nav-layout--ai')
    const solutionsLayout = workspace.querySelector('#nav-mega .nav-layout--solutions')
    const grid = solutionsLayout?.querySelector('.nav-main__grid.nav-main__grid--4col')

    if (!ctas || !anchor || !drawer || !navPrimary) return

    const megaOpen = workspace.classList.contains('is-mega-open')

    const layoutActive = (layout) =>
      Boolean(layout && !layout.hidden && layout.classList.contains('nav-layout--active'))

    /** Element to insert anchor after: sidebar preferred, else main column (no duplicate DOM). */
    const mobileMegaAnchorInsertAfter = () => {
      if (!isMobile() || !megaOpen) return null

      if (layoutActive(productsLayout)) {
        return (
          productsLayout.querySelector('.nav-sidebar') ||
          productsLayout.querySelector('main.nav-main')
        )
      }
      if (layoutActive(aiLayout)) {
        return aiLayout.querySelector('.nav-sidebar') || aiLayout.querySelector('main.nav-main')
      }
      if (layoutActive(solutionsLayout)) {
        return solutionsLayout.querySelector('main.nav-main')
      }
      return null
    }

    const insertAfter = mobileMegaAnchorInsertAfter()
    if (insertAfter) {
      insertAfter.insertAdjacentElement('afterend', anchor)
    } else {
      navPrimary.insertAdjacentElement('afterend', anchor)
    }

    const solutionsActive = layoutActive(solutionsLayout)

    if (isTablet() && megaOpen && solutionsActive && grid) {
      grid.insertAdjacentElement('afterend', ctas)
    } else {
      anchor.appendChild(ctas)
    }
  }

  const setActiveLayout = (layoutKey) => {
    const target = workspace.querySelector(`#nav-mega .nav-layout--${layoutKey}`)
    if (!target) return

    const layouts = workspace.querySelectorAll('#nav-mega .nav-layout')
    layouts.forEach((layout) => {
      const isActive = layout === target
      layout.hidden = !isActive
      layout.classList.toggle('nav-layout--active', isActive)
    })

    // Single footer in DOM: move it into the active layout's sidebar (avoids duplicate content for SEO)
    const footer = workspace.querySelector('#nav-sidebar__footer')
    const activeSidebar = target.querySelector('.nav-sidebar')
    if (footer && activeSidebar && footer.parentNode !== activeSidebar) {
      activeSidebar.appendChild(footer)
    }

    const firstPanelId = firstPanelByLayout[layoutKey]
    if (firstPanelId) {
      if (isMobile()) {
        applySidebarAllCollapsedMobile(target)
        const zoomWorkplaceBtn = target.querySelector(
          '.nav-sidebar__accordion-btn[data-nav-panel="zoom-workplace"]'
        )
        zoomWorkplaceBtn?.classList.remove('nav-sidebar__accordion-btn--active')
        zoomWorkplaceBtn?.setAttribute('aria-expanded', 'false')
      } else {
        target.querySelectorAll('.nav-sidebar__accordion-btn').forEach((btn) => {
          const isActive = btn.getAttribute('data-nav-panel') === firstPanelId
          btn.setAttribute('aria-expanded', String(isActive))
          btn.classList.toggle('nav-sidebar__accordion-btn--active', isActive)
        })
        applySidebarPanelState(target, firstPanelId)
      }
    }

    placeSharedPromo()
    placeDrawerCtas()
    syncMegaPanelHost(target)
    syncMobileNavMainCardGrids()
  }

  const ensureMobileZoomWorkplaceCollapsed = () => {
    if (!isMobile()) return
    const zoomWorkplaceBtn = workspace.querySelector(
      '.nav-layout--products .nav-sidebar__accordion-btn[data-nav-panel="zoom-workplace"]'
    )
    zoomWorkplaceBtn?.classList.remove('nav-sidebar__accordion-btn--active')
    zoomWorkplaceBtn?.setAttribute('aria-expanded', 'false')
  }

  /**
   * Header collision state: toggles only when top-row drawer touches utils.
   * Applied on `.nav-workspace` as `.is-drawer-touching-utils`.
   */
  const syncDrawerUtilsTouchClass = () => {
    const top = workspace.querySelector('.nav-top > .nav-header')
    const headerLeft = workspace.querySelector('.nav-top > .nav-header > .nav-drawer')
    const utils =
      workspace.querySelector('.nav-top > .nav-header .nav-utils') ||
      workspace.querySelector('.nav-top > .nav-utils')
    if (!top || !headerLeft || !utils) {
      workspace.classList.remove('is-drawer-touching-utils')
      return
    }
    if (window.innerWidth < 1025) {
      workspace.classList.remove('is-drawer-touching-utils')
      return
    }

    // Same approach as NavigationHub `detectMobileOverride`.
    const containerWidth = top.offsetWidth
    const primaryInHeaderLeft = headerLeft.querySelector(':scope > .nav-primary')
    const primaryWidth = primaryInHeaderLeft?.offsetWidth || 0
    const secondaryInHeaderLeft = headerLeft.querySelector(':scope > .nav-secondary')
    const secondaryWidth = secondaryInHeaderLeft?.offsetWidth || 0
    const leftWidth = secondaryWidth || primaryWidth
    const rightWidth = utils.offsetWidth
    const logowidth = top.querySelector('.nav-header__logo')?.offsetWidth || 0
    const hasBlogLogo = Boolean(top.querySelector('.nav-header__logo--blog'))
    const blogLogoGap = hasBlogLogo ? 72 : 0
    const gridgap = 48 + blogLogoGap

    //console.log('leftWidth', leftWidth, 'rightWidth', rightWidth, 'logowidth', logowidth, 'gridgap', gridgap, 'containerWidth', containerWidth, leftWidth + rightWidth + logowidth + gridgap >= containerWidth);
    const touchingByWidth = leftWidth + rightWidth + logowidth + gridgap >= containerWidth

    //console.log('touchingByWidth', touchingByWidth);

    if (!workspace.classList.contains('is-drawer-touching-utils')) {
      if (touchingByWidth) {
        workspace.classList.add('is-drawer-touching-utils')
      } else {
        workspace.classList.remove('is-drawer-touching-utils')
      }
    } else {
      // Re-evaluate from clean state to avoid stale class when layout changed after class application.
      workspace.classList.remove('is-drawer-touching-utils')
      syncDrawerUtilsTouchClass()
    }
  }

  const syncSecondaryNavPlacement = () => {
    const secondary = workspace.querySelector('.nav-secondary')
    const top = workspace.querySelector('.nav-top')
    const drawerEl = workspace.querySelector('.nav-top > .nav-header > .nav-drawer')
    const ctasAnchor = workspace.querySelector('#nav-drawer-ctas-anchor')
    if (!secondary || !top || !drawerEl || !ctasAnchor) return

    if (isTablet() || isMobile()) {
      top.insertAdjacentElement('afterend', secondary)
      workspace.classList.add('is-secondary-below-top')
    } else {
      drawerEl.insertBefore(secondary, ctasAnchor)
      workspace.classList.remove('is-secondary-below-top')
    }

    const primaryList = secondary.querySelector(':scope > .nav-primary__list:not(.nav-primary__list--mobile-extra)')
    const extraList = secondary.querySelector(':scope > .nav-primary__list--mobile-extra')

    if (isMobile()) {
      // Mobile-only split: keep first two LI in primary list, move remaining LI to a second UL.
      let mobileExtraList = extraList
      if (!mobileExtraList && primaryList) {
        mobileExtraList = document.createElement('ul')
        mobileExtraList.className = 'nav-primary__list nav-primary__list--mobile-extra'
        primaryList.insertAdjacentElement('afterend', mobileExtraList)
      }

      if (primaryList && mobileExtraList) {
        // Ensure first item of extra list is a sanitized clone of primary list's second LI.
        let helperCloneItem = mobileExtraList.querySelector(':scope > li[data-mobile-extra-helper="true"]')
        if (!helperCloneItem) {
          const secondPrimaryItem = primaryList.querySelector(':scope > li:nth-child(2)')
          if (secondPrimaryItem) {
            helperCloneItem = secondPrimaryItem.cloneNode(true)
            helperCloneItem.setAttribute('data-mobile-extra-helper', 'true')
            const helperAnchor = helperCloneItem.querySelector('a, button')
            if (helperAnchor) {
              helperAnchor.classList.remove('nav-secondary__accordion-trigger')
              helperAnchor.removeAttribute('aria-expanded')
              helperAnchor.removeAttribute('id')
            }
            helperCloneItem.querySelectorAll('svg').forEach((icon) => icon.remove())
            mobileExtraList.insertAdjacentElement('afterbegin', helperCloneItem)
          }
        } else if (mobileExtraList.firstElementChild !== helperCloneItem) {
          mobileExtraList.insertAdjacentElement('afterbegin', helperCloneItem)
        }

        const primaryItems = Array.from(primaryList.children).filter((node) => node.tagName === 'LI')
        if (primaryItems.length > 2) {
          primaryItems.slice(2).forEach((item) => {
            mobileExtraList.appendChild(item)
          })
        }
        secondary.classList.add('is-mobile-secondary-extra-collapsed')
        secondary.classList.remove('is-mobile-secondary-extra-expanded')
        mobileExtraList.hidden = true
        mobileExtraList.setAttribute('aria-hidden', 'true')
      }

      secondary
        .querySelector('.nav-secondary__accordion-trigger')
        ?.setAttribute('aria-expanded', 'false')
    } else {
      // Leaving mobile: restore moved LI back into primary list and remove extra list.
      if (primaryList && extraList) {
        Array.from(extraList.children).forEach((item) => {
          if (item.getAttribute('data-mobile-extra-helper') === 'true') return
          primaryList.appendChild(item)
        })
        extraList.remove()
      }

      secondary.classList.remove('is-mobile-secondary-extra-collapsed')
      secondary.classList.remove('is-mobile-secondary-extra-expanded')
      secondary
        .querySelector('.nav-secondary__accordion-trigger')
        ?.setAttribute('aria-expanded', 'false')
    }
  }

  const meetPanel = workspace.querySelector('#nav-meet-dropdown')
  const meetDropdown = meetPanel?.closest('.nav-utils__dropdown')
  const meetTrigger = workspace.querySelector('#nav-meet-trigger')
  const languagePanel = workspace.querySelector('#nav-language-dropdown')
  const languageDropdown = languagePanel?.closest('.nav-utils__dropdown')
  const languageTrigger = workspace.querySelector('#nav-language-trigger')

  const morePanel = workspace.querySelector('#nav-more-menu')
  const moreDropdown = workspace.querySelector('.nav-utils__dropdown--more')
  const moreTrigger = workspace.querySelector('#nav-more-trigger')
  const profilePanel = workspace.querySelector('#nav-profile-menu')
  const profileDropdown = workspace.querySelector('.nav-utils__dropdown--profile')
  const profileTrigger = workspace.querySelector('#nav-profile-trigger')
  const desktopSearchPanel = workspace.querySelector('#nav-search-dropdown-desktop')
  const desktopSearchDropdown = workspace.querySelector('.nav-utils__dropdown--search')
  const desktopSearchTrigger = workspace.querySelector('#nav-search-trigger-desktop')
  const hubDropdownTriggers = Array.from(
    workspace.querySelectorAll('.nav-primary__link--hub-dropdown-trigger')
  )

  /** Collapse mega: clears primary “active” state and syncs drawer CTAs. */
  const closeMega = () => {
    if (!workspace.classList.contains('is-mega-open')) return
    const focusWasInMega = mega.contains(document.activeElement)
    workspace.classList.remove('is-mega-open')
    mega.setAttribute('aria-hidden', 'true')
    const hamburgerEl = workspace.querySelector('.nav-header__hamburger')
    if (!workspace.classList.contains('is-drawer-open')) {
      hamburgerEl?.setAttribute('aria-expanded', 'false')
    }
    workspace
      .querySelectorAll('.nav-primary__item--active')
      .forEach((node) => node.classList.remove('nav-primary__item--active'))
    workspace
      .querySelectorAll('.nav-primary__link--has-menu')
      .forEach((link) => link.setAttribute('aria-expanded', 'false'))
      languageTrigger?.setAttribute('aria-expanded', 'false')
    // No layout should read as active while the mega itself is closed — setActiveLayout()
    // fully recomputes this on the next open, so it's safe to clear here.
    workspace.querySelectorAll('#nav-mega .nav-layout').forEach((layout) => {
      layout.classList.remove('nav-layout--active')
      layout.hidden = true
    })
    placeDrawerCtas()
    if (focusWasInMega && lastMegaMenuTrigger instanceof HTMLElement) {
      lastMegaMenuTrigger.focus({ preventScroll: true })
    }
    lastMegaMenuTrigger = null
  }

  const closeMeetDropdown = () => {
    if (!meetDropdown || !meetTrigger || !meetPanel) return
    meetDropdown.classList.remove('is-open')
    meetTrigger.setAttribute('aria-expanded', 'false')
    meetPanel.setAttribute('aria-hidden', 'true')
    meetPanel.hidden = true
  }

  const openMeetDropdown = () => {
    if (!meetDropdown || !meetTrigger || !meetPanel) return
    closeMega()
    meetDropdown.classList.add('is-open')
    meetTrigger.setAttribute('aria-expanded', 'true')
    meetPanel.setAttribute('aria-hidden', 'false')
    meetPanel.hidden = false
  }
  const closeLanguageDropdown = () => {
    if (!languageDropdown || !languageTrigger || !languagePanel) return
    languageDropdown.classList.remove('is-open')
    languageTrigger.setAttribute('aria-expanded', 'false')
    languagePanel.setAttribute('aria-hidden', 'true')
    languagePanel.hidden = true
  }

  const openLanguageDropdown = () => {
    if (!languageDropdown || !languageTrigger || !languagePanel) return
    closeMega()
    languageDropdown.classList.add('is-open')
    languageTrigger.setAttribute('aria-expanded', 'true')
    languagePanel.setAttribute('aria-hidden', 'false')
    languagePanel.hidden = false
  }

  const closeMoreDropdown = () => {
    if (!moreDropdown || !moreTrigger || !morePanel) return
    moreDropdown.classList.remove('is-open')
    moreTrigger.setAttribute('aria-expanded', 'false')
    morePanel.setAttribute('aria-hidden', 'true')
    morePanel.hidden = true
  }

  const openMoreDropdown = () => {
    if (!moreDropdown || !moreTrigger || !morePanel) return
    closeMega()
    moreDropdown.classList.add('is-open')
    moreTrigger.setAttribute('aria-expanded', 'true')
    morePanel.setAttribute('aria-hidden', 'false')
    morePanel.hidden = false
  }

  const closeProfileDropdown = () => {
    if (!profileDropdown || !profileTrigger || !profilePanel) return
    profileDropdown.classList.remove('is-open')
    profileTrigger.setAttribute('aria-expanded', 'false')
    profilePanel.setAttribute('aria-hidden', 'true')
    profilePanel.hidden = true
  }

  const openProfileDropdown = () => {
    if (!profileDropdown || !profileTrigger || !profilePanel) return
    closeMega()
    profileDropdown.classList.add('is-open')
    profileTrigger.setAttribute('aria-expanded', 'true')
    profilePanel.setAttribute('aria-hidden', 'false')
    profilePanel.hidden = false
  }

  const closeDesktopSearchDropdown = () => {
    if (!desktopSearchDropdown || !desktopSearchTrigger || !desktopSearchPanel) return
    desktopSearchDropdown.classList.remove('is-open')
    desktopSearchTrigger.setAttribute('aria-expanded', 'false')
    desktopSearchPanel.setAttribute('aria-hidden', 'true')
    desktopSearchPanel.hidden = true
  }

  const openDesktopSearchDropdown = () => {
    if (!desktopSearchDropdown || !desktopSearchTrigger || !desktopSearchPanel) return
    closeMega()
    desktopSearchDropdown.classList.add('is-open')
    desktopSearchTrigger.setAttribute('aria-expanded', 'true')
    desktopSearchPanel.setAttribute('aria-hidden', 'false')
    desktopSearchPanel.hidden = false
    window.requestAnimationFrame(() => {
      setTimeout(() => {
        const input = workspace.querySelector('#standaloneSearchbox .magic-box-input > input');
    
        if (input) {
          // ✅ Already exists (subsequent opens)
          input.focus({ preventScroll: true });
          input.select();
        } else {
          // ✅ First time (input not yet created)
          const observer = new MutationObserver((_, obs) => {
            const input = workspace.querySelector('#standaloneSearchbox .magic-box-input > input');
    
            if (input) {
              input.focus({ preventScroll: true });
              input.select();
              obs.disconnect(); // cleanup
            }
          });
    
          const target = document.getElementById('standaloneSearchbox');
    
          if (target) {
            observer.observe(target, {
              childList: true,
              subtree: true
            });
          }
        }
      }, 100); // you can tweak (50–150ms)
    });
  }

  const syncDesktopSearchPanelWidth = () => {
    const header = workspace.querySelector('.nav-top > .nav-header')
    if (!desktopSearchPanel || !header) return
    desktopSearchPanel.style.setProperty('--nav-search-panel-width', `${header.getBoundingClientRect().width}px`)
  }

  const closeHubPrimaryDropdowns = () => {
    hubDropdownTriggers.forEach((trigger) => {
      const panelId = trigger.getAttribute('aria-controls')
      const panel = panelId ? workspace.querySelector(`#${panelId}`) : null
      const item = trigger.closest('.nav-primary__item--hub-dropdown')
      item?.classList.remove('is-open')
      trigger.setAttribute('aria-expanded', 'false')
      if (panel) {
        panel.setAttribute('aria-hidden', 'true')
        panel.hidden = true
      }
    })
  }

  const openHubPrimaryDropdown = (trigger) => {
    if (!trigger) return
    const panelId = trigger.getAttribute('aria-controls')
    const panel = panelId ? workspace.querySelector(`#${panelId}`) : null
    const item = trigger.closest('.nav-primary__item--hub-dropdown')
    if (!panel || !item) return
    closeHubPrimaryDropdowns()
    item.classList.add('is-open')
    trigger.setAttribute('aria-expanded', 'true')
    panel.setAttribute('aria-hidden', 'false')
    panel.hidden = false
  }

  const closeDrawer = () => {
    if (!workspace.classList.contains('is-drawer-open')) return
    drawer.setAttribute('aria-hidden', 'true')
    workspace.classList.remove('is-drawer-open')
    workspace.querySelector('.nav-header__hamburger')?.setAttribute('aria-expanded', 'false')
  }

  const closeDrawerOnNarrowIfOpen = () => {
    if (!(isTablet() || isMobile())) return
    closeDrawer()
  }

  const closeMegaOnNarrowIfOpen = () => {
    if (!(isTablet() || isMobile())) return
    if (!workspace.classList.contains('is-mega-open')) return
    closeMega()
  }

  const closeMobileSecondaryExtraList = () => {
    if (!isMobile()) return
    const secondary = workspace.querySelector('.nav-secondary')
    const mobileExtraList = secondary?.querySelector(':scope > .nav-primary__list--mobile-extra')
    if (!secondary || !mobileExtraList) return
    secondary.classList.remove('is-mobile-secondary-extra-expanded')
    secondary.classList.add('is-mobile-secondary-extra-collapsed')
    mobileExtraList.hidden = true
    mobileExtraList.setAttribute('aria-hidden', 'true')
    secondary
      .querySelector('.nav-secondary__accordion-trigger')
      ?.setAttribute('aria-expanded', 'false')
  }

  // Outside-click close for utils dropdowns + mega (capture: true runs before in-workspace toggles).
  document.addEventListener(
    'click',
    (e) => {
      const raw = e.target
      const target = raw instanceof Element ? raw : raw?.parentElement
      if (!target || !document.documentElement.contains(workspace)) return

      if (meetDropdown?.classList.contains('is-open') && !meetDropdown.contains(target)) {
        closeMeetDropdown()
      }
      if (moreDropdown?.classList.contains('is-open') && !moreDropdown.contains(target)) {
        closeMoreDropdown()
      }
      if (profileDropdown?.classList.contains('is-open') && !profileDropdown.contains(target)) {
        closeProfileDropdown()
      }
      if (desktopSearchDropdown?.classList.contains('is-open') && !desktopSearchDropdown.contains(target)) {
        closeDesktopSearchDropdown()
      }
      if (languageDropdown?.classList.contains('is-open') && !languageDropdown.contains(target)) {
        closeLanguageDropdown()
      }
      if (isMobile()) {
        const secondary = workspace.querySelector('.nav-secondary')
        const mobileExtraList = secondary?.querySelector(':scope > .nav-primary__list--mobile-extra')
        const mobileExtraOpen = secondary?.classList.contains('is-mobile-secondary-extra-expanded')
        const clickedAccordionTrigger = target.closest('.nav-secondary__accordion-trigger')
        if (
          mobileExtraList &&
          mobileExtraOpen &&
          !mobileExtraList.contains(target) &&
          !clickedAccordionTrigger
        ) {
          closeMobileSecondaryExtraList()
        }
      }
      hubDropdownTriggers.forEach((trigger) => {
        const panelId = trigger.getAttribute('aria-controls')
        const panel = panelId ? workspace.querySelector(`#${panelId}`) : null
        const item = trigger.closest('.nav-primary__item--hub-dropdown')
        if (!panel || !item) return
        if (!item.contains(target)) {
          item.classList.remove('is-open')
          trigger.setAttribute('aria-expanded', 'false')
          panel.setAttribute('aria-hidden', 'true')
          panel.hidden = true
        }
      })

      if (!workspace.classList.contains('is-mega-open')) return
      if (mega.contains(target)) return
      if (target.closest('.nav-primary__link--has-menu')) return
      if (target.closest('.nav-header__hamburger')) return

      closeMega()
    },
    true
  )

  workspace.addEventListener('click', (e) => {
    const desktopSearchTriggerClick = e.target.closest('#nav-search-trigger-desktop')
    if (desktopSearchTriggerClick) {
      e.preventDefault()
      closeMeetDropdown()
      closeMoreDropdown()
      closeProfileDropdown()
      closeHubPrimaryDropdowns()
      closeLanguageDropdown()
      const isOpen = desktopSearchDropdown?.classList.contains('is-open')
      if (isOpen) closeDesktopSearchDropdown()
      else openDesktopSearchDropdown()
      return
    }

    const moreTriggerClick = e.target.closest('#nav-more-trigger')
    if (moreTriggerClick) {
      e.preventDefault()
      closeDesktopSearchDropdown()
      closeMeetDropdown()
      closeProfileDropdown()
      closeLanguageDropdown()
      const isOpen = moreDropdown?.classList.contains('is-open')
      if (isOpen) closeMoreDropdown()
      else {
        closeDrawerOnNarrowIfOpen()
        closeMegaOnNarrowIfOpen()
        openMoreDropdown()
      }
      return
    }

    const meetTriggerClick = e.target.closest('.nav-utils__link--meet')
    if (meetTriggerClick) {
      e.preventDefault()
      closeDesktopSearchDropdown()
      closeMoreDropdown()
      closeProfileDropdown()
      closeLanguageDropdown()
      closeMobileSecondaryExtraList()
      const isOpen = meetDropdown && meetDropdown.classList.contains('is-open')
      if (isOpen) closeMeetDropdown()
      else {
        closeDrawerOnNarrowIfOpen()
        closeMegaOnNarrowIfOpen()
        openMeetDropdown()
      }
      return
    }
const languageTriggerClick = e.target.closest('.nav-utils__link--language')
    if (languageTriggerClick) {
      e.preventDefault()
      closeDesktopSearchDropdown()
      closeMeetDropdown()
      closeMoreDropdown()
      closeProfileDropdown()
      closeHubPrimaryDropdowns()
      closeMobileSecondaryExtraList()

      // Tablet + mobile: show the language list inside the mega layout (like a primary item).
      if (isTablet() || isMobile()) {
        closeLanguageDropdown()
        const languageLayout = workspace.querySelector('#nav-mega .nav-layout--language')
        const alreadyOpen =
          workspace.classList.contains('is-mega-open') &&
          languageLayout?.classList.contains('nav-layout--active')
        if (alreadyOpen) {
          closeMega()
        } else {
          lastMegaMenuTrigger = languageTriggerClick
          workspace.classList.add('is-mega-open')
          mega.setAttribute('aria-hidden', 'false')
          workspace
            .querySelectorAll('.nav-primary__item--active')
            .forEach((node) => node.classList.remove('nav-primary__item--active'))
          workspace
            .querySelectorAll('.nav-primary__link--has-menu')
            .forEach((link) => link.setAttribute('aria-expanded', 'false'))
          drawer.setAttribute('aria-hidden', 'true')
          workspace.classList.remove('is-drawer-open')
          const hamburgerEl = workspace.querySelector('.nav-header__hamburger')
          hamburgerEl?.setAttribute('aria-expanded', isMobile() ? 'true' : 'false')
          languageTriggerClick.setAttribute('aria-expanded', 'true')
          setActiveLayout('language')
        }
        return
      }

      // Desktop: dropdown panel
      const isOpen = languageDropdown && languageDropdown.classList.contains('is-open')
      if (isOpen) closeLanguageDropdown()
      else {
        closeDrawerOnNarrowIfOpen()
        closeMegaOnNarrowIfOpen()
        openLanguageDropdown()
      }
      return
    }
    const profileTriggerClick = e.target.closest('#nav-profile-trigger')
    if (profileTriggerClick) {
      e.preventDefault()
      closeDesktopSearchDropdown()
      closeMeetDropdown()
      closeMoreDropdown()
      closeLanguageDropdown()
      closeMobileSecondaryExtraList()
      const isOpen = profileDropdown?.classList.contains('is-open')
      if (isOpen) closeProfileDropdown()
      else {
        closeDrawerOnNarrowIfOpen()
        closeMegaOnNarrowIfOpen()
        openProfileDropdown()
      }
      return
    }

    const hubDropdownTriggerClick = e.target.closest('.nav-primary__link--hub-dropdown-trigger')
    if (hubDropdownTriggerClick) {
      e.preventDefault()
      closeDesktopSearchDropdown()
      closeMeetDropdown()
      closeMoreDropdown()
      closeProfileDropdown()
      closeLanguageDropdown()
      closeMega()
      const isOpen = hubDropdownTriggerClick.getAttribute('aria-expanded') === 'true'
      if (isOpen) closeHubPrimaryDropdowns()
      else openHubPrimaryDropdown(hubDropdownTriggerClick)
      return
    }

    const secondaryAccordionTriggerClick = e.target.closest('.nav-secondary__accordion-trigger')
    if (secondaryAccordionTriggerClick && isMobile()) {
      e.preventDefault()
      const secondary = workspace.querySelector('.nav-secondary')
      if (!secondary) return
      const mobileExtraList = secondary.querySelector(':scope > .nav-primary__list--mobile-extra')
      if (!mobileExtraList) return
      const opening = !secondary.classList.contains('is-mobile-secondary-extra-expanded')
      secondary.classList.toggle('is-mobile-secondary-extra-expanded', opening)
      secondary.classList.toggle('is-mobile-secondary-extra-collapsed', !opening)
      mobileExtraList.hidden = !opening
      mobileExtraList.setAttribute('aria-hidden', String(!opening))
      secondaryAccordionTriggerClick.setAttribute('aria-expanded', String(opening))
      if (!opening) closeHubPrimaryDropdowns()
      return
    }

    const gridCardToggle = e.target.closest('.nav-main__grid-toggle')
    if (gridCardToggle && useCollapsibleMobileCardGrids()) {
      e.preventDefault()
      const panelToggle = gridCardToggle.classList.contains('nav-main__panel-toggle')
      if (panelToggle) {
        const panel = gridCardToggle.closest('.nav-main__panel')
        if (!panel) return
        const nextExpanded = panel.getAttribute('data-nav-panel-expanded') !== 'true'
        panel.setAttribute('data-nav-panel-expanded', String(nextExpanded))
        syncMobileNavMainCardGrids()
        return
      }
      const grid = gridCardToggle.closest('.nav-main__grid')
      if (!grid?.classList.contains('nav-main__grid--mobile-collapsible')) return
      const nextExpanded = grid.getAttribute('data-nav-grid-expanded') !== 'true'
      grid.setAttribute('data-nav-grid-expanded', String(nextExpanded))
      syncMobileNavMainCardGrids()
      return
    }

    const backBtn = e.target.closest('.nav-header__back')
    if (backBtn) {
      e.preventDefault()
      closeDesktopSearchDropdown()
      closeMeetDropdown()
      closeMoreDropdown()
      closeProfileDropdown()
      closeHubPrimaryDropdowns()
      closeLanguageDropdown()
      if (!isNarrowMegaViewport()) return

      // Close mega + open drawer
      closeMega()

      drawer.setAttribute('aria-hidden', 'false')
      workspace.classList.add('is-drawer-open')

      const hamburgerEl = workspace.querySelector('.nav-header__hamburger')
      hamburgerEl?.setAttribute('aria-expanded', 'true')
      placeDrawerCtas()
      return
    }

    const hamburger = e.target.closest('.nav-header__hamburger')
    if (hamburger) {
      e.preventDefault()
      closeDesktopSearchDropdown()
      closeMeetDropdown()
      closeMoreDropdown()
      closeProfileDropdown()
      closeHubPrimaryDropdowns()
      closeLanguageDropdown()
      closeMobileSecondaryExtraList()

      if (isMobile()) {
        const hasOpenOverlay =
          workspace.classList.contains('is-drawer-open') || workspace.classList.contains('is-mega-open')

        // Mobile: single click closes both mega + drawer when any overlay is open.
        if (hasOpenOverlay) {
          closeMega()
          drawer.setAttribute('aria-hidden', 'true')
          workspace.classList.remove('is-drawer-open')
          hamburger.setAttribute('aria-expanded', 'false')
          return
        }

        // Mobile: open drawer when both are closed.
        hamburger.setAttribute('aria-expanded', 'true')
        drawer.setAttribute('aria-hidden', 'false')
        workspace.classList.add('is-drawer-open')
        return
      }

      const open = hamburger.getAttribute('aria-expanded') === 'true'
      hamburger.setAttribute('aria-expanded', String(!open))
      drawer.setAttribute('aria-hidden', String(open))
      workspace.classList.toggle('is-drawer-open', !open)

      // Non-mobile: if mega was open, close it when opening the drawer.
      if (open === false) closeMega()
      return
    }

    const primaryLink = e.target.closest('.nav-primary__link--has-menu')
    if (primaryLink) {
      e.preventDefault()
      closeDesktopSearchDropdown()
      closeMeetDropdown()
      closeMoreDropdown()
      closeProfileDropdown()
      closeHubPrimaryDropdowns()
      closeLanguageDropdown()
      const item = primaryLink.closest('.nav-primary__item')
      const wasAlreadyActive = item && item.classList.contains('nav-primary__item--active')
      const primaryKey = item?.getAttribute('data-primary')
      const layoutKey = layoutByPrimary[primaryKey]

      if (wasAlreadyActive) {
        closeMega()
      } else {
        lastMegaMenuTrigger = primaryLink
        workspace.classList.add('is-mega-open')
        mega.setAttribute('aria-hidden', 'false')
        workspace.querySelectorAll('.nav-primary__item--active').forEach((node) => node.classList.remove('nav-primary__item--active'))
        workspace.querySelectorAll('.nav-primary__link--has-menu').forEach((link) => link.setAttribute('aria-expanded', 'false'))
        if (item) item.classList.add('nav-primary__item--active')
        primaryLink.setAttribute('aria-expanded', 'true')

        // Tablet + mobile: open mega as overlay / sub-panel; hide drawer until Back.
        // Keep hamburger aria-expanded=true on mobile while mega is open.
        if (isTablet() || isMobile()) {
          drawer.setAttribute('aria-hidden', 'true')
          workspace.classList.remove('is-drawer-open')
          const hamburgerEl = workspace.querySelector('.nav-header__hamburger')
          if (isMobile()) {
            hamburgerEl?.setAttribute('aria-expanded', 'true')
          } else {
            hamburgerEl?.setAttribute('aria-expanded', 'false')
          }
        }

        // Desktop + tablet: make the mega layout reflect the selected primary item
        setActiveLayout(layoutKey)
        // Desktop: mega sits after the header in DOM — move focus into the panel so Tab order matches visual flow.
        focusFirstInActiveMegaDesktop()
      }
    }

    const sidebarBtn = e.target.closest('.nav-sidebar__accordion-btn')
    if (sidebarBtn) {
      e.preventDefault()
      const layout = sidebarBtn.closest('.nav-layout')
      if (!layout) return
      const panelId = sidebarBtn.getAttribute('data-nav-panel')
      if (!panelId) return
      const isCurrentlyOpen = sidebarBtn.getAttribute('aria-expanded') === 'true'
      const opening = !isCurrentlyOpen

      if (isMobile()) {
        // True accordion behavior on mobile: close all first, then optionally open current.
        layout.querySelectorAll('.nav-sidebar__accordion-btn').forEach((btn) => {
          btn.setAttribute('aria-expanded', 'false')
          btn.classList.remove('nav-sidebar__accordion-btn--active')
        })
        layout.querySelectorAll('.nav-main__panel').forEach((panel) => {
          panel.removeAttribute('hidden')
          panel.setAttribute('aria-hidden', 'true')
          panel.setAttribute('inert', '')
        })

        if (opening) {
          const panel = layout.querySelector(`.nav-main__panel[data-nav-panel="${panelId}"]`)
          if (!panel) return
          sidebarBtn.setAttribute('aria-expanded', 'true')
          sidebarBtn.classList.add('nav-sidebar__accordion-btn--active')
          panel.setAttribute('aria-hidden', 'false')
          panel.removeAttribute('inert')
        }
      } else {
        // Tablet/desktop: keep one section always open (no self-collapse).
        layout.querySelectorAll('.nav-sidebar__accordion-btn').forEach((btn) => {
          btn.setAttribute('aria-expanded', 'false')
          btn.classList.remove('nav-sidebar__accordion-btn--active')
        })
        layout.querySelectorAll('.nav-main__panel').forEach((panel) => {
          panel.hidden = true
          panel.setAttribute('aria-hidden', 'true')
          panel.removeAttribute('inert')
        })

        sidebarBtn.setAttribute('aria-expanded', 'true')
        sidebarBtn.classList.add('nav-sidebar__accordion-btn--active')
        applySidebarPanelState(layout, panelId)
      }

      placeSharedPromo()
      placeDrawerCtas()
      syncMegaPanelHost(layout)
      syncMobileNavMainCardGrids()
      if (!isMobile() && opening) {
        focusFirstNavMainCardInSidebarPanel(layout, panelId)
      }
    }
  })

  const getMegaCardNavigationScope = (layout) => {
    if (!layout || layout.hidden) return null
    if (
      layout.classList.contains('nav-layout--products') ||
      layout.classList.contains('nav-layout--ai')
    ) {
      return resolveVisibleMainPanel(layout)
    }
    return layout.querySelector('main.nav-main') || layout
  }

  const listVisibleMegaProductCards = (layout) => {
    const scope = getMegaCardNavigationScope(layout)
    if (!scope) return []
    return Array.from(scope.querySelectorAll('a.nav-main__card[href]')).filter(
      (el) => !isMegaSubtreeHiddenForFocus(el) && !el.closest('[inert]')
    )
  }

  /** Open header/hub dropdown surface containing focus (not #nav-mega). */
  const getOpenDropdownPanelForTarget = (t) => {
    if (!(t instanceof HTMLElement)) return null
    const hub = t.closest('.nav-primary__hub-dropdown-panel')
    if (hub && !hub.hidden && hub.getAttribute('aria-hidden') !== 'true') return hub

    const profile = t.closest('.nav-utils__profile-panel')
    if (profile && !profile.hidden && profile.getAttribute('aria-hidden') !== 'true') return profile

    const more = t.closest('.nav-utils__more-panel')
    if (more && !more.hidden && more.getAttribute('aria-hidden') !== 'true') return more

    const utilsPanel = t.closest('.nav-utils__dropdown-panel')
    if (utilsPanel && !utilsPanel.hidden && utilsPanel.getAttribute('aria-hidden') !== 'true') {
      return utilsPanel
    }

    return null
  }

  const listFocusablesInDropdownPanel = (panel) => {
    if (!panel || panel.hidden || panel.getAttribute('aria-hidden') === 'true') return []
    return Array.from(panel.querySelectorAll(MEGA_FOCUSABLE_SELECTOR)).filter((el) => {
      if (el.disabled) return false
      let node = el
      while (node && node !== panel) {
        if (node.hasAttribute('hidden')) return false
        if (node.getAttribute('aria-hidden') === 'true') return false
        const cs = window.getComputedStyle(node)
        if (cs.display === 'none' || cs.visibility === 'hidden') return false
        node = node.parentElement
      }
      return true
    })
  }

  // Escape: use capture phase so handlers on inputs inside `.nav-utils__search-panel` (or Coveo)
  // cannot stopPropagation before this runs — bubble listener would never fire in that case.
  workspace.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape') return
      const t = e.target
      if (t instanceof Node && !workspace.contains(t)) return

      closeMeetDropdown()
      closeMoreDropdown()
      closeProfileDropdown()
      closeDesktopSearchDropdown()
      closeHubPrimaryDropdowns()
      closeLanguageDropdown()
      closeMega()
      e.stopPropagation()
    },
    true
  )

  workspace.addEventListener('keydown', (e) => {
    // Desktop/tablet: sidebar `<ul>` precedes [data-nav-mega-panel-host] in DOM — adjust Tab so it
    // follows the visual column flow (main column then the next sidebar row after the active section).
    if (
      e.key === 'Tab' &&
      !e.shiftKey &&
      !isMobile() &&
      workspace.classList.contains('is-mega-open') &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      const t = e.target
      if (t instanceof HTMLElement && !t.closest('input, textarea, select, [contenteditable="true"]')) {
        const promoLink = t.closest('a.nav-main__promo-link')
        if (promoLink && mega.contains(promoLink)) {
          const footerAnchor = getFirstFocusableMegaNavFooterContentAnchor()
          if (footerAnchor) {
            e.preventDefault()
            footerAnchor.focus({ preventScroll: true })
            return
          }
        }

        const host = t.closest('[data-nav-mega-panel-host]')
        if (host && mega.contains(host)) {
          const layout = host.closest('.nav-layout')
          if (
            layout &&
            (layout.classList.contains('nav-layout--products') || layout.classList.contains('nav-layout--ai'))
          ) {
            const hostFocusables = listFocusablesInMegaPanelHost(layout)
            const lastInHost = hostFocusables[hostFocusables.length - 1]
            if (hostFocusables.length > 0 && lastInHost && (lastInHost === t || lastInHost.contains(t))) {
              const activeBtn =
                layout.querySelector('.nav-sidebar__accordion-btn--active') ||
                layout.querySelector('.nav-sidebar__accordion-btn[aria-expanded="true"]')
              const activeLi = activeBtn?.closest('.nav-sidebar__item')
              const nextLi = activeLi?.nextElementSibling
              const nextRow =
                nextLi &&
                (nextLi.querySelector(':scope > .nav-sidebar__accordion-btn') ||
                  nextLi.querySelector(':scope > a.nav-sidebar__link[href]'))
              if (nextRow instanceof HTMLElement) {
                e.preventDefault()
                nextRow.focus({ preventScroll: true })
                return
              }
            }
          }
        }

        if (isDesktop()) {
          const btn = t.closest('.nav-sidebar__accordion-btn')
          if (
            btn &&
            mega.contains(btn) &&
            btn.getAttribute('aria-expanded') === 'true'
          ) {
            const list = btn.closest('.nav-sidebar__list')
            const rows = listMegaSidebarNavRows(list)
            if (rows[0] === btn) {
              const layout = btn.closest('.nav-layout')
              const panelId = btn.getAttribute('data-nav-panel')
              if (
                layout &&
                panelId &&
                (layout.classList.contains('nav-layout--products') || layout.classList.contains('nav-layout--ai'))
              ) {
                if (tryFocusFirstNavMainCardInPanel(layout, panelId)) {
                  e.preventDefault()
                  return
                }
              }
            }
          }
        }
      }
    }

    const navKeys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!navKeys.includes(e.key)) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const t = e.target
    if (!(t instanceof HTMLElement)) return
    if (t.closest('input, textarea, select, [contenteditable="true"]')) return

    const dropPanel = getOpenDropdownPanelForTarget(t)
    if (dropPanel) {
      const items = listFocusablesInDropdownPanel(dropPanel)
      const itemEl = items.find((el) => el === t || el.contains(t))
      if (itemEl) {
        const idx = items.indexOf(itemEl)
        if (idx !== -1 && items.length > 0) {
          let next = idx
          if (e.key === 'Home') next = 0
          else if (e.key === 'End') next = items.length - 1
          else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = Math.min(items.length - 1, idx + 1)
          else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = Math.max(0, idx - 1)
          if (next !== idx && items[next]) {
            e.preventDefault()
            items[next].focus()
          }
        }
        return
      }
      // Focus is inside an open dropdown but not on a listed focusable (e.g. heading); do not fall through to mega.
      return
    }

    if (!workspace.classList.contains('is-mega-open')) return

    const sidebarNavEl = t.closest('.nav-sidebar__accordion-btn, a.nav-sidebar__link')
    if (sidebarNavEl && mega.contains(sidebarNavEl)) {
      const list = sidebarNavEl.closest('.nav-sidebar__list')
      if (!list) return
      const rows = listMegaSidebarNavRows(list)
      const idx = rows.indexOf(sidebarNavEl)
      if (idx === -1) return
      let next = idx
      if (e.key === 'Home') next = 0
      else if (e.key === 'End') next = rows.length - 1
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = Math.min(rows.length - 1, idx + 1)
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = Math.max(0, idx - 1)
      if (next !== idx && rows[next]) {
        e.preventDefault()
        rows[next].focus()
      }
      return
    }

    const cardEl = t.closest('a.nav-main__card[href]')
    if (cardEl && mega.contains(cardEl)) {
      const layout = cardEl.closest('.nav-layout')
      if (!layout || layout.hidden || !layout.classList.contains('nav-layout--active')) return
      const cards = listVisibleMegaProductCards(layout)
      const cidx = cards.indexOf(cardEl)
      if (cidx === -1 || cards.length === 0) return
      let next = cidx
      if (e.key === 'Home') next = 0
      else if (e.key === 'End') next = cards.length - 1
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = Math.min(cards.length - 1, cidx + 1)
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = Math.max(0, cidx - 1)
      if (next !== cidx && cards[next]) {
        e.preventDefault()
        cards[next].focus()
      }
    }
  })

  const runViewportLayoutSync = () => {
    // Crossing a mobile/tablet/desktop tier boundary changes how the drawer and mega
    // panel are meant to behave, so any menu left open on the old tier is stale —
    // close it rather than let downstream syncs try to reconcile mismatched state.
    const nextViewportTier = getViewportTier()
    if (nextViewportTier !== lastViewportTier) {
      closeMega()
      closeDrawer()
    }
    lastViewportTier = nextViewportTier
    closeMoreDropdown()
    closeProfileDropdown()
    closeDesktopSearchDropdown()
    closeHubPrimaryDropdowns()
    closeLanguageDropdown()
    syncHamburgerSlot()
    syncSecondaryNavPlacement()
    placeDrawerCtas()
    syncAllMegaPanelHosts()
    refreshSidebarPanelsAfterResize()
    syncMobileNavMainCardGrids()
    syncDrawerUtilsTouchClass()
    syncDesktopSearchPanelWidth()
    ensureMobileZoomWorkplaceCollapsed()
  }

  const syncStickyClass = () => {
    workspace.classList.toggle('is-sticky', window.scrollY > STICKY_SCROLL_THRESHOLD)
  }

  const queueTouchSync = () => {
    window.requestAnimationFrame(() => {
      syncDrawerUtilsTouchClass()
      // second pass for late layout settles (fonts, measured content, moved nodes)
      window.setTimeout(syncDrawerUtilsTouchClass, 120)
    })
  }

  const debounce = (fn, wait = 100) => {
    let timer
    return (...args) => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => fn(...args), wait)
    }
  }

  const onViewportResize = debounce(() => {
    runViewportLayoutSync()
    queueTouchSync()
  }, 100)

  window.addEventListener('resize', onViewportResize)

  const onOrientationChange = debounce(() => {
    runViewportLayoutSync()
    queueTouchSync()
    window.setTimeout(runViewportLayoutSync, 280)
  }, 120)

  // iOS often updates width/orientation after a tick; second pass clears stale collapsible UI
  window.addEventListener('orientationchange', () => {
    onOrientationChange()
  })
  window.addEventListener('load', queueTouchSync)

  let stickyRaf = 0
  const queueStickySync = () => {
    if (stickyRaf) return
    stickyRaf = window.requestAnimationFrame(() => {
      stickyRaf = 0
      syncStickyClass()
    })
  }

  window.addEventListener('scroll', queueStickySync, { passive: true })
  window.addEventListener('resize', queueStickySync)
  window.addEventListener('load', queueStickySync)

  syncHamburgerSlot()
  syncSecondaryNavPlacement()
  placeDrawerCtas()
  syncAllMegaPanelHosts()
  refreshSidebarPanelsAfterResize()
  placeSharedPromo()
  syncMobileNavMainCardGrids()
  syncDrawerUtilsTouchClass()
  syncDesktopSearchPanelWidth()
  ensureMobileZoomWorkplaceCollapsed()
  queueTouchSync()
  syncStickyClass()

  // <a href="#main" class="nav-skip visually-hidden"> — skip to main content on click/Enter.
  const navSkipLink = workspace.querySelector('a.nav-skip[href="#main"]')
  if (navSkipLink) {
    navSkipLink.addEventListener('click', (event) => {
      event.preventDefault()
      const main = document.getElementById('main')
      if (!main) return
      const focusable = main.querySelector(
        'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([type="hidden"]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'
      )
      const target = focusable || main
      if (!target.hasAttribute('tabindex') && !focusable) target.setAttribute('tabindex', '-1')
      target.focus({ preventScroll: false })
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  // <button type="button" class="accessibility-overview visually-hidden"> — move focus to Live SDK invitation; Enter activates.
  const accessibilityOverviewBtn =
    document.querySelector('button.accessibility-overview.visually-hidden') ||
    document.querySelector('button.accessibility-overview')
  if (accessibilityOverviewBtn) {
    accessibilityOverviewBtn.addEventListener('click', (event) => {
      event.preventDefault()
      const invitation = document.querySelector('.livesdk__invitation')
      if (!(invitation instanceof HTMLElement)) return
      invitation.focus()
      invitation.addEventListener(
        'keydown',
        (ev) => {
          if (ev.key === 'Enter') {
            invitation.click()
          }
        },
        { once: true }
      )
    })
  }

  // Coveo search: fetch script from API on magnifier / hamburger click (non-search pages only).
  const coveoApiInput = null
  if (coveoApiInput && window.location.pathname.split('/').filter(Boolean).pop() !== 'search') {
    const pathSegments = window.location.pathname.split('/').filter(Boolean)
    const coveoApiUrl = coveoApiInput.value + '?lang=' + pathSegments[0]
    let coveoLoaded = false

    const runScriptsSequentially = (scriptNodes, onComplete) => {
      const scripts = Array.from(scriptNodes)
      const loadNext = (index) => {
        if (index >= scripts.length) {
          onComplete?.()
          return
        }
        const oldScript = scripts[index]
        const newScript = document.createElement('script')
        if (oldScript.src) {
          newScript.src = oldScript.src
          newScript.onload = () => loadNext(index + 1)
          newScript.onerror = () => loadNext(index + 1)
        } else {
          newScript.textContent = oldScript.textContent
          loadNext(index + 1)
        }
        document.head.appendChild(newScript)
      }
      loadNext(0)
    }

    const coveoAjaxCall = () => {
      if (coveoLoaded) return
      window
        .fetch(coveoApiUrl, { method: 'GET', headers: { 'Content-Type': 'text/html; charset=utf-8' } })
        .then((response) => response.text())
        .then((html) => {
          const container = document.createElement('div')
          container.innerHTML = html
          const scripts = container.querySelectorAll('script')
          runScriptsSequentially(scripts, () => {
            coveoLoaded = true
          })
        })
        .catch(() => {})
    }

    const coveoSearchTrigger = workspace.querySelector('#nav-search-trigger-desktop')
    const coveoHamburgerTrigger = workspace.querySelector('.nav-header__hamburger')
    if (coveoSearchTrigger) coveoSearchTrigger.addEventListener('click', coveoAjaxCall)
    if (coveoHamburgerTrigger) coveoHamburgerTrigger.addEventListener('click', coveoAjaxCall)
  }

  // ── Marketplace verification, cookies, data-layer, pricing, block visibility ──

  const generateId = () =>
    'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0
      return (c === 'x' ? r : (r & 3) | 8).toString(16)
    })

  const getRootDomain = () => {
    const parts = location.hostname.split('.').reverse()
    return parts[1] + '.' + parts[0]
  }

  const setCookie = (name, value, days, domain) => {
    let expires = ''
    if (days) {
      const date = new Date()
      date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000)
      expires = '; expires=' + date.toUTCString()
    }
    if (typeof value === 'object') {
      const obj = {}
      for (const [key, item] of Object.entries(value)) {
        obj[key] = typeof item === 'string' ? item.replace(/,/, 'U+0002C') : item
      }
      value = JSON.stringify(obj)
    }
    document.cookie = name + '=' + (value || '') + expires + '; path=/;secure;samesite=none;domain=.' + domain
  }

  const createCookie = (cookieName) => {
    const existing = getCookie(cookieName)
    if (!(existing && '' !== existing)) {
      setCookie(cookieName, generateId(), 365, getRootDomain())
    }
  }

  const createCookieWithValue = (cookieName, cookieValue) => {
    if (cookieValue != null) {
      setCookie(cookieName, cookieValue, 365, getRootDomain())
    }
  }

  const clearCmsGuidOnSigninClick = () => {
    document.querySelectorAll('a[href*="/signin"]')?.forEach((el) => {
      el.addEventListener('click', (e) => {
        try {
          const u = new URL(e.currentTarget.href);
          const isSigninPage = /^\/([^/]+\/)?signin/i.test(u.pathname);

          if ((u.hostname.endsWith('zoom.us') || u.hostname.endsWith('zoomdev.us')) && isSigninPage) {
           const expireStr = '=; Max-Age=-99999999; path=/;';
        document.cookie = `_zm_cms_guid${expireStr} domain=.zoom.com`;
        document.cookie = `_zm_cms_guid${expireStr} domain=zoom.com`;
        document.cookie = `_zm_cms_guid${expireStr} domain=${window.location.hostname}`;
        document.cookie = `_zm_cms_guid${expireStr}`;
          }
        } catch (_) { }
      });
    });
  }

  const processMarketVerifyValue = (result) => {
    if (result === 0) return result
    if (Number.isInteger(result)) return result
    if (result == null) return undefined
    if (result !== '') return result
    return undefined
  }

  
  const pushPageLoadToDataLayer = (marketVerifyResult) => {
    let marketVerifyObject = {}
    window.zmGlobalMrktKey = ''

    const readHidden = (id) => document.getElementById(id)?.value || undefined

    if (marketVerifyResult) {
      marketVerifyObject = Object.assign(
        {
          event: readHidden('market-verify-eventname'),
          pageName: readHidden('market-verify-pagename'),
          pageLanguage: readHidden('market-verify-pagelanguage'),
          pageCategory: 'homepage',
          pageCategoryProduct: 'homepage',
          pageCategorySub: undefined,
          userCountry: readHidden('market-verify-usercountry'),
          zoom_id: processMarketVerifyValue(marketVerifyResult.zmGlobalMrktKey),
          fullUrl: readHidden('market-verify-fullUrl'),
          userStatus: processMarketVerifyValue(marketVerifyResult.userStatus),
          userRole: processMarketVerifyValue(marketVerifyResult.userRole),
          productUserType: processMarketVerifyValue(marketVerifyResult.productUserType),
          accountType: processMarketVerifyValue(marketVerifyResult.accountType),
          accountPlanType: processMarketVerifyValue(marketVerifyResult.accountPlanType),
          accountChannel: processMarketVerifyValue(marketVerifyResult.accountChannel),
          domainType: processMarketVerifyValue(marketVerifyResult.domainType),
          billingCycle: processMarketVerifyValue(marketVerifyResult.billingCycle),
          expirationDate: processMarketVerifyValue(marketVerifyResult.expirationDate),
          autoRenew: processMarketVerifyValue(marketVerifyResult.autoRenew),
          rateMrr: processMarketVerifyValue(marketVerifyResult.rateMrr),
          chargeType: processMarketVerifyValue(marketVerifyResult.chargeType),
          licenseCount: processMarketVerifyValue(marketVerifyResult.licenseCount),
          paidStartDate: processMarketVerifyValue(marketVerifyResult.paidStartDate),
          licenseDiscount: processMarketVerifyValue(marketVerifyResult.licenseDiscount),
          addOns: processMarketVerifyValue(marketVerifyResult.addOns),
          trackingGuid: processMarketVerifyValue(marketVerifyResult.trackingGuid),
          visitorGuid: processMarketVerifyValue(marketVerifyResult.visitorGuid),
          salesChannel: processMarketVerifyValue(marketVerifyResult.salesChannel),
          verticalSegment: processMarketVerifyValue(marketVerifyResult.verticalSegment),
          salesSegment: processMarketVerifyValue(marketVerifyResult.salesSegment),
          salesDivision: processMarketVerifyValue(marketVerifyResult.salesDivision),
          billingCountry: processMarketVerifyValue(marketVerifyResult.billingCountry),
          employeeCount: processMarketVerifyValue(marketVerifyResult.employeeCount),
          webClusterId: processMarketVerifyValue(marketVerifyResult.webClusterId),
          segmentValue: processMarketVerifyValue(marketVerifyResult.segmentValue),
          userAge: processMarketVerifyValue(marketVerifyResult.userAge),
          accountNo: processMarketVerifyValue(marketVerifyResult.accountNo),
          email: processMarketVerifyValue(marketVerifyResult.email),
          isFeedbackEnabled: processMarketVerifyValue(marketVerifyResult.isFeedbackEnabled),
          isPaidUser: processMarketVerifyValue(marketVerifyResult.isPaidUser),
          couponType: processMarketVerifyValue(marketVerifyResult.couponType),
          discountType: processMarketVerifyValue(marketVerifyResult.discountType),
          pageType: 'marketing',
          experimentVariant: processMarketVerifyValue(marketVerifyResult.experimentVariant),
          accountHealthScore: processMarketVerifyValue(marketVerifyResult.accountHealthScore),
          phonePropensityScore: processMarketVerifyValue(marketVerifyResult.phonePropensityScore),
          winbackPropensityScore: processMarketVerifyValue(marketVerifyResult.winbackPropensityScore),
          meetingsUpsellScore: processMarketVerifyValue(marketVerifyResult.meetingsUpsellScore),
          meetingsUpsellProduct: processMarketVerifyValue(marketVerifyResult.meetingsUpsellProduct),
          meetingsUpsellChannel: processMarketVerifyValue(marketVerifyResult.meetingsUpsellChannel),
          isSensitiveReferrer: processMarketVerifyValue(marketVerifyResult.isSensitiveReferrer),
          fromOP: processMarketVerifyValue(marketVerifyResult.fromOP),
          Vertical: processMarketVerifyValue(marketVerifyResult.Vertical)
        },
        window.extraPageLoadFields || {}
      )

      const isAuthenticated =
        marketVerifyObject.userStatus !== undefined && marketVerifyObject.userStatus === 'authenticated'
      if (isAuthenticated && marketVerifyObject.visitorGuid !== undefined && marketVerifyObject.zoom_id !== undefined) {
        window.zmGlobalMrktId = marketVerifyObject.visitorGuid
        window.zmGlobalMrktKey = marketVerifyObject.zoom_id
        createCookieWithValue('_zm_mtk_guid', marketVerifyObject.visitorGuid)
        createCookieWithValue('_zm_global_mtk_key', marketVerifyObject.zoom_id)
      } else {
        window.zmGlobalMrktKey = ''
        createCookieWithValue('_zm_global_mtk_key', '')
      }
    } else {
      marketVerifyObject = Object.assign(
        {
          event: readHidden('market-verify-eventname'),
          pageName: readHidden('market-verify-pagename'),
          pageCategory: 'homepage',
          pageCategoryProduct: 'homepage',
          pageCategorySub: undefined,
          pageLanguage: readHidden('market-verify-pagelanguage'),
          userCountry: readHidden('market-verify-usercountry'),
          zoom_id: window.zmGlobalMrktKey || undefined,
          fullUrl: readHidden('market-verify-fullUrl'),
          pageType: 'marketing'
        },
        window.extraPageLoadFields || {}
      )
    }

    window['optimizely'] = window['optimizely'] || []
    window['optimizely'].push({ type: 'tags', tags: { zm_usr_id_sha256: window.zmGlobalMrktKey || '' } })
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push(marketVerifyObject)
  }
  const initBlockVisibility = (result) => {
    try {
      new BlockVisibilityService(result,true)
    } catch (_) {}
  }

  const timeout = (seconds) => {
    const controller = new AbortController()
    setTimeout(() => controller.abort(), seconds * 1000)
    return controller
  }

  const handleVerifyResponse = (body) => {
    // Persist before dispatching: the common-header menus module is imported lazily and can
    // attach its listener after this one-shot event fired, then wrongly fall back to the cookie.
    window.zoomAuthResolved = { authenticated: body?.result?.userStatus === 'authenticated' }
    document.dispatchEvent(new CustomEvent('marketVerifyResponse', { detail: { body: body.result } }))
    pushPageLoadToDataLayer(body.result)
    initBlockVisibility(body.result)
    clearCmsGuidOnSigninClick()
  }

  const handleVerifyError = () => {
    pushPageLoadToDataLayer()
    clearCmsGuidOnSigninClick()
  }

  const marketVerify = () => {
    const cmsGuid = getCookie('_zm_cms_guid')
    const marketVerifyEl = document.getElementById('market-verify')
    if (!marketVerifyEl) return

    const url = marketVerifyEl.value
    const fetchOpts =
      cmsGuid == null || cmsGuid === false
        ? { method: 'POST', credentials: 'include', mode: 'cors', signal: timeout(10).signal }
        : {
            method: 'POST',
            credentials: 'include',
            mode: 'cors',
            signal: timeout(10).signal,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ cms_guid: cmsGuid }).toString()
          }

    window
      .fetch(url, fetchOpts)
      .then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then(handleVerifyResponse)
      .catch(handleVerifyError)
  }

  const verifyMarketNonChrome = () => {
    let cmsGuid = getCookie('_zm_cms_guid')
    cmsGuid = cmsGuid === 'false' || cmsGuid === undefined ? '' : cmsGuid
    const marketVerifyEl = document.getElementById('market-verify')
    if (!marketVerifyEl) return

    const url = marketVerifyEl.value
    window
      .fetch(url, {
        method: 'POST',
        credentials: 'include',
        mode: 'cors',
        signal: timeout(10).signal,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: '_zm_cms_guid=' + cmsGuid },
        body: 'cms_guid=' + cmsGuid
      })
      .then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then(handleVerifyResponse)
      .catch(handleVerifyError)
  }

  const replaceValidationInviteUrl = () => {
    const elements = document.querySelectorAll('a[href="javascipt:void(0)#validationinvite#"]')
    document.addEventListener('marketVerifyResponse', function (event) {
      const body = event?.detail?.body
      const sId = body?.sid || ''
      elements.forEach(async (element) => {
        element.href = 'javascipt:void(0)'
        try {
          const response = await fetch('/api/validation-invite/' + sId, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
          })
          if (response.ok) {
            const data = await response.json()
            element.href = data.result
          }
        } catch (_) {}
      })
    })
  }

  createCookie('_zm_mtk_guid')
  // Mints only when absent. An inbound GUID from zoom.us was already adopted by the
  // module-scope `initVisitorGuidSync()` above, so a synced visitor keeps that value.
  createCookie('_zm_visitor_guid')
  callPricingAPI()
  clearCmsGuidOnSigninClick()

  const thirdPartyCookieDisabled = window.isThirdPartyCookieDisabled
  if (thirdPartyCookieDisabled) {
    verifyMarketNonChrome()
  } else {
    marketVerify()
  }

  document.addEventListener('isThirdPartyCookieDisabled', (event) => {
    if (event.detail.body) {
      verifyMarketNonChrome()
    } else {
      marketVerify()
    }
  })

  try {
    const dataLayerTrack = new DataLayerTracking()
     dataLayerTrack._init()
  } catch (_) {}

  replaceValidationInviteUrl()
  initializePricingComponents()
}

/**
 * Default export mirrors {@link NavigationHub}: `new NavigationWorkplace(el)` runs the same init as {@link initNavigationWorkplace}.
 */
class NavigationWorkplace {
  constructor(el) {
    initNavigationWorkplace(el)
  }
}

export default NavigationWorkplace
