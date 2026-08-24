/**
 * DataLayerNavigationWorkplace
 *
 * Datalayer tracking module for the NavigationWorkplace component (.nav-workspace).
 * Captures user interactions with the Zoom Workplace universal navigation and
 * pushes structured events to window.dataLayer.
 *
 * Spec reference: Navigation Workplace Datalayer — starting from Slide 4.
 */
function DataLayerNavigationWorkplace() {
  this.workspace = document.querySelector('.nav-workspace')
  this.navClickEventName = 'navClick'
  this.linkClickEventName = 'linkClick'
  this.phoneClickEventName = 'phoneClick'
  this.universalNavLocation = 'universal nav'
  this.universalNavMobileLocation = 'universal nav mobile'
  this.productsMenuLocation = 'universal nav - products menu'
  this.aiMenuLocation = 'universal nav - ai menu'
  this.solutionsMenuLocation = 'universal nav - solutions menu'

  this.searchInteractionEventName = 'searchInteraction'
  this.meetMenuLocation = 'universal nav - meet'
  this.myAccountMenuLocation = 'universal nav - my account'
  this.productSelectorMenuLocation = 'universal nav - product selector menu'

  this.DataLayerHelper = {
    pushEvent: function (eventName, data = {}) {
      if (!eventName) return;
      let eventData = { event: eventName };
      Object.keys(data).forEach(key => {
        eventData[key] = (data[key] === "") ? undefined : data[key];
      });
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(eventData);
    }
  };
}

DataLayerNavigationWorkplace.prototype._isMobile = function () {
  return window.innerWidth <= 767;
}

/**
 * Returns the uiLocation string based on which .nav-layout contains the element.
 */
DataLayerNavigationWorkplace.prototype._getLayoutLocation = function (element) {
  var layout = element.closest('.nav-layout');
  if (!layout) return this.universalNavLocation;
  if (layout.classList.contains('nav-layout--products')) return this.productsMenuLocation;
  if (layout.classList.contains('nav-layout--ai')) return this.aiMenuLocation;
  if (layout.classList.contains('nav-layout--solutions')) return this.solutionsMenuLocation;
  return this.universalNavLocation;
}

/**
 * Appends the enclosing section's .nav-main__title to a base uiLocation, e.g.
 * 'universal nav - products menu' → 'universal nav - products menu - zoom workplace'.
 *
 * Two DOM shapes are handled:
 *
 *   Products / AI — cards live inside section.nav-main__panel[data-nav-panel],
 *     which carries a single title in .nav-main__panel-content. Panels that
 *     also hold a nested sub-section title (.nav-main__title--additional, e.g.
 *     'AI Productivity Suite' inside Zoom AI / AI at Zoom) deliberately report
 *     the panel title, so one panel maps to one uiLocation.
 *
 *   Solutions — a flat 4-column grid where titles and cards are siblings, and a
 *     single column can hold more than one title ('By audience' followed by
 *     'Enterprise'). The nearest preceding sibling title wins.
 *     .nav-main__subtitle ('Build') is not a title and is skipped.
 *
 * The title is read at click time so AB-test relabels (e.g. 'Popular' →
 * 'Popular Products') are reflected in the event. Returns baseLocation
 * unchanged when no title can be resolved.
 */
DataLayerNavigationWorkplace.prototype._withSectionTitle = function (element, baseLocation) {
  var titleEl = null;
  var panel = element.closest('.nav-main__panel');

  if (panel) {
    titleEl = panel.querySelector('.nav-main__title');
  } else {
    var sibling = element.previousElementSibling;
    while (sibling) {
      if (sibling.classList.contains('nav-main__title')) {
        titleEl = sibling;
        break;
      }
      sibling = sibling.previousElementSibling;
    }
    if (!titleEl) titleEl = element.closest('.nav-main__title');
  }

  if (!titleEl) return baseLocation;
  var title = titleEl.textContent.trim().toLowerCase();
  return title ? baseLocation + ' - ' + title : baseLocation;
}

DataLayerNavigationWorkplace.prototype._init = function () {
  if (this.workspace) {
    try {
      this._logoClick()
      this._pricingEvent(this.navClickEventName, this.universalNavLocation)
      this._universalNavigationMenu()
      this._mobileBackButton()
      this._productMenuSidebarClicks()
      this._productMenuViewMoreToggle()
      this._productMenuLearnMore()
      this._productMenuCardClicks()
      this._promoLearnMoreClicks()
      this._sectionDescLearnMoreClicks()
      this._megaFooterInstallStoreClicks()
      this._drawerStoreClicks()
      this._phoneClick()
      this._aiMenuSidebarClicks()
      this._aiMenuCardClicks()
      this._aiMenuSectionDescClicks()
      this._solutionsMenuCardClicks()
      this._utilsLinkClicks()
      this._drawerContactSalesClick()
      this._drawerSignInClick()
      this._hamburgerToggle()
      this._meetDropdownToggle()
      this._langDropdownToggle()
      this._meetDropdownItemClicks()
      this._langDropdownItemClicks()
      this._profileToggle()
      this._profileMenuItemClicks()
      this._searchInteraction()
      this._productSelectorToggle()
      this._productSelectorMenuClicks()
      this._hubActiveItemClick()
      this._hubDropdownToggle()
      this._hubDropdownItemClicks()
      this._hubPlainLinkClicks()
      this._drawerOnlyLinkClicks()
      this._normalClicks()
    }
    catch (e) { }
  }
}

/**
 * Slide 4 — Nav Click: Zoom Logo
 *
 * Description:
 *   When a user clicks on the Zoom logo, a navClick event fires.
 *
 * Event:     navClick
 * Selector:  .nav-header__logo
 *
 * Constant values:
 *   linkText   → 'zoom logo'
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkUrl    → href of the logo anchor
 */
DataLayerNavigationWorkplace.prototype._logoClick = function () {
  this.workspace.querySelector('.nav-header__logo')?.addEventListener('click', function (event) {
    const href = event.currentTarget.href || event.target.href || undefined;
    this.DataLayerHelper.pushEvent(this.navClickEventName, {
      linkText: 'zoom logo',
      linkUrl: href,
      uiLocation: this.universalNavLocation
    })
  }.bind(this))
}

/* Any link */
DataLayerNavigationWorkplace.prototype._normalClicks = function () {
  this.workspace.querySelector('.nav-footer__desc a')?.addEventListener('click', function(event){
    const href = event.currentTarget.href || event.target.href || undefined;
    this.DataLayerHelper.pushEvent(this.navClickEventName, {
      linkText: event.currentTarget.innerText,
      linkUrl: href,
      uiLocation: this.productsMenuLocation
    })
  }.bind(this))
}

/**
 * Slide 5 — Nav Click: Universal Navigation Menu (Pricing)
 *
 * Description:
 *   When a user clicks on the universal navigation menu pricing link,
 *   a navClick event fires. Targets the last non-mega-menu, non-drawer-only
 *   link in .nav-primary — which is always Pricing regardless of locale
 *   or configuration.
 *
 * Event:     navClick
 * Selector:  .nav-primary .nav-primary__item:not(.nav-primary__item--drawer-only)
 *            > .nav-primary__link:not(.nav-primary__link--has-menu)  [last match]
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → text content of the clicked link, lowercased (e.g. 'pricing')
 *   linkUrl    → href of the clicked link
 */
DataLayerNavigationWorkplace.prototype._pricingEvent = function (navClickEventName, universalNavLocation) {
  var singleLinks = this.workspace.querySelectorAll('.nav-primary .nav-primary__item:not(.nav-primary__item--drawer-only) > .nav-primary__link:not(.nav-primary__link--has-menu)');
  if (singleLinks.length === 0) return;
  var self = this;
  var lastLink = singleLinks[singleLinks.length - 1];
  lastLink.addEventListener('click', function (event) {
    var href = event.currentTarget.href || event.target.href || undefined;
    var linkText = event.currentTarget.innerText || event.target.innerText || '';
    if (linkText) {
      linkText = ([...event.currentTarget.childNodes]
        .filter(function (node) { return node.nodeType === Node.TEXT_NODE; })
        .map(function (node) { return node.textContent.trim(); })
        .join(" ")).trim()?.toLowerCase()
    }
    self.DataLayerHelper.pushEvent(navClickEventName, {
      linkText: linkText,
      linkUrl: href,
      uiLocation: universalNavLocation
    });
  });
}

/**
 * Slide 6 & 7 — Nav Click: Universal Navigation Menu (Expand / Collapse)
 *
 * Description:
 *   When a user clicks to expand or collapse a universal navigation menu item,
 *   a linkClick event fires. Covers both desktop (uiLocation: 'universal nav')
 *   and mobile (uiLocation: 'universal nav mobile') contexts — viewport is
 *   evaluated at click time since the same DOM elements serve both layouts.
 *
 * Event:     linkClick
 * Selector:  .nav-primary .nav-primary__link--has-menu
 *            .nav-secondary .nav-primary__link--has-menu  (hub page nav)
 *
 * Constant values:
 *   uiLocation → 'universal nav'        (desktop, > 767px)
 *              → 'universal nav mobile'  (mobile,  ≤ 767px)
 *
 * Dynamic values:
 *   linkText   → '<menu label> - expand'   (e.g. 'products - expand')
 *              → '<menu label> - collapse' (e.g. 'ai - collapse')
 *   linkUrl    → href of the clicked trigger
 *
 * Note: Uses setTimeout(50ms) to read aria-expanded after NavigationWorkplace
 *       has toggled the DOM state.
 */
DataLayerNavigationWorkplace.prototype._universalNavigationMenu = function () {
  var links = this.workspace.querySelectorAll('.nav-primary .nav-primary__link--has-menu, .nav-secondary .nav-primary__link--has-menu');
  if (links.length === 0) return;
  var self = this;
  // The language item (.nav-primary__item[data-primary="language"]) has its own
  // fixed-label tracking in _langDropdownToggle — skip it here so its dynamic
  // "<current language> - expand/collapse" text doesn't override that.
  links = Array.prototype.filter.call(links, function (link) {
    return !link.closest('[data-primary="language"]');
  });
  links.forEach(function (item) {
    item.addEventListener('click', function (event) {
      var clickedItem = event.currentTarget || event.target;
      var labelText = clickedItem.textContent.trim().toLowerCase();
      var href = undefined;

      setTimeout(function () {
        var isExpanded = clickedItem.getAttribute('aria-expanded') === 'true';
        var linkText = labelText + ' - ' + (isExpanded ? 'expand' : 'collapse');
        var uiLocation = self._isMobile() ? self.universalNavMobileLocation : self.universalNavLocation;

        self.DataLayerHelper.pushEvent(self.linkClickEventName, {
          linkText: linkText,
          linkUrl: href,
          uiLocation: uiLocation
        });
      }, 50);
    });
  });
}

/**
 * Nav Click: Mobile Back Button (Collapse)
 *
 * Description:
 *   When a user clicks the back button (.nav-header__back) in mobile view to
 *   close the currently open mega-menu panel, a linkClick event fires with
 *   a collapse suffix.
 *
 *   The label is derived from whichever .nav-primary__link--has-menu currently
 *   has aria-expanded="true" at the moment of click. If no expanded trigger is
 *   found, the label falls back to 'menu'.
 *
 *   Uses event delegation from .nav-workspace because the back button may be
 *   reparented by NavigationWorkplace.
 *
 * Event:     linkClick
 * Selector:  .nav-header__back  (delegated from .nav-workspace)
 *
 * Constant values:
 *   uiLocation → 'universal nav mobile'
 *
 * Dynamic values:
 *   linkText   → '<expanded menu label> - collapse'
 *                (e.g. 'products - collapse', 'ai - collapse')
 */
DataLayerNavigationWorkplace.prototype._mobileBackButton = function () {
  var self = this;
  var pendingLabel = null;

  document.addEventListener('mousedown', function (event) {
    if (!event.target.closest('.nav-header__back')) return;
    var activeItem = self.workspace.querySelector('.nav-primary__item--active[data-primary]');
    pendingLabel = activeItem ? activeItem.getAttribute('data-primary') : 'menu';
  }, true);

  this.workspace.addEventListener('click', function (event) {
    var backBtn = event.target.closest('.nav-header__back');
    if (!backBtn) return;

    var linkText = (pendingLabel || 'menu') + ' - collapse';
    pendingLabel = null;

    self.DataLayerHelper.pushEvent(self.linkClickEventName, {
      linkText: linkText,
      linkUrl: undefined,
      uiLocation: self.universalNavMobileLocation
    });
  });
}

/**
 * Slide 8 & 9 — Nav Click: Universal Navigation Menu (Products Menu Sidebar)
 *
 * Description:
 *   When a user clicks a sidebar accordion item inside the Products mega panel,
 *   a linkClick event fires. The Products layout sidebar contains:
 *   Zoom Workplace, Business Services, Zoom AI, Developers.
 *
 *   Desktop: fires with just the label.
 *   Mobile:  fires with '<label> - mobile expand' or '<label> - mobile collapse'.
 *
 * Event:     linkClick
 * Selector:  .nav-layout--products .nav-sidebar__accordion-btn
 *
 * Constant values:
 *   uiLocation → 'universal nav - products menu'
 *
 * Dynamic values:
 *   linkText   → '<label>'                      (desktop, e.g. 'zoom workplace')
 *              → '<label> - mobile expand'       (mobile, e.g. 'zoom workplace - mobile expand')
 *              → '<label> - mobile collapse'     (mobile, e.g. 'business services - mobile collapse')
 *   linkUrl    → undefined (buttons, not anchors)
 */
DataLayerNavigationWorkplace.prototype._productMenuSidebarClicks = function () {
  var productsLayout = this.workspace.querySelector('.nav-layout--products');
  if (!productsLayout) return;
  var buttons = productsLayout.querySelectorAll('.nav-sidebar__accordion-btn');
  if (buttons.length === 0) return;
  var self = this;
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function (event) {
      var clickedBtn = event.currentTarget || event.target;
      var labelText = clickedBtn.textContent.trim().toLowerCase();

      if (self._isMobile()) {
        setTimeout(function () {
          var isExpanded = clickedBtn.getAttribute('aria-expanded') === 'true';
          var linkText = labelText + ' - mobile ' + (isExpanded ? 'expand' : 'collapse');

          self.DataLayerHelper.pushEvent(self.linkClickEventName, {
            linkText: linkText,
            linkUrl: undefined,
            uiLocation: self.productsMenuLocation
          });
        }, 50);
      } else {
        self.DataLayerHelper.pushEvent(self.linkClickEventName, {
          linkText: labelText,
          linkUrl: undefined,
          uiLocation: self.productsMenuLocation
        });
      }
    });
  });
}

/**
 * Slide 10 — Nav Click: Universal Navigation Menu (Mobile View More / View Less)
 *
 * Description:
 *   When a user clicks the "View more" or "View less" toggle button inside a
 *   Products mega panel card grid on mobile, a linkClick event fires. These
 *   toggle buttons are dynamically created by NavigationWorkplace for grids
 *   with more than 9 cards on mobile portrait.
 *
 *   Uses event delegation from .nav-layout--products because the toggle buttons
 *   (.nav-main__grid-toggle) are created dynamically after mega panel opens.
 *
 * Event:     linkClick
 * Selector:  .nav-layout--products .nav-main__grid-toggle  (delegated)
 *
 * Constant values:
 *   uiLocation → 'universal nav - products menu'
 *
 * Dynamic values:
 *   linkText   → '<panel label> - mobile view more'  (e.g. 'zoom workplace - mobile view more')
 *              → '<panel label> - mobile view less'   (e.g. 'business services - mobile view less')
 *   linkUrl    → undefined (buttons, not anchors)
 *
 * Note: Uses setTimeout(50ms) to read data-nav-grid-expanded (or
 *       data-nav-panel-expanded for multi-column panels like Zoom Workplace)
 *       after NavigationWorkplace has toggled the state.
 */
DataLayerNavigationWorkplace.prototype._productMenuViewMoreToggle = function () {
  var productsLayout = this.workspace.querySelector('.nav-layout--products');
  if (!productsLayout) return;
  var self = this;
  productsLayout.addEventListener('click', function (event) {
    var toggle = event.target.closest('.nav-main__grid-toggle');
    if (!toggle) return;

    var panel = toggle.closest('.nav-main__panel');
    if (!panel) return;
    var panelTitle = panel.querySelector('.nav-main__title');
    var labelText = panelTitle ? panelTitle.textContent.trim().toLowerCase() : '';
    var isPanelToggle = toggle.classList.contains('nav-main__panel-toggle');

    setTimeout(function () {
      var isExpanded;
      if (isPanelToggle) {
        isExpanded = panel.getAttribute('data-nav-panel-expanded') === 'true';
      } else {
        var grid = toggle.closest('.nav-main__grid');
        isExpanded = grid && grid.getAttribute('data-nav-grid-expanded') === 'true';
      }
      var linkText = labelText + ' - mobile ' + (isExpanded ? 'view more' : 'view less');

      self.DataLayerHelper.pushEvent(self.linkClickEventName, {
        linkText: linkText,
        linkUrl: undefined,
        uiLocation: self.productsMenuLocation
      });
    }, 50);
  });
}

/**
 * Slide 11 — Nav Click: Universal Navigation Menu - Products Menu - Learn More
 *
 * Description:
 *   When a user clicks the "Apps and Integrations" sidebar link (or any
 *   .nav-sidebar__link) inside the Products mega panel, a navClick event fires.
 *
 * Event:     navClick
 * Selector:  .nav-layout--products .nav-sidebar__link
 *
 * Constant values:
 *   uiLocation → 'universal nav - products menu'
 *
 * Dynamic values:
 *   linkText   → text content of the clicked link, lowercased (e.g. 'apps and integrations')
 *   linkUrl    → href of the clicked link
 */
DataLayerNavigationWorkplace.prototype._productMenuLearnMore = function () {
  var productsLayout = this.workspace.querySelector('.nav-layout--products');
  if (!productsLayout) return;
  var links = productsLayout.querySelectorAll('.nav-sidebar__link');
  if (links.length === 0) return;
  var self = this;
  links.forEach(function (link) {
    link.addEventListener('click', function (event) {
      var clickedLink = event.currentTarget || event.target;
      var href = clickedLink.href || undefined;
      var linkText = clickedLink.textContent.trim().toLowerCase();

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.productsMenuLocation
      });
    });
  });
}

/**
 * Slide 5, 12, 14, 19, 20 — Nav Click: Universal Navigation Menu - Products Menu (Card Clicks)
 *
 * Description:
 *   When a user clicks on a product card inside the Products mega panel,
 *   a navClick event fires. Covers all .nav-main__card anchors across all
 *   sidebar sections:
 *
 *   Slide 5:  Popular Products cards (my notes, zoommate, etc.)
 *   Slide 12: Zoom Workplace cards (meetings, chat, hub, phone, rooms, etc.)
 *   Slide 14: Business Services cards (contact center, virtual agent, etc.)
 *   Slide 19: Zoom AI cards (ai companion, Custom ZoomMate, my notes, etc.)
 *   Slide 20: Developers cards (overview, ai services, video sdk, cobrowse sdk)
 *
 *   Every card gets its enclosing panel's title (.nav-main__title) appended to
 *   uiLocation, so each sidebar section is reportable on its own. See
 *   _withSectionTitle for how the title is resolved.
 *
 * Event:     navClick
 * Selector:  .nav-layout--products .nav-main__card
 *
 * Constant values:
 *   uiLocation → 'universal nav - products menu' (base, before the title suffix)
 *
 * Dynamic values:
 *   linkText   → text content of the card (excluding SVG), lowercased.
 *                In the Popular AB-test variant the label is wrapped in a
 *                .nav-main__card-label span, so that span is used as the text
 *                source when present — the anchor itself has no direct text
 *                nodes there, and its .nav-main__card-description must not
 *                leak into linkText.
 *   linkUrl    → href of the card anchor
 *   uiLocation → 'universal nav - products menu - <panel title>'
 *                (e.g. '... - popular', '... - zoom workplace', '... - zoom cx',
 *                 and '... - popular products' under the AB-test variant)
 */
DataLayerNavigationWorkplace.prototype._productMenuCardClicks = function () {
  var productsLayout = this.workspace.querySelector('.nav-layout--products');
  if (!productsLayout) return;
  var cards = productsLayout.querySelectorAll('.nav-main__card, .anchor-underline');
  if (cards.length === 0) return;
  var self = this;
  cards.forEach(function (card) {
    card.addEventListener('click', function (event) {
      var clickedCard = event.currentTarget || event.target;
      var href = clickedCard.href || undefined;
      var labelEl = clickedCard.querySelector('.nav-main__card-label');
      var textSource = labelEl || clickedCard;
      var linkText = ([...textSource.childNodes]
        .filter(function (node) { return node.nodeType === Node.TEXT_NODE; })
        .map(function (node) { return node.textContent.trim(); })
        .join(" ")).trim().toLowerCase();
      var uiLocation = self._withSectionTitle(clickedCard, self.productsMenuLocation);

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: uiLocation
      });
    });
  });
}

/**
 * Slide 13 — Nav Click: Universal Navigation Menu - Promo Learn More
 *
 * Description:
 *   When a user clicks the "Learn more" link inside the promo banner of any
 *   mega panel (Products, AI, Solutions), a navClick event fires. The promo
 *   element (#nav-main__promo-shared) is reparented dynamically by
 *   NavigationWorkplace across layouts, so uiLocation is determined at click
 *   time based on which .nav-layout contains the promo.
 *
 *   linkText is composed from the promo title (text nodes only, excluding
 *   emoji/badge spans) + ' - learn more'.
 *
 * Event:     navClick
 * Selector:  .nav-main__promo-link  (delegated from #nav-mega)
 *
 * Constant values:
 *   uiLocation → 'universal nav - products menu'   (inside .nav-layout--products)
 *              → 'universal nav - ai menu'          (inside .nav-layout--ai)
 *              → 'universal nav - solutions menu'   (inside .nav-layout--solutions)
 *
 * Dynamic values:
 *   linkText   → '<promo title> - learn more'
 *                (e.g. 'My Notes, your AI note taker - learn more')
 *   linkUrl    → href of the "Learn more" anchor
 */
DataLayerNavigationWorkplace.prototype._promoLearnMoreClicks = function () {
  var mega = this.workspace.querySelector('#nav-mega');
  if (!mega) return;
  var self = this;
  mega.addEventListener('click', function (event) {
    var promoLink = event.target.closest('.nav-main__promo-link');
    if (!promoLink) return;

    var promo = promoLink.closest('.nav-main__promo');
    if (!promo) return;
    var titleEl = promo.querySelector('.nav-main__promo-title');
    var titleText = '';
    if (titleEl) {
      titleText = ([...titleEl.childNodes]
        .filter(function (node) { return node.nodeType === Node.TEXT_NODE; })
        .map(function (node) { return node.textContent.trim(); })
        .filter(Boolean)
        .join(" ")).trim().toLowerCase();
    }
    var href = promoLink.href || undefined;
    var clickedText = promoLink.textContent.trim().toLowerCase();
    var linkText = titleText ? titleText + ' - ' + clickedText : clickedText;
    var uiLocation = self._getLayoutLocation(promoLink);

    self.DataLayerHelper.pushEvent(self.navClickEventName, {
      linkText: linkText,
      linkUrl: href,
      uiLocation: uiLocation
    });
  });
}

/**
 * Slide 15 — Nav Click: Universal Navigation Menu - Products Menu - Section Learn More
 *
 * Description:
 *   When a user clicks a "Learn more" link inside a panel section description
 *   (.nav-main__desc) within the Products mega panel, a navClick event fires.
 *   The linkText is composed from the section title (.nav-main__title) +
 *   ' - learn more'.
 *
 *   Sections: Zoom Workplace, Business Services, Developers (those with
 *   "Learn more" in their description).
 *
 * Event:     navClick
 * Selector:  .nav-layout--products .nav-main__desc a
 *
 * Constant values:
 *   uiLocation → 'universal nav - products menu'
 *
 * Dynamic values:
 *   linkText   → '<section title> - learn more'
 *                (e.g. 'zoom workplace - learn more', 'developers - learn more')
 *   linkUrl    → href of the "Learn more" anchor
 */
DataLayerNavigationWorkplace.prototype._sectionDescLearnMoreClicks = function () {
  var productsLayout = this.workspace.querySelector('.nav-layout--products');
  if (!productsLayout) return;
  var links = productsLayout.querySelectorAll('.nav-main__desc a');
  if (links.length === 0) return;
  var self = this;
  links.forEach(function (link) {
    link.addEventListener('click', function (event) {
      var clickedLink = event.currentTarget || event.target;
      var href = clickedLink.href || undefined;
      var clickedText = clickedLink.textContent.trim().toLowerCase();
      var panelItem = clickedLink.closest('.nav-main__panel-item');
      var titleEl;
      if (panelItem) {
        titleEl = panelItem.querySelector('.nav-main__title');
      } else {
        var panel = clickedLink.closest('.nav-main__panel') || clickedLink.closest('.nav-main__panel-content');
        titleEl = panel ? panel.querySelector('.nav-main__title') : null;
      }
      var titleText = titleEl ? titleEl.textContent.trim().toLowerCase() : '';
      var linkText = titleText ? titleText + ' - ' + clickedText : clickedText;

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.productsMenuLocation
      });
    });
  });
}

/**
 * Slide 16 & 17 — Nav Click: Universal Navigation Menu (Mega Footer)
 *
 * Description:
 *   Tracks clicks on links within the mega panel footer (.nav-footer):
 *
 *   Slide 16: "Install on desktop" link, App Store link, Google Play link.
 *   Slide 17: "Download center" link.
 *
 *   For store links (.nav-footer__store), the linkText is extracted from
 *   aria-label by removing the prefix ("Download on the " / "Get it on ")
 *   to produce clean store names matching the spec (e.g. 'app store').
 *
 * Event:     navClick
 * Selector:  .nav-footer .nav-footer__area-text (Install on desktop)
 *            .nav-footer .nav-footer__area-text-cta (Download center)
 *            .nav-footer .nav-footer__store (App Store / Google Play)
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → 'install on desktop', 'download center',
 *                'app store', 'google play'
 *   linkUrl    → href of the clicked link
 */
DataLayerNavigationWorkplace.prototype._megaFooterInstallStoreClicks = function () {
  var footer = this.workspace.querySelector('.nav-footer');
  if (!footer) return;
  var self = this;

  var installLink = footer.querySelector('.nav-footer__install .nav-footer__area-text');
  if (installLink) {
    installLink.addEventListener('click', function (event) {
      var href = event.currentTarget.href || undefined;
      var uiLocation = self._isMobile() ? self.universalNavMobileLocation : self.universalNavLocation;
      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: event.currentTarget.textContent.trim().toLowerCase(),
        linkUrl: href,
        uiLocation: uiLocation
      });
    });
  }

  var downloadCenterLink = footer.querySelector('.nav-footer__install .nav-footer__area-text-cta');
  if (downloadCenterLink) {
    downloadCenterLink.addEventListener('click', function (event) {
      var href = event.currentTarget.href || undefined;
      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: event.currentTarget.textContent.trim().toLowerCase(),
        linkUrl: href,
        uiLocation: self.universalNavLocation
      });
    });
  }

  var storeLinks = footer.querySelectorAll('.nav-footer__store');
  storeLinks.forEach(function (store) {
    store.addEventListener('click', function (event) {
      var href = event.currentTarget.href || undefined;
      var ariaLabel = event.currentTarget.getAttribute('aria-label') || '';
      var linkText;
      if (/app store/i.test(ariaLabel)) {
        linkText = 'app store';
      } else if (/google play/i.test(ariaLabel)) {
        linkText = 'google play';
      } else {
        linkText = ariaLabel.trim().toLowerCase() || event.currentTarget.textContent.trim().toLowerCase();
      }
      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.universalNavLocation
      });
    });
  });
}

/**
 * Slide 16 (Tablet/Mobile) — Nav Click: App Store / Google Play
 *   (Drawer CTAs & Sidebar Footer)
 *
 * Description:
 *   When a user clicks an App Store or Google Play link inside the mobile/tablet
 *   drawer CTAs area (#nav-drawer__ctas-shared) or the mega panel sidebar footer
 *   (#nav-sidebar__footer), a navClick event fires.
 *
 *   Desktop tracking is handled by _megaFooterInstallStoreClicks (.nav-footer__store).
 *   This method covers the tablet/mobile-specific drawer and sidebar footer markup
 *   where store links render with different class names.
 *
 *   Two DOM locations:
 *     1. Drawer CTAs (no mega panel open):
 *        - .nav-drawer__store-label  (e.g. "Download on the")
 *        - .nav-drawer__store-name   (e.g. "App Store")
 *     2. Sidebar Footer (Products/AI/Solutions mega panel open):
 *        - .nav-sidebar__footer__label[aria-label]  (e.g. "Download on the")
 *        - .nav-sidebar__footer__name[aria-label]   (e.g. "App Store")
 *
 *   linkText is extracted from aria-label using the same prefix-stripping
 *   logic as _megaFooterInstallStoreClicks (e.g. 'app store', 'google play').
 *   The [aria-label] attribute selector on sidebar footer links excludes the
 *   "Get in touch" / phone elements which share the same base class names.
 *
 * Event:     navClick
 * Selector:  .nav-drawer__stores-group a    (drawer store anchors)
 *            .nav-sidebar__footer__group a   (sidebar footer store anchors,
 *              filtered to those with aria-label on the <a> or a child element)
 *
 * Constant values:
 *   uiLocation → 'universal nav mobile'
 *
 * Dynamic values:
 *   linkText   → 'app store', 'google play', 'install on desktop' (from aria-label prefix strip)
 *   linkUrl    → href of the clicked link
 */
DataLayerNavigationWorkplace.prototype._drawerStoreClicks = function () {
  var drawerStoreAnchors = this.workspace.querySelectorAll('.nav-drawer__stores-group a');

  var sidebarStoreAnchors = [];
  var sidebarGroups = this.workspace.querySelectorAll('.nav-sidebar__footer__group a');
  sidebarGroups.forEach(function (anchor) {
    if (anchor.hasAttribute('aria-label') || anchor.querySelector('[aria-label]')) {
      sidebarStoreAnchors.push(anchor);
    }
  });

  var allStoreLinks = [].concat(Array.prototype.slice.call(drawerStoreAnchors), sidebarStoreAnchors);
  if (allStoreLinks.length === 0) return;
  var self = this;

  allStoreLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      var clickedLink = event.currentTarget || event.target;
      var href = clickedLink.href || undefined;
      var ariaLabel = clickedLink.getAttribute('aria-label') || '';
      if (!ariaLabel) {
        var ariaChild = clickedLink.querySelector('[aria-label]');
        ariaLabel = ariaChild ? ariaChild.getAttribute('aria-label') : '';
      }
      var linkText;
      if (/app store/i.test(ariaLabel)) {
        linkText = 'app store';
      } else if (/google play/i.test(ariaLabel)) {
        linkText = 'google play';
      } else {
        linkText = ariaLabel.trim().toLowerCase() || clickedLink.textContent.trim().toLowerCase();
      }

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.universalNavMobileLocation
      });
    });
  });
}

/**
 * Slide 18 — Phone Click: Phone Number
 *
 * Description:
 *   When a user clicks on any phone number link (a[href^="tel:"]) inside the
 *   NavigationWorkplace component, a phoneClick event fires.
 *
 * Event:     phoneClick
 * Selector:  .nav-workspace a[href^="tel:"]
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → visible text of the phone link (e.g. '1.888.799.9666')
 *   linkUrl    → href of the link (e.g. 'tel:18887999666')
 */
DataLayerNavigationWorkplace.prototype._phoneClick = function () {
  var self = this;
  this.workspace.addEventListener('click', function (event) {
    var clickedLink = event.target.closest('a[href^="tel:"], a[data-market-phone-managed="true"]');
    if (!clickedLink || !self.workspace.contains(clickedLink)) return;
    var href = clickedLink.href || undefined;
    var linkText = clickedLink.textContent.trim();

    self.DataLayerHelper.pushEvent(self.phoneClickEventName, {
      linkText: linkText,
      linkUrl: href,
      uiLocation: self.universalNavLocation
    });
  });
}

/**
 * Slide 22 — Nav Click: Universal Navigation Menu (AI Menu Sidebar)
 *
 * Description:
 *   When a user clicks a sidebar accordion item inside the AI mega panel,
 *   a linkClick event fires. The AI layout sidebar contains:
 *   AI at Zoom, AI Resources.
 *
 *   Desktop: fires with just the label.
 *   Mobile:  fires with '<label> - mobile expand' or '<label> - mobile collapse'.
 *
 * Event:     linkClick
 * Selector:  .nav-layout--ai .nav-sidebar__accordion-btn
 *
 * Constant values:
 *   uiLocation → 'universal nav - ai menu'
 *
 * Dynamic values:
 *   linkText   → '<label>'                      (desktop, e.g. 'ai at zoom')
 *              → '<label> - mobile expand'       (mobile, e.g. 'ai at zoom - mobile expand')
 *              → '<label> - mobile collapse'     (mobile, e.g. 'ai resources - mobile collapse')
 *   linkUrl    → undefined (buttons, not anchors)
 */
DataLayerNavigationWorkplace.prototype._aiMenuSidebarClicks = function () {
  var aiLayout = this.workspace.querySelector('.nav-layout--ai');
  if (!aiLayout) return;
  var buttons = aiLayout.querySelectorAll('.nav-sidebar__accordion-btn');
  if (buttons.length === 0) return;
  var self = this;
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function (event) {
      var clickedBtn = event.currentTarget || event.target;
      var labelText = clickedBtn.textContent.trim().toLowerCase();

      if (self._isMobile()) {
        setTimeout(function () {
          var isExpanded = clickedBtn.getAttribute('aria-expanded') === 'true';
          var linkText = labelText + ' - mobile ' + (isExpanded ? 'expand' : 'collapse');

          self.DataLayerHelper.pushEvent(self.linkClickEventName, {
            linkText: linkText,
            linkUrl: undefined,
            uiLocation: self.aiMenuLocation
          });
        }, 50);
      } else {
        self.DataLayerHelper.pushEvent(self.linkClickEventName, {
          linkText: labelText,
          linkUrl: undefined,
          uiLocation: self.aiMenuLocation
        });
      }
    });
  });
}

/**
 * Slide 22 & 23 — Nav Click: Universal Navigation Menu - AI Menu (Card Clicks)
 *
 * Description:
 *   When a user clicks a card link inside the AI mega panel, a navClick event
 *   fires. Covers all .nav-main__card anchors in the AI layout:
 *
 *   Slide 22: AI at Zoom cards (ai companion, Custom ZoomMate, my notes,
 *             ai services, Canvas, Slides, Sheets)
 *   Slide 23: AI Resources cards (ai companion for your role,
 *             ai companion onboarding center, ai privacy and security,
 *             ai roi calculator)
 *
 * Event:     navClick
 * Selector:  .nav-layout--ai .nav-main__card
 *
 * Constant values:
 *   uiLocation → 'universal nav - ai menu' (base, before the title suffix)
 *
 * Dynamic values:
 *   linkText   → text content of the card (excluding SVG), lowercased
 *   linkUrl    → href of the card anchor
 *   uiLocation → 'universal nav - ai menu - <panel title>'
 *                (e.g. '... - ai at zoom', '... - ai resources')
 */
DataLayerNavigationWorkplace.prototype._aiMenuCardClicks = function () {
  var aiLayout = this.workspace.querySelector('.nav-layout--ai');
  if (!aiLayout) return;
  var cards = aiLayout.querySelectorAll('.nav-main__card');
  if (cards.length === 0) return;
  var self = this;
  cards.forEach(function (card) {
    card.addEventListener('click', function (event) {
      var clickedCard = event.currentTarget || event.target;
      var href = clickedCard.href || undefined;
      var linkText = ([...clickedCard.childNodes]
        .filter(function (node) { return node.nodeType === Node.TEXT_NODE; })
        .map(function (node) { return node.textContent.trim(); })
        .join(" ")).trim().toLowerCase();
      var uiLocation = self._withSectionTitle(clickedCard, self.aiMenuLocation);

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: uiLocation
      });
    });
  });
}

/**
 * Nav Click: Universal Navigation Menu - AI Menu - Section Description Links
 *
 * Description:
 *   When a user clicks a description link inside a panel section description
 *   (.nav-main__desc) within the AI mega panel, a navClick event fires.
 *   The linkText is composed from the section title (.nav-main__title) +
 *   the clicked link's own text content, both lowercased.
 *
 *   Sections: AI at Zoom ("Learn more"), AI Resources ("Get AI support").
 *
 * Event:     navClick
 * Selector:  .nav-layout--ai .nav-main__desc a
 *
 * Constant values:
 *   uiLocation → 'universal nav - ai menu'
 *
 * Dynamic values:
 *   linkText   → '<section title> - <link text>'
 *                (e.g. 'ai at zoom - learn more', 'ai resources - get ai support')
 *   linkUrl    → href of the clicked link
 */
DataLayerNavigationWorkplace.prototype._aiMenuSectionDescClicks = function () {
  var aiLayout = this.workspace.querySelector('.nav-layout--ai');
  if (!aiLayout) return;
  var links = aiLayout.querySelectorAll('.nav-main__desc a');
  if (links.length === 0) return;
  var self = this;
  links.forEach(function (link) {
    link.addEventListener('click', function (event) {
      var clickedLink = event.currentTarget || event.target;
      var href = clickedLink.href || undefined;
      var clickedText = clickedLink.textContent.trim().toLowerCase();
      var panelItem = clickedLink.closest('.nav-main__panel-item');
      var titleEl;
      if (panelItem) {
        titleEl = panelItem.querySelector('.nav-main__title');
      } else {
        var panel = clickedLink.closest('.nav-main__panel') || clickedLink.closest('.nav-main__panel-content');
        titleEl = panel ? panel.querySelector('.nav-main__title') : null;
      }
      var titleText = titleEl ? titleEl.textContent.trim().toLowerCase() : '';
      var linkText = titleText ? titleText + ' - ' + clickedText : clickedText;

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.aiMenuLocation
      });
    });
  });
}

/**
 * Slide 24 & 26 — Nav Click: Universal Navigation Menu - Solutions Menu
 *   (Title Links & Card Clicks)
 *
 * Description:
 *   When a user clicks a card link or a column title link inside the Solutions
 *   mega panel, a navClick event fires. The Solutions layout is a flat 4-column
 *   grid (no sidebar).
 *
 *   Title links: "By industry", "For Developer", "For partners"
 *     (.nav-main__title a — only titles that are anchors)
 *
 *   Card links: education, financial services, government, healthcare,
 *     small and midsize business, information technology, video sdk, meeting sdk,
 *     partner solutions, find a partner, etc.
 *
 * Event:     navClick
 * Selector:  .nav-layout--solutions .nav-main__title a
 *            .nav-layout--solutions .nav-main__card
 *
 * Constant values:
 *   uiLocation → 'universal nav - solutions menu' (base, before the title suffix)
 *
 * Dynamic values:
 *   linkText   → text content of the link, lowercased
 *   linkUrl    → href of the anchor
 *   uiLocation → 'universal nav - solutions menu - <column title>'
 *                (e.g. '... - by industry', '... - by audience', '... - enterprise',
 *                 '... - for developer', '... - for partners')
 */
DataLayerNavigationWorkplace.prototype._solutionsMenuCardClicks = function () {
  var solutionsLayout = this.workspace.querySelector('.nav-layout--solutions');
  if (!solutionsLayout) return;
  var self = this;

  var titleLinks = solutionsLayout.querySelectorAll('.nav-main__title a');
  titleLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      var clickedLink = event.currentTarget || event.target;
      var href = clickedLink.href || undefined;
      var linkText = clickedLink.textContent.trim().toLowerCase();
      var uiLocation = self._withSectionTitle(clickedLink, self.solutionsMenuLocation);

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: uiLocation
      });
    });
  });

  var cards = solutionsLayout.querySelectorAll('.nav-main__card');
  cards.forEach(function (card) {
    card.addEventListener('click', function (event) {
      var clickedCard = event.currentTarget || event.target;
      var href = clickedCard.href || undefined;
      var linkText = clickedCard.textContent.trim().toLowerCase();
      var uiLocation = self._withSectionTitle(clickedCard, self.solutionsMenuLocation);

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: uiLocation
      });
    });
  });
}

/**
 * Slides 25, 26, 27, 28 — Nav Click: Universal Navigation Menu
 *   (Support, Contact Sales, Sign Up Free, What's New, Sign In)
 *
 * Description:
 *   Tracks clicks on utility-bar links and CTA buttons in the .nav-utils area.
 *
 *   Slide 25: Support link
 *   Slide 26: Contact Sales button
 *   Slide 27: Sign Up Free button, What's New link (if present)
 *   Slide 28: Sign In link
 *
 *   Excludes the Meet trigger (.nav-utils__link--meet) which has its own
 *   expand/collapse tracking (Slide 30).
 *
 * Event:     navClick
 * Selector:  .nav-utils__link:not(.nav-utils__link--meet)   (Support, Sign In)
 *            .nav-utils__btn                                  (Contact Sales, Sign Up Free)
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → text content of the clicked element, lowercased
 *   linkUrl    → href of the clicked element
 */
DataLayerNavigationWorkplace.prototype._utilsLinkClicks = function () {
  var utils = this.workspace.querySelector('.nav-utils');
  if (!utils) return;
  var self = this;

  var links = utils.querySelectorAll('.nav-utils__link:not(.nav-utils__link--meet,.nav-utils__link--language)');
  links.forEach(function (link) {
    link.addEventListener('click', function (event) {
      var clickedLink = event.currentTarget || event.target;
      var href = clickedLink.href || undefined;
      var linkText = clickedLink.textContent.trim().toLowerCase();

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.universalNavLocation
      });
    });
  });

  var buttons = utils.querySelectorAll('.nav-utils__btn');
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function (event) {
      var clickedBtn = event.currentTarget || event.target;
      var href = clickedBtn.href || undefined;
      var linkText = clickedBtn.textContent.trim().toLowerCase();

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.universalNavLocation
      });
    });
  });
}

/**
 * Slide 26 (Tablet/Mobile) — Nav Click: Contact Sales (Drawer & Sidebar Footer)
 *
 * Description:
 *   When a user clicks the Contact Sales link or button inside the mobile/tablet
 *   drawer CTAs area (#nav-drawer__ctas-shared) or the mega panel sidebar footer
 *   (#nav-sidebar__footer), a navClick event fires.
 *
 *   Desktop tracking is handled by _utilsLinkClicks (.nav-utils__btn).
 *   This method covers the tablet/mobile-specific drawer and sidebar footer markup
 *   where the Contact Sales action renders with different class names.
 *
 *   Two DOM locations:
 *     1. Drawer CTAs (no mega panel open):
 *        - .nav-drawer__contact-sales  (text link)
 *        - .nav-drawer__btn--primary   (CTA button)
 *     2. Sidebar Footer (Products/AI/Solutions mega panel open):
 *        - .nav-drawer__btn--primary   (CTA button)
 *
 * Event:     navClick
 * Selector:  .nav-drawer__contact-sales         (drawer CTAs text link)
 *            .nav-drawer__btn--primary           (drawer CTAs & sidebar footer button)
 *
 * Constant values:
 *   uiLocation → 'universal nav mobile'
 *
 * Dynamic values:
 *   linkText   → text content of the clicked element, lowercased (e.g. 'contact sales')
 *   linkUrl    → href of the clicked element
 */
DataLayerNavigationWorkplace.prototype._drawerContactSalesClick = function () {
  var elements = this.workspace.querySelectorAll('.nav-drawer__contact-sales, .nav-drawer__btn--primary');
  if (elements.length === 0) return;
  var self = this;
  elements.forEach(function (el) {
    el.addEventListener('click', function (event) {
      var clickedEl = event.currentTarget || event.target;
      var href = clickedEl.href || undefined;
      var linkText = clickedEl.textContent.trim().toLowerCase();

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.universalNavLocation
      });
    });
  });
}

/**
 * Slide 28 (Tablet/Mobile) — Nav Click: Sign In (Drawer CTAs)
 *
 * Description:
 *   When a user clicks the Sign In link inside the mobile/tablet drawer CTAs
 *   area (#nav-drawer__ctas-shared), a navClick event fires.
 *
 *   Desktop tracking is handled by _utilsLinkClicks (.nav-utils__link).
 *   This method covers the tablet/mobile-specific drawer markup where
 *   Sign In renders with a different class name (.nav-drawer__signin).
 *
 * Event:     navClick
 * Selector:  .nav-drawer__signin
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → text content of the clicked link, lowercased (e.g. 'sign in')
 *   linkUrl    → href of the clicked link
 */
DataLayerNavigationWorkplace.prototype._drawerSignInClick = function () {
  var signInLink = this.workspace.querySelector('.nav-drawer__signin');
  if (!signInLink) return;
  var self = this;
  signInLink.addEventListener('click', function (event) {
    var href = event.currentTarget.href || undefined;
    var linkText = event.currentTarget.textContent.trim().toLowerCase();

    self.DataLayerHelper.pushEvent(self.navClickEventName, {
      linkText: linkText,
      linkUrl: href,
      uiLocation: self.universalNavLocation
    });
  });
}

/**
 * Slide 29 — Nav Click: Universal Navigation Menu (Hamburger Toggle)
 *
 * Description:
 *   When a user clicks the hamburger button to expand or close the mobile
 *   drawer/tablet menu, a navClick event fires.
 *
 *   Uses event delegation from .nav-workspace because the hamburger element
 *   is reparented by NavigationWorkplace between .nav-header and .nav-utils
 *   depending on viewport.
 *
 * Event:     navClick
 * Selector:  .nav-header__hamburger  (delegated from .nav-workspace)
 *
 * Constant values:
 *   uiLocation → 'universal nav mobile'
 *
 * Dynamic values:
 *   linkText   → 'expand'  (drawer opened)
 *              → 'close'   (drawer closed)
 *
 * Note: Uses setTimeout(50ms) to read aria-expanded after NavigationWorkplace
 *       has toggled the hamburger state.
 */
DataLayerNavigationWorkplace.prototype._hamburgerToggle = function () {
  var self = this;
  this.workspace.addEventListener('click', function (event) {
    var hamburger = event.target.closest('.nav-header__hamburger');
    if (!hamburger) return;

    setTimeout(function () {
      var isExpanded = hamburger.getAttribute('aria-expanded') === 'true';
      var linkText = isExpanded ? 'expand' : 'close';

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        uiLocation: self.universalNavMobileLocation
      });
    }, 50);
  });
}

/**
 * Slide 30 — Nav Click: Universal Navigation Menu (Meet Expand/Collapse)
 *
 * Description:
 *   When a user clicks the Meet dropdown trigger, a navClick event fires
 *   indicating whether the dropdown expanded or collapsed.
 *
 *   Uses event delegation because the click is handled by NavigationWorkplace's
 *   own delegated handler which toggles aria-expanded on the trigger.
 *
 * Event:     navClick
 * Selector:  .nav-utils__link--meet  (delegated from .nav-workspace)
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → 'meet - expand'    (dropdown opened)
 *              → 'meet - collapse'  (dropdown closed)
 *   linkUrl    → href of the Meet trigger
 *
 * Note: Uses setTimeout(50ms) to read aria-expanded after NavigationWorkplace
 *       has toggled the dropdown state.
 */
DataLayerNavigationWorkplace.prototype._meetDropdownToggle = function () {
  var self = this;
  this.workspace.addEventListener('click', function (event) {
    var meetTrigger = event.target.closest('.nav-utils__link--meet');
    if (!meetTrigger) return;

    var href = meetTrigger.href || undefined;

    setTimeout(function () {
      var isExpanded = meetTrigger.getAttribute('aria-expanded') === 'true';
      var linkText = 'meet - ' + (isExpanded ? 'expand' : 'collapse');

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.universalNavLocation
      });
    }, 50);
  });
}
/*language dropdown*/
DataLayerNavigationWorkplace.prototype._langDropdownToggle = function () {
  var self = this;
  this.workspace.addEventListener('click', function (event) {
    // Desktop uses the globe icon (.nav-utils__link--language) to open the dropdown panel.
    // Tablet/mobile instead expose language as a primary nav item (.nav-primary__item[data-primary="language"])
    // that opens the mega layout — both should report the same fixed "language" label.
    var langTrigger = event.target.closest('.nav-utils__link--language, [data-primary="language"] .nav-primary__link--has-menu');
    if (!langTrigger) return;

    var href = langTrigger.href || undefined;
    var uiLocation = self._isMobile() ? self.universalNavMobileLocation : self.universalNavLocation;

    setTimeout(function () {
      var isExpanded = langTrigger.getAttribute('aria-expanded') === 'true';
      var linkText = 'language - ' + (isExpanded ? 'expand' : 'collapse');

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        event: 'linkClick',
        linkText: linkText,
        uiLocation: uiLocation
      });
    }, 50);
  });
}

/**
 * Slide 31 — Nav Click: Universal Navigation Menu (Meet Dropdown Items)
 *
 * Description:
 *   When a user clicks an item inside the Meet dropdown panel (join a meeting,
 *   host a meeting, download app), a navClick event fires.
 *
 * Event:     navClick
 * Selector:  #nav-meet-dropdown .nav-utils__dropdown-item
 *
 * Constant values:
 *   uiLocation → 'universal nav - meet'
 *
 * Dynamic values:
 *   linkText   → text content of the item, lowercased
 *   linkUrl    → href of the item
 */
DataLayerNavigationWorkplace.prototype._meetDropdownItemClicks = function () {
  var meetPanel = this.workspace.querySelector('#nav-meet-dropdown');
  if (!meetPanel) return;
  var items = meetPanel.querySelectorAll('.nav-utils__dropdown-item');
  if (items.length === 0) return;
  var self = this;
  items.forEach(function (item) {
    item.addEventListener('click', function (event) {
      var clickedItem = event.currentTarget || event.target;
      var href = clickedItem.href || undefined;
      var linkText = clickedItem.textContent.trim().toLowerCase();

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.meetMenuLocation
      });
    });
  });
}
DataLayerNavigationWorkplace.prototype._langDropdownItemClicks = function () {
  var self = this;

  function bindLangItem(item) {
    item.addEventListener('click', function (event) {
      var clickedItem = event.currentTarget || event.target;
      var href = clickedItem.href || undefined;
      var linkText = 'language' + ' - ' +clickedItem.textContent.trim().toLowerCase();
      var uiLocation = self._isMobile() ? self.universalNavMobileLocation : self.universalNavLocation;

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        event: 'linkClick',
        linkText: linkText,
        uiLocation: uiLocation
      });
    });
  }

  // Desktop: dropdown panel (.nav-utils__dropdown-item under #nav-language-dropdown)
  var langPanel = this.workspace.querySelector('#nav-language-dropdown');
  if (langPanel) {
    langPanel.querySelectorAll('.nav-utils__dropdown-item').forEach(bindLangItem);
  }

  // Tablet/mobile: language list is rendered as its own mega layout instead
  // (.nav-main__card under #nav-mega .nav-layout--language), not the dropdown panel above.
  var languageLayout = this.workspace.querySelector('.nav-layout--language');
  if (languageLayout) {
    languageLayout.querySelectorAll('.nav-main__card').forEach(bindLangItem);
  }
}

/**
 * Slide 32 — Nav Click: Universal Navigation Menu (My Account Expand/Collapse)
 *
 * Description:
 *   When a user clicks the profile trigger to expand or collapse the account
 *   dropdown, a navClick event fires.
 *
 *   Uses event delegation because NavigationWorkplace toggles the trigger's
 *   aria-expanded attribute in its own delegated handler.
 *
 * Event:     navClick
 * Selector:  #nav-profile-trigger  (delegated from .nav-workspace)
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → 'my account - expand'    (dropdown opened)
 *              → 'my account - collapse'  (dropdown closed)
 *   linkUrl    → undefined (button trigger)
 *
 * Note: Uses setTimeout(50ms) to read aria-expanded after NavigationWorkplace
 *       has toggled the profile dropdown state.
 */
DataLayerNavigationWorkplace.prototype._profileToggle = function () {
  var self = this;
  this.workspace.addEventListener('click', function (event) {
    var profileTrigger = event.target.closest('#nav-profile-trigger');
    if (!profileTrigger) return;

    setTimeout(function () {
      var isExpanded = profileTrigger.getAttribute('aria-expanded') === 'true';
      var linkText = 'my account - ' + (isExpanded ? 'expand' : 'collapse');

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: undefined,
        uiLocation: self.universalNavLocation
      });
    }, 50);
  });
}

/**
 * Slide 33 — Nav Click: Universal Navigation Menu - My Account
 *
 * Description:
 *   When a user clicks an item inside the profile dropdown panel, a navClick
 *   event fires. Items include: my account (profile card), settings,
 *   add account, web app, sign out.
 *
 * Event:     navClick
 * Selector:  #nav-profile-menu .nav-utils__profile-card            (profile card link)
 *            #nav-profile-menu .nav-utils__profile-item             (menu items)
 *            #nav-profile-menu .nav-utils__profile-download-main    (install on desktop)
 *            #nav-profile-menu .nav-utils__profile-download-store   (App Store / Google Play)
 *
 * Constant values:
 *   uiLocation → 'universal nav - my account'
 *
 * Dynamic values:
 *   linkText   → text content of the item, lowercased
 *               (profile card uses the name text → 'my account')
 *   linkUrl    → href of the item
 */
DataLayerNavigationWorkplace.prototype._profileMenuItemClicks = function () {
  var profilePanel = this.workspace.querySelector('#nav-profile-menu');
  if (!profilePanel) return;
  var self = this;

  var profileCard = profilePanel.querySelector('.nav-utils__profile-card');
  if (profileCard) {
    profileCard.addEventListener('click', function (event) {
      var href = event.currentTarget.href || undefined;

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: 'my account',
        linkUrl: href,
        uiLocation: self.myAccountMenuLocation
      });
    });
  }

  var items = profilePanel.querySelectorAll('.nav-utils__profile-item');
  items.forEach(function (item) {
    item.addEventListener('click', function (event) {
      var clickedItem = event.currentTarget || event.target;
      var href = clickedItem.href || undefined;
      var linkText = clickedItem.textContent.trim().toLowerCase();

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.myAccountMenuLocation
      });
    });
  });

  var downloadMain = profilePanel.querySelector('.nav-utils__profile-download-main');
  if (downloadMain) {
    downloadMain.addEventListener('click', function (event) {
      var clickedLink = event.currentTarget || event.target;
      var href = clickedLink.href || undefined;
      var textEl = clickedLink.querySelector('.nav-utils__profile-download-text');
      var linkText = textEl ? textEl.textContent.trim().toLowerCase() : clickedLink.textContent.trim().toLowerCase();

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.myAccountMenuLocation
      });
    });
  }

  var storeLinks = profilePanel.querySelectorAll('.nav-utils__profile-download-store');
  storeLinks.forEach(function (store) {
    store.addEventListener('click', function (event) {
      var clickedLink = event.currentTarget || event.target;
      var href = clickedLink.href || undefined;
      var ariaLabel = clickedLink.getAttribute('aria-label') || '';
      var linkText;
      if (/app store/i.test(ariaLabel)) {
        linkText = 'app store';
      } else if (/google play/i.test(ariaLabel)) {
        linkText = 'google play';
      } else {
        linkText = ariaLabel.trim().toLowerCase() || clickedLink.textContent.trim().toLowerCase();
      }

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.myAccountMenuLocation
      });
    });
  });
}

/**
 * Slide 35 — Search Interaction
 *
 * Description:
 *   When a user interacts with the search bar, a searchInteraction event fires.
 *
 *   Desktop: clicking the search magnifier trigger (#nav-search-trigger-desktop)
 *   toggles the search panel open/closed.
 *     - Opening → searchInteraction: 'search bar clicked'
 *     - Closing → searchInteraction: 'clear search'
 *
 *   Mobile/Drawer: focusing the drawer search input (#nav-search-input)
 *     → searchInteraction: 'search bar clicked'
 *
 * Event:     searchInteraction
 * Selector:  #nav-search-trigger-desktop  (delegated from .nav-workspace)
 *            #nav-search-input            (direct focus listener)
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   searchInteraction → 'search bar clicked' | 'clear search'
 *
 * Note: Uses setTimeout(50ms) for the desktop trigger to read aria-expanded
 *       after NavigationWorkplace has toggled the search panel state.
 */
DataLayerNavigationWorkplace.prototype._searchInteraction = function () {
  var self = this;

  this.workspace.addEventListener('click', function (event) {
    var searchTrigger = event.target.closest('#nav-search-trigger-desktop');
    if (!searchTrigger) return;

    setTimeout(function () {
      var isExpanded = searchTrigger.getAttribute('aria-expanded') === 'true';
      var interaction = isExpanded ? 'search bar clicked' : 'clear search';

      self.DataLayerHelper.pushEvent(self.searchInteractionEventName, {
        searchInteraction: interaction,
        uiLocation: self.universalNavLocation
      });
    }, 50);
  });

  var drawerSearchInput = this.workspace.querySelector('#nav-search-input');
  if (drawerSearchInput) {
    drawerSearchInput.addEventListener('focus', function () {
      self.DataLayerHelper.pushEvent(self.searchInteractionEventName, {
        searchInteraction: 'search bar clicked',
        uiLocation: self.universalNavLocation
      });
    });
  }
}

/**
 * Slide 37 — Nav Click: Universal Navigation Menu (Product Selector / Waffle Toggle)
 *
 * Description:
 *   When a user clicks the product selector (waffle/dots) button to expand
 *   or collapse the products overview panel, a navClick event fires.
 *
 *   Uses event delegation because NavigationWorkplace toggles the trigger's
 *   aria-expanded attribute in its own delegated handler.
 *
 * Event:     navClick
 * Selector:  #nav-more-trigger  (delegated from .nav-workspace)
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → 'product selector menu - expand'    (panel opened)
 *              → 'product selector menu - collapse'  (panel closed)
 *   linkUrl    → undefined (button trigger)
 *
 * Note: Uses setTimeout(50ms) to read aria-expanded after NavigationWorkplace
 *       has toggled the More panel state.
 */
DataLayerNavigationWorkplace.prototype._productSelectorToggle = function () {
  var self = this;
  this.workspace.addEventListener('click', function (event) {
    var moreTrigger = event.target.closest('#nav-more-trigger');
    if (!moreTrigger) return;

    setTimeout(function () {
      var isExpanded = moreTrigger.getAttribute('aria-expanded') === 'true';
      var linkText = 'product selector menu - ' + (isExpanded ? 'expand' : 'collapse');

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: undefined,
        uiLocation: self.universalNavLocation
      });
    }, 50);
  });
}

/**
 * Nav Click: Product Selector Menu (Waffle Panel Item Clicks)
 *
 * Description:
 *   When a user clicks on any link inside the product selector (waffle) panel
 *   (#nav-more-menu), a navClick event fires. Covers three types of links:
 *
 *   1. Product items (.nav-utils__more-item) — e.g. Meetings, ZoomMate,
 *      Phone, Contact Center, etc.
 *   2. "View all" section link (.nav-utils__more-view-all)
 *   3. "Contact sales" footer CTA (.nav-utils__more-cta)
 *
 *   Uses event delegation from #nav-more-menu so that any future items added
 *   to the panel are automatically tracked.
 *
 * Event:     navClick
 * Selector:  #nav-more-menu  (delegated: .nav-utils__more-item,
 *            .nav-utils__more-view-all, .nav-utils__more-cta)
 *
 * Constant values:
 *   uiLocation → 'universal nav - product selector menu'
 *
 * Dynamic values:
 *   linkText   → text content of the clicked link, lowercased
 *                (e.g. 'meetings', 'ai companion', 'view all', 'contact sales')
 *   linkUrl    → href of the clicked link
 */
DataLayerNavigationWorkplace.prototype._productSelectorMenuClicks = function () {
  var morePanel = this.workspace.querySelector('#nav-more-menu');
  if (!morePanel) return;
  var self = this;
  morePanel.addEventListener('click', function (event) {
    var target = event.target.closest('.nav-utils__more-item, .nav-utils__more-view-all, .nav-utils__more-cta');
    if (!target) return;

    var href = target.href || undefined;
    var linkText = target.textContent.trim().toLowerCase();

    self.DataLayerHelper.pushEvent(self.navClickEventName, {
      linkText: linkText,
      linkUrl: href,
      uiLocation: self.productSelectorMenuLocation
    });
  });
}

/**
 * Nav Click: Hub Navigation — Active Item Click (e.g. Meetings)
 *
 * Description:
 *   When a user clicks the active hub product link inside the secondary
 *   navigation (.nav-secondary), a navClick event fires. This is the
 *   highlighted item representing the current product page (e.g. Meetings).
 *
 * Event:     navClick
 * Selector:  .nav-secondary .nav-primary__item--hub-active-item
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → text content of the link, lowercased (e.g. 'meetings')
 *   linkUrl    → href of the link
 */
DataLayerNavigationWorkplace.prototype._hubActiveItemClick = function () {
  var activeItem = this.workspace.querySelector('.nav-secondary .nav-primary__item--hub-active-item');
  if (!activeItem) return;
  var self = this;
  activeItem.addEventListener('click', function (event) {
    var clickedItem = event.currentTarget || event.target;
    var href = clickedItem.href || undefined;
    var spanEl = clickedItem.querySelector('span');
    var linkText = spanEl ? spanEl.textContent.trim().toLowerCase() : clickedItem.textContent.trim().toLowerCase();

    self.DataLayerHelper.pushEvent(self.navClickEventName, {
      linkText: linkText,
      linkUrl: href,
      uiLocation: self.universalNavLocation
    });
  });
}

/**
 * Nav Click: Hub Navigation — Dropdown Toggle (e.g. Features, Use Cases)
 *
 * Description:
 *   When a user clicks a hub dropdown trigger button inside the secondary
 *   navigation (.nav-secondary) to expand or collapse a dropdown panel,
 *   a navClick event fires.
 *
 * Event:     navClick
 * Selector:  .nav-secondary .nav-primary__link--hub-dropdown-trigger
 *
 * Dynamic values:
 *   linkText   → '<trigger label> - expand'   (e.g. 'features - expand')
 *              → '<trigger label> - collapse'  (e.g. 'use cases - collapse')
 *   uiLocation → 'universal nav - <trigger label> menu'
 *                (e.g. 'universal nav - features menu')
 *
 * Note: Uses setTimeout(50ms) to read aria-expanded after NavigationWorkplace
 *       has toggled the DOM state.
 */
DataLayerNavigationWorkplace.prototype._hubDropdownToggle = function () {
  var triggers = this.workspace.querySelectorAll('.nav-secondary .nav-primary__link--hub-dropdown-trigger');
  if (triggers.length === 0) return;
  var self = this;
  triggers.forEach(function (trigger) {
    trigger.addEventListener('click', function (event) {
      var clickedTrigger = event.currentTarget || event.target;
      var labelText = clickedTrigger.textContent.trim().toLowerCase();

      setTimeout(function () {
        var isExpanded = clickedTrigger.getAttribute('aria-expanded') === 'true';
        var linkText = labelText + ' - ' + (isExpanded ? 'expand' : 'collapse');

        self.DataLayerHelper.pushEvent(self.navClickEventName, {
          linkText: linkText,
          uiLocation: 'universal nav - ' + labelText + ' menu'
        });
      }, 50);
    });
  });
}

/**
 * Nav Click: Hub Navigation — Dropdown Item Clicks
 *
 * Description:
 *   When a user clicks an item inside a hub dropdown panel (e.g. Screen sharing,
 *   Virtual backgrounds under Features), a navClick event fires.
 *
 *   The uiLocation is derived from the parent dropdown trigger label
 *   (e.g. 'universal nav - features menu').
 *
 * Event:     navClick
 * Selector:  .nav-secondary .nav-primary__hub-dropdown-item
 *
 * Dynamic values:
 *   linkText   → text content of the item, lowercased (e.g. 'virtual backgrounds')
 *   linkUrl    → href of the item
 *   uiLocation → 'universal nav - <parent trigger label> menu'
 *                (e.g. 'universal nav - features menu')
 */
DataLayerNavigationWorkplace.prototype._hubDropdownItemClicks = function () {
  var items = this.workspace.querySelectorAll('.nav-secondary .nav-primary__hub-dropdown-item');
  if (items.length === 0) return;
  var self = this;
  items.forEach(function (item) {
    item.addEventListener('click', function (event) {
      var clickedItem = event.currentTarget || event.target;
      var href = clickedItem.href || undefined;
      var linkText = clickedItem.textContent.trim().toLowerCase();

      var dropdownParent = clickedItem.closest('.nav-primary__item--hub-dropdown');
      var triggerEl = dropdownParent ? dropdownParent.querySelector('.nav-primary__link--hub-dropdown-trigger') : null;
      var triggerLabel = triggerEl ? triggerEl.textContent.trim().toLowerCase() : '';
      var uiLocation = triggerLabel ? 'universal nav - ' + triggerLabel + ' menu' : self.universalNavLocation;

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: uiLocation
      });
    });
  });
}

/**
 * Nav Click: Hub Navigation — Plain Links (e.g. Pricing)
 *
 * Description:
 *   When a user clicks a plain navigation link inside the secondary hub
 *   navigation (.nav-secondary) that is not already tracked by another handler
 *   (mega-menu trigger, hub active item, or hub dropdown trigger), a navClick
 *   event fires. On hub pages this covers the Pricing link.
 *
 * Event:     navClick
 * Selector:  .nav-secondary a.nav-primary__link
 *            :not(.nav-primary__link--has-menu)
 *            :not(.nav-primary__item--hub-active-item)
 *            :not(.nav-primary__link--hub-dropdown-trigger)
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → text content of the clicked link, lowercased (e.g. 'pricing')
 *   linkUrl    → href of the clicked link
 */
DataLayerNavigationWorkplace.prototype._hubPlainLinkClicks = function () {
  var links = this.workspace.querySelectorAll(
    '.nav-secondary a.nav-primary__link' +
    ':not(.nav-primary__link--has-menu)' +
    ':not(.nav-primary__item--hub-active-item)' +
    ':not(.nav-primary__link--hub-dropdown-trigger)'
  );
  if (links.length === 0) return;
  var self = this;
  links.forEach(function (link) {
    link.addEventListener('click', function (event) {
      var clickedLink = event.currentTarget || event.target;
      var href = clickedLink.href || undefined;
      var linkText = clickedLink.textContent.trim().toLowerCase();

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.universalNavLocation
      });
    });
  });
}

/**
 * Nav Click: Drawer-Only Links (e.g. Support)
 *
 * Description:
 *   When a user clicks a link that only appears inside the mobile drawer
 *   (.nav-primary__item--drawer-only), a navClick event fires. These links
 *   have desktop equivalents tracked elsewhere (e.g. Support is tracked by
 *   _utilsLinkClicks in .nav-utils for desktop), but the drawer-only mobile
 *   instances are excluded by _pricingEvent and need separate coverage.
 *
 * Event:     navClick
 * Selector:  .nav-primary .nav-primary__item--drawer-only > .nav-primary__link
 *
 * Constant values:
 *   uiLocation → 'universal nav'
 *
 * Dynamic values:
 *   linkText   → text content of the clicked link, lowercased (e.g. 'support')
 *   linkUrl    → href of the clicked link
 */
DataLayerNavigationWorkplace.prototype._drawerOnlyLinkClicks = function () {
  var links = this.workspace.querySelectorAll('.nav-primary .nav-primary__item--drawer-only > .nav-primary__link');
  if (links.length === 0) return;
  var self = this;
  links.forEach(function (link) {
    link.addEventListener('click', function (event) {
      var clickedLink = event.currentTarget || event.target;
      var href = clickedLink.href || undefined;
      var linkText = clickedLink.textContent.trim().toLowerCase();

      self.DataLayerHelper.pushEvent(self.navClickEventName, {
        linkText: linkText,
        linkUrl: href,
        uiLocation: self.universalNavLocation
      });
    });
  });
}

export { DataLayerNavigationWorkplace }
