function DataLayerNavigationVfive() {
  this.universalNavMobileLocation = 'universal nav mobile'
  this.universalNavDesktopLocation = 'universal nav'
  this.navClickEventName = 'navClick'
  this.searchIntractionEvent = 'searchInteraction'
  this.searchBarClickIntraction = 'search bar clicked'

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

DataLayerNavigationVfive.prototype._init = function () {
  try {
    this._mobileHamburgerClick(this.navClickEventName, this.universalNavMobileLocation);
    this._searchClickIntraction(this.searchIntractionEvent, this.searchBarClickIntraction, this.universalNavMobileLocation);
    this._mobileFooterMenuItems(this.navClickEventName, this.universalNavMobileLocation);
    this._waffleMenu(this.navClickEventName, this.universalNavDesktopLocation)
    this._waffleButtons(this.navClickEventName, this.universalNavDesktopLocation)
    this._waffleViewAll(this.navClickEventName)
    this._zoomLogoEvent()
    this._singleLinkNavEvent()
    this._universalNavigationMenu()
    this._userProfile(this.navClickEventName, this.universalNavDesktopLocation)
    this._userAccountDetail(this.navClickEventName, this.universalNavDesktopLocation)
    this._pricingEvent(this.navClickEventName, this.universalNavDesktopLocation)
    this._productMenuTabsClicks()
    this._productMenuTabsLearnMoreClicks()
    this._downloadCenterClicks()
    this._DeveloperAppCenterClicks()
    this._trackAllUniversalNavHubPageClicks()
    this._trackAllUniversalNavMenuClicks()
    this._searchClicks()
    this._trackMeetExpandCollapse()
    this._trackMeetDropdownLinks()
    this._trackMobileNavLinkClicks()
    this._trackMobileNavBackClicks()
    this._applicationDownloadCenterClicks(this.navClickEventName, this.universalNavMobileLocation)
    this._productAppMobileClicks(this.navClickEventName, this.universalNavMobileLocation)
    this._moblieSignUpClicks(this.navClickEventName, this.universalNavMobileLocation)
    this._productsTabItemToggle()
  }
  catch (e) { }
}

DataLayerNavigationVfive.prototype._productsTabItemToggle = function () {
  const links = document.querySelectorAll("#accordion-content-products .zdcm-megamenu__workplace__column > ul > li.zdcm-megamenu__list-item-heading--disabled");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = undefined;
        var linkText = event.currentTarget.innerText || event.target.innerText || '';
        if (event.currentTarget.getAttribute("aria-expanded") == "true") {
          linkText = linkText.toLowerCase() + " - expand"
        } else {
          linkText = linkText.toLowerCase() + " - collapse"
        }
        window.dataLayer.push({
          'event': 'navClick',
          'linkText': linkText.toLowerCase(),
          'linkUrl': href,
          'uiLocation': 'universal nav - products menu'
        });
      });
    });
  }
}
//Mobile Menu Tracking
DataLayerNavigationVfive.prototype._applicationDownloadCenterClicks = function (navClickEventName, universalNavMobileLocation) {
  const links = document.querySelectorAll(".zdcm-mobile-menu .zdcm-mobile-menu__footer .zdcm-download-wrapper .zdcm-mobile-download-card a, .zdcm-main-nav .zdcm-download-wrapper .zdcm-mobile-download-card a, .zdcm-mobile-menu .zdcm-tablet-menu__footer .zdcm-download-wrapper .zdcm-mobile-download-card a,.zdcm-tablet-menu__itmes .zdcm-mobile-download-card a");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        const linkText = link.querySelector(".zdcm-mobile-donwload-content-title")?.innerText?.split('\n')[0].trim() ?? '';
        window.dataLayer.push({
          'event': navClickEventName,
          'linkText': linkText.toLowerCase(),
          'linkUrl': href,
          'uiLocation': universalNavMobileLocation
        });
      });
    });
  }
}

DataLayerNavigationVfive.prototype._productAppMobileClicks = function (navClickEventName, universalNavMobileLocation) {
  const links = document.querySelectorAll(".zdcm-mobile-menu .zdcm-mobile-menu__footer .zdcm-mobile-level-2-items .zdcm-mobile-download-card > a");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        const linkText = link.querySelector(".zdcm-mobile-donwload-content-item")?.textContent.trim() ?? '';
        window.dataLayer.push({
          'event': navClickEventName,
          'linkText': linkText.toLowerCase(),
          'linkUrl': href,
          'uiLocation': universalNavMobileLocation
        });
      });
    });
  }
}

DataLayerNavigationVfive.prototype._moblieSignUpClicks = function (navClickEventName, universalNavMobileLocation) {
  const links = document.querySelectorAll(".zdcm-mobile-menu .zdcm-mobile-menu__footer .zdcm-footer-cta-wrapper, .zdcm-mobile-profile-actions-cta, .zdcm-mobile-menu .zdcm-tablet-menu__footer .zdcm-footer-cta-wrapper,.zdcm-hub-mobile-menu-static-items ul > li > a");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        var linkText = link.querySelector("span.visually-hidden")?.textContent.trim() ?? '';
        if (!linkText || linkText == "") {
          var linkText = event.currentTarget.innerText;
        }
        window.dataLayer.push({
          'event': navClickEventName,
          'linkText': linkText.toLowerCase(),
          'linkUrl': href,
          'uiLocation': universalNavMobileLocation
        });
      });
    });
  }
}

DataLayerNavigationVfive.prototype._pricingEvent = function (navClickEventName, universalNavDesktopLocation) {
  const links = document.querySelectorAll('li.zdcm-mobile-menu__list-item a.zdcm-mobile-menu__link');
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        var linkText = event.currentTarget.innerText || event.target.innerText || '';
        if (linkText) {
          linkText = ([...event.currentTarget.childNodes]
            .filter(node => node.nodeType === Node.TEXT_NODE)
            .map(node => node.textContent.trim())
            .join(" ")).trim()?.toLowerCase()
        }
        window.dataLayer.push({
          'event': navClickEventName,
          'linkText': linkText,
          'linkUrl': href,
          'uiLocation': universalNavDesktopLocation
        })
      })
    })
  }
}


DataLayerNavigationVfive.prototype._userProfile = function (navClickEventName, universalNavDesktopLocation) {
  var userInfoClick = document.querySelector('button.zdcm-user-info');

  if (userInfoClick != null) {
    userInfoClick.addEventListener('click', () => {

      let eventData = {
        event: navClickEventName,
        linkText: 'my account',
        linkUrl: undefined,
        uiLocation: universalNavDesktopLocation
      };
      window.dataLayer.push(eventData);
    });
  }
}

DataLayerNavigationVfive.prototype._userAccountDetail = function (navClickEventName, universalNavDesktopLocation) {
  const links = document.querySelectorAll('li.zdcm-resources-nav__dropdown-list-item a');
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        var linkText = event.currentTarget.getAttribute("Title")
        if (linkText == "" || linkText == null) {
          var downloadCenter = event.currentTarget.querySelector(".zdcm-donwload-content-title strong")
          if (downloadCenter != null) {
            linkText = downloadCenter.innerText;
          }
          else {
            linkText = "my account";
          }
        }
        window.dataLayer.push({
          'event': navClickEventName,
          'linkText': linkText.toLowerCase(),
          'linkUrl': href,
          'uiLocation': universalNavDesktopLocation + ' - my account'
        })
      })
    })
  }
}

DataLayerNavigationVfive.prototype._waffleMenu = function (navClickEventName, universalNavDesktopLocation) {
  var waffleMenuClick = document.querySelector('li.zdcm-item-waffle button.zdcm-waffle-menu');

  if (waffleMenuClick != null) {
    waffleMenuClick.addEventListener('click', () => {
      var linkText = (waffleMenuClick.ariaExpanded == "true") ? "product selector menu - expand" : "product selector menu - close";

      let eventData = {
        event: navClickEventName,
        linkText: linkText,
        uiLocation: universalNavDesktopLocation
      };
      window.dataLayer.push(eventData);
    });
  }
}

DataLayerNavigationVfive.prototype._waffleViewAll = function (navClickEventName) {
  var waffleViewAllClick = document.querySelector('span.zdcm-waffle-title-cta a');

  if (waffleViewAllClick != null) {
    waffleViewAllClick.addEventListener('click', (event) => {
      const href = event.currentTarget.href || event.target.href || undefined;
      var linkText = event.currentTarget.innerText || event.target.innerText || '';
      if (linkText) {
        linkText = ([...event.currentTarget.childNodes]
          .filter(node => node.nodeType === Node.TEXT_NODE)
          .map(node => node.textContent.trim())
          .join(" ")).trim()?.toLowerCase()
      }
      window.dataLayer.push({
        'event': navClickEventName,
        'linkText': linkText,
        'linkUrl': href,
        'uiLocation': 'universal nav - product selector menu'
      })
    });
  }
}



DataLayerNavigationVfive.prototype._waffleButtons = function (navClickEventName, universalNavDesktopLocation) {
  const links = document.querySelectorAll('li.zdcm-item-waffle div.zdcm-megamenu.zdcm-megamenu-fit > div > a, li.zdcm-item-waffle div.zdcm-megamenu.zdcm-megamenu-fit > div > div > a');
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        var linkText = event.currentTarget.innerText || event.target.innerText || '';
        if (linkText) {
          var textContent = ([...event.currentTarget.childNodes]
            .filter(node => node.nodeType === Node.TEXT_NODE)
            .map(node => node.textContent.trim())
            .join(" ")).trim()?.toLowerCase()
          linkText = textContent ? textContent : linkText.toLowerCase();
        }
        window.dataLayer.push({
          'event': navClickEventName,
          'linkText': linkText,
          'linkUrl': href,
          'uiLocation': universalNavDesktopLocation + ' - product selector menu'
        })
      })
    })
  }
}


DataLayerNavigationVfive.prototype._mobileHamburgerClick = function (navClickEventName, universalNavMobileLocation) {
  var mobileHamburger = document.querySelector('li.zdcm-mobile-hamburger button.zdcm-main-nav__hamburger-trigger');

  if (mobileHamburger != null) {
    mobileHamburger.addEventListener('click', () => {
      var linkText = (mobileHamburger.ariaExpanded == "true") ? "expand" : "close";

      let eventData = {
        event: navClickEventName,
        linkText: linkText,
        uiLocation: universalNavMobileLocation
      };
      window.dataLayer.push(eventData);
    });
  }
}

DataLayerNavigationVfive.prototype._searchClickIntraction = function (searchIntractionEvent, searchBarClickIntraction, universalNavMobileLocation) {
  const observer = new MutationObserver(() => {
    const searchBoxClick = document.querySelector('#standaloneSearchboxMobile .magic-box-input input');
    if (searchBoxClick) {
      searchBoxClick.addEventListener('click', () => {
        const eventData = {
          event: searchIntractionEvent,
          searchInteraction: searchBarClickIntraction,
          uiLocation: universalNavMobileLocation
        };
        window.dataLayer.push(eventData);
      });
      observer.disconnect(); // Stop observing once it's bound
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

DataLayerNavigationVfive.prototype._mobileFooterMenuItems = function (navClickEventName, universalNavMobileLocation) {
  const links = document.querySelectorAll("div.zdcm-mobile-footer-menu-items ul li a");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        var linkText = event.currentTarget.innerText || event.target.innerText || '';
        var eventName = navClickEventName;
        if (href && href.includes('tel:')) {
          eventName = "phoneClick";
        }
        if (linkText) {
          linkText = ([...event.currentTarget.childNodes]
            .filter(node => node.nodeType === Node.TEXT_NODE)
            .map(node => node.textContent.trim())
            .join(" ")).trim()?.toLowerCase()
        }
        if (eventName != "phoneClick") {
          window.dataLayer.push({
            'event': eventName,
            'linkText': linkText,
            'linkUrl': href,
            'uiLocation': universalNavMobileLocation
          })
        }
      })
    })
  }
}

/** Zoom Logo Event **/
DataLayerNavigationVfive.prototype._zoomLogoEvent = function() {
  document.querySelector(".zdcm-main-nav__left .zdcm-main-nav__logo")?.addEventListener('click', function (event) {
    const href = event.currentTarget.href || event.target.href || undefined;
    window.dataLayer.push({
      'event': 'navClick',
      'linkText': 'zoom logo',
      'linkUrl': href,
      'uiLocation': 'universal nav'
    })
  });
}


DataLayerNavigationVfive.prototype._singleLinkNavEvent = function () {
  const links = document.querySelectorAll(".zdcm-main-nav__list-item > a");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        var linkText = event.currentTarget.innerText || event.target.innerText || '';
        if (linkText) {
          var textContent = ([...event.currentTarget.childNodes]
            .filter(node => node.nodeType === Node.TEXT_NODE)
            .map(node => node.textContent.trim())
            .join(" ")).trim()?.toLowerCase()
          linkText = textContent ? textContent : linkText.toLowerCase();
        }
        window.dataLayer.push({
          'event': 'navClick',
          'linkText': linkText,
          'linkUrl': href,
          'uiLocation': 'universal nav'
        })
      })
    })
  }
}

/** Universal Navigation Menu **/
DataLayerNavigationVfive.prototype._universalNavigationMenu = function () {
  const links = document.querySelectorAll(".zdcm-main-nav__left .zdcm-main-nav__megamenu-trigger");
  if (links.length > 0) {
    links.forEach(function (item) {
      item?.addEventListener('click', function (event) {
        const clickedItem = event.currentTarget;
        const labelText = clickedItem.textContent.trim().toLowerCase();
        const href = clickedItem.href || undefined;
        const parentLi = clickedItem.closest('li');

        setTimeout(function () {
          const isExpanded = parentLi && parentLi.classList.contains('zdcm-active');
          const linkText = `${labelText} - ${isExpanded ? 'expand' : 'collapse'}`;

          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({
            event: 'linkClick',
            linkText: linkText,
            linkUrl: href,
            uiLocation: 'universal nav'
          });
        }, 50); // let class update apply
      });
    });
  }
}

/** Universal Navigation menu - Product menu Ends **/

DataLayerNavigationVfive.prototype._productMenuTabsClicks = function (){
  const links = document.querySelectorAll("nav.zdcm-main-nav .zdcm-main-nav__left .zdcm-main-nav__list-item .zdcm-megamenu-products-wrapper .fdn-tabs__tablist .fdn-tabs__tab, .zdcm-mobile-menu__main-nav #accordion-content-products .zdcm-megamenu-products-wrapper .fdn-tabs__tablist .fdn-tabs__tab, .zdcm-mobile-menu__content-panel .zdcm-megamenu-products-wrapper .fdn-tabs__tablist .fdn-tabs__tab");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        const linkText = link.querySelector(".fdn-tabs__title")?.textContent.trim() ?? '';
        if (!href) {
          window.dataLayer.push({
            'event': 'navClick',
            'linkText': linkText.toLowerCase(),
            'linkUrl': href,
            'uiLocation': 'universal nav - products menu'
          });
        }
      });
    });
  }
}

DataLayerNavigationVfive.prototype._productMenuTabsLearnMoreClicks = function () {
  const links = document.querySelectorAll("nav.zdcm-main-nav .zdcm-main-nav__left .zdcm-main-nav__list-item .zdcm-megamenu-products-wrapper .fdn-tabs__tablist .fdn-tabs__tab a");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        var linkText = event.currentTarget?.offsetParent?.getAttribute("title")?.toLowerCase() || ""
        if (href) {
          window.dataLayer.push({
            'event': 'navClick',
            'linkText': linkText + ' - learn more',
            'linkUrl': href,
            'uiLocation': 'universal nav - products menu'
          });
        }
      });
    });
  }
}

DataLayerNavigationVfive.prototype._downloadCenterClicks = function () {
  const links = document.querySelectorAll("nav.zdcm-main-nav .zdcm-main-nav__left .zdcm-main-nav__list-item .zdcm-megamenu-products-action-wrapper .zdcm-items-right .zdcm-megamenu-products-download-card:not(.zdcm-megamenu-products-support) a");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        const linkText = link.querySelector(".zdcm-donwload-content-title strong")?.textContent.trim() ?? '';

        window.dataLayer.push({
          'event': 'navClick',
          'linkText': linkText.toLowerCase(),
          'linkUrl': href,
          'uiLocation': 'universal nav'
        });
      });
    });
  }
}

DataLayerNavigationVfive.prototype._DeveloperAppCenterClicks = function () {
  const links = document.querySelectorAll("nav.zdcm-main-nav .zdcm-main-nav__left .zdcm-main-nav__list-item .zdcm-megamenu-products-action-wrapper .zdcm-megamenu-products-action:not(.zdcm-items-right) .zdcm-megamenu-products-download-card a");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        const linkText = link.querySelector(".zdcm-donwload-content-title strong")?.textContent.trim() ?? '';

        window.dataLayer.push({
          'event': 'navClick',
          'linkText': linkText.toLowerCase(),
          'linkUrl': href,
          'uiLocation': 'universal nav'
        });
      });
    });
  }
}

DataLayerNavigationVfive.prototype._trackAllUniversalNavMenuClicks = function () {
  const links = document.querySelectorAll("nav.zdcm-main-nav .zdcm-main-nav__left .zdcm-megamenu-products-wrapper .zdcm-megamenu-products-categories .zdcm-megamenu__workplace__column .zdcm-megamenu__list-item a, nav.zdcm-mobile-menu .zdcm-accordion-content .zdcm-megamenu-products-wrapper .zdcm-megamenu-products-categories .zdcm-megamenu__workplace__column .zdcm-megamenu__list-item a,.zdcm-mobile-menu__content-panel .zdcm-megamenu-products-wrapper .zdcm-megamenu-products-categories .zdcm-megamenu__workplace__column .zdcm-megamenu__list-item a");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        const linkText = link.querySelector("span.visually-hidden")?.textContent.trim() ?? '';
        const menuName = event.target.closest('.zdcm-megamenu')?.getAttribute("aria-label")?.toLowerCase();
        window.dataLayer.push({
          'event': 'navClick',
          'linkText': linkText.toLowerCase(),
          'linkUrl': href,
          'uiLocation': 'universal nav - ' + menuName + ' menu'
        });
      });
    });
  }
}


//Function for hub page new Navigation
DataLayerNavigationVfive.prototype._trackAllUniversalNavHubPageClicks = function () {
  const links = document.querySelectorAll("nav.zdcm-main-nav .zdcm-main-nav__left .zdcm-main-nav__list-item .zdcm-megamenu-fit .zdcm-main-nav__dropdown-list-item a");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event.currentTarget.href || event.target.href || undefined;
        const linkText = event.currentTarget.innerText || '';

        window.dataLayer.push({
          'event': 'navClick',
          'linkText': linkText.toLowerCase(),
          'linkUrl': href,
          'uiLocation': 'universal nav - ' + linkText.toLowerCase() + ' menu'
        });
      });
    });
  }
}


/** Universal Nav Menu - Search **/
DataLayerNavigationVfive.prototype._searchClicks = function () {
  const links = document.querySelectorAll("#coveoSearchHeader");
  if (links.length > 0) {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        const isExpanded = link.getAttribute('aria-expanded') === 'true';

        window.dataLayer.push({
          'event': 'searchInteraction',
          'searchInteraction': isExpanded ? 'search bar clicked' : 'clear search',
          'uiLocation': 'universal nav'
        });
      });
    });
  }
}

DataLayerNavigationVfive.prototype._trackMeetExpandCollapse = function () {
  let meetButtons = document.querySelectorAll('.zdcm-item-meet > .zdcm-main-nav__megamenu-trigger')
  if (meetButtons.length > 0) {
    meetButtons.forEach((button, index) => {
      let previousState = button.getAttribute('aria-expanded')
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.attributeName === 'aria-expanded') {
            const newState = button.getAttribute('aria-expanded')
            if (newState !== previousState) {
              previousState = newState
              const nextState = newState === 'true' ? 'expand' : 'collapse'
              this.DataLayerHelper.pushEvent('navClick', {
                linkText: `Meet - ${nextState}`,
                linkUrl: undefined,
                uiLocation: 'universal nav'
              })
            }
          }
        })
      })
      observer.observe(button, { attributes: true })
    })
  }
}

DataLayerNavigationVfive.prototype._trackMeetDropdownLinks = function () {
  const dropdownLinks = document.querySelectorAll('.zdcm-item-meet .zdcm-main-nav__dropdown-link');
  if (dropdownLinks.length > 0) {
    dropdownLinks.forEach((link) => {
      link.addEventListener('click', () => {
        const linkText = link.innerText?.split('\n')[0].trim()
        const linkUrl = link.href

        this.DataLayerHelper.pushEvent('navClick', {
          linkText: linkText,
          linkUrl: linkUrl,
          uiLocation: 'universal nav - meet'
        })
      })
    })
  }
}

DataLayerNavigationVfive.prototype._trackMobileNavLinkClicks = function () {
  // Track accordion buttons (Products, AI, Solutions)
  const accordionButtons = document.querySelectorAll('.zdcm-mobile-menu__accordion.js-accordion-trigger')
  if (accordionButtons.length > 0) {
    accordionButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const ariaExpand = btn?.getAttribute("aria-expanded");
        const sectionName = btn?.textContent?.trim().toLowerCase();
        var linkText = sectionName;
        if (ariaExpand == 'true') {
          linkText = linkText + " - expand"
        } else {
          linkText = linkText + " - collapse"
        }
        this.DataLayerHelper.pushEvent('linkClick', {
          linkText: linkText,
          linkUrl: undefined,
          uiLocation: 'universal nav mobile'
        })
      })
    })
  }
}

DataLayerNavigationVfive.prototype._trackMobileNavBackClicks = function () {
  const accordionButtons = document.querySelectorAll('.zdcm-mobile-menu__accordion.js-accordion-trigger');
  accordionButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const sectionName = btn.closest('li')?.getAttribute('data-content')?.trim() || btn.textContent.trim();
      setTimeout(() => {
        const backBtn = document.querySelector('.zdcm-mobile-back');
        if (backBtn) {
          backBtn.removeEventListener('click', backBtn._dlHandler);
          const handler = () => {
            this.DataLayerHelper.pushEvent('linkClick', {
              linkText: sectionName.toLowerCase() + ' - collapse',
              linkUrl: undefined,
              uiLocation: 'universal nav mobile',
            })
          }

          backBtn._dlHandler = handler;
          backBtn.addEventListener('click', handler);
        }
      }, 300)
    });
  });
};


export { DataLayerNavigationVfive }
