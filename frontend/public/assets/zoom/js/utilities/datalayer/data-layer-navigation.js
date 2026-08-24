function DataLayerNavigation() {  
  this.DataLayerHelper = {
    pushEvent: function (eventName, data = {}) {
      if (!eventName) {
        return;
      }

      let eventData = { event: eventName };
      // Ensure undefined values are correctly passed
      Object.keys(data).forEach(key => {
        eventData[key] = (data[key] === "") ? undefined : data[key];
      })
      window.dataLayer.push(eventData);
    }
  }
}
DataLayerNavigation.prototype._init = function () {
  try {
    this._logoIntraction()
    this._logoIntractionForShortHeader()
    this._menuWithExpand()
    this._menuWithoutExpand()
    this._logoTracking()
    this._universalDesktopMenu()
    this._universalMobileMenu()
    this._resourceMenu()
    this._mobileSignUp()
    this._mobilePricingEvent()
    this._zoomProductAndContactSaleButton()
    this._trackClickEvents()
    this._zoomIndividualNavigation()
  }
  catch (e) { }
}

DataLayerNavigation.prototype._getUiLocation = function () {
  const parentCategory = document.querySelector('ul.main-nav__list li.active button')?.innerText;
  let uiLocation = "universal nav";
  if (parentCategory) {
    uiLocation = "universal nav - " + parentCategory.toLowerCase() + " menu";
  }
  return uiLocation;
}

DataLayerNavigation.prototype._getUiLocationMobile = function() {
  const parentCategory = document.querySelector('ul.mobile-menu__list.is-accordion li.mobile-menu__list-item.is-active button')?.innerText;
  let uiLocation = "universal nav";
  if (parentCategory) {
    uiLocation = "universal nav - " + parentCategory.toLowerCase() + " menu";
  }
  return uiLocation;
}
DataLayerNavigation.prototype._categoryState = function(event, linkText) {
  const getLinkType = event.currentTarget.getAttribute("aria-expanded") || event.target.getAttribute("aria-expanded") || "";
  if (getLinkType && (getLinkType == "false")) {
    var updateVal = linkText + " - collapse";
  } else if (getLinkType && (getLinkType == "true")) {
    var updateVal = linkText + " - expand";
  }
  return updateVal.toLowerCase();
}


DataLayerNavigation.prototype._logoIntraction = function () {
  document.querySelector(".main-nav__logo")?.addEventListener('click', function (event) {
    const href = event.currentTarget.href || event.target.href || undefined;
    window.dataLayer.push({
      'event': 'navClick',
      'linkText': 'zoom logo',
      'linkUrl': href,
      'uiLocation': 'universal nav'
    })
  })
}

DataLayerNavigation.prototype._zoomIndividualNavigation = function () {
  try {
    document.querySelectorAll("header.zdcm-individual-navigation .zdcm-main-nav-item-list ul li a, header.zdcm-individual-navigation .zdcm-main-nav-item-cta a")?.forEach(link => {
      link.addEventListener('click', function (event) {
        const href = event?.currentTarget?.href || event?.target?.href || undefined;
        var linkText = event?.currentTarget?.innerText || event?.target?.innerText || '';
        if (linkText) {
          linkText = ([...event?.currentTarget?.childNodes]
            ?.filter(node => node.nodeType === Node.TEXT_NODE)
            ?.map(node => node.textContent.trim())
            ?.join(" ")).trim()?.toLowerCase()
        }
        window.dataLayer.push({
          'event': 'navClick',
          'linkText': linkText,
          'linkUrl': href,
          'uiLocation': 'sticky nav'
        })
      })
    })
    document.querySelector("header.zdcm-individual-navigation .zdcm-main-nav-item-logo a")?.addEventListener('click', function (event) {
      const href = event?.currentTarget?.href || event?.target?.href || undefined;
      window.dataLayer.push({
        'event': 'navClick',
        'linkText': 'zoom logo',
        'linkUrl': href,
        'uiLocation': 'sticky nav'
      })
    })
    document.querySelector("header.zdcm-individual-navigation div.zdcm-main-nav-item-list .zdcm-mobile-logo a")?.addEventListener('click', function (event) {
      const href = event?.currentTarget?.href || event?.target?.href || undefined;
      window.dataLayer.push({
        'event': 'navClick',
        'linkText': 'zoom logo',
        'linkUrl': href,
        'uiLocation': 'sticky nav'
      })
    })
    document.querySelectorAll('div.zdcm-top-description a[href^="mailto:"]')?.forEach(link => {
      link.addEventListener('click', (event) => {
        var linkText = event?.currentTarget?.innerText || event?.target?.innerText || '';
        var href = event?.currentTarget?.href || event?.target?.href || undefined;
        var uiLocation = event?.currentTarget?.getAttribute('data-uilocation') || event.target.getAttribute('data-uilocation') || '';
        window.dataLayer.push({
          'event': 'linkClick',
          'linkText': linkText,
          'linkUrl': href,
          'uiLocation': uiLocation,
          'contentTitle': 'powered by zoom'
        })
      })
    })
  } catch (error) {
    console.error("Navigation tracking error:", error);
  }
}

DataLayerNavigation.prototype._logoIntractionForShortHeader = function () {
  document.querySelector("nav.fdn-simple-header a")?.addEventListener('click', function (event) {
    const href = event.currentTarget.href || event.target.href || undefined;
    window.dataLayer.push({
      'event': 'navClick',
      'linkText': 'zoom logo',
      'linkUrl': href,
      'uiLocation': 'universal nav'
    })
  })
}

DataLayerNavigation.prototype._menuWithoutExpand = function () {
  document.querySelectorAll(".main-nav__list-item a.main-nav__link").forEach(link => {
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
        'event': 'navClick',
        'linkText': linkText,
        'linkUrl': href,
        'uiLocation': 'universal nav'
      })
    })
  })
}

DataLayerNavigation.prototype._menuWithExpand = function () {
  document.querySelectorAll(".main-nav__list-item button, .mobile-menu__list-item button").forEach(link => {
    link.addEventListener('click', (event) => {
      var linkText = event.currentTarget.innerText || event.target.innerText || '';
      window.dataLayer.push({
        'event': 'linkClick',
        'linkText': this._categoryState(event, linkText),
        'linkUrl': undefined,
        'uiLocation': 'universal nav'
      })
    })
  })
}

DataLayerNavigation.prototype._logoTracking = function () {
  document.querySelectorAll(".nav-title-logo").forEach(link => {
      link.addEventListener('click', (event) => {
      const href = event.currentTarget.closest('a')?.getAttribute("href");
      const linkText = event.currentTarget.getAttribute("title") || event.target.getAttribute("title") || '';
      const isDesktop = event.currentTarget.closest('div.megamenu-products--subtitle');
      const isMobileBanner = event.currentTarget.closest('div.mobile-megamenu-products--subtitle');
      const isMobile = event.currentTarget.closest('[class^="mobile-megamenu"]');

      var uiLocation = isMobile ? this._getUiLocationMobile() : this._getUiLocation()
      if (isDesktop || isMobileBanner) {
        uiLocation = uiLocation + ' - ' + linkText.toLowerCase() + ' banner'
      }
      window.dataLayer.push({
        'event': 'navClick',
        'linkText': linkText.toLowerCase(),
        'linkUrl': href || undefined,
        'uiLocation': uiLocation.toLowerCase()
      })
    })
  })
}

DataLayerNavigation.prototype._universalDesktopMenu = function () {
  document.querySelectorAll("div.megamenu__column-title a.fdn-button, div.megamenu__list-item-heading a, div.apps-ecosystem a, div.megamenu-products--megamenu__list-item-heading-description a,li.action-bar-primary a, li.action-bar-secondary a").forEach(link => {
    link.addEventListener('click', (event) => {
      const href = event.currentTarget.href || event.target.href || undefined;
      // const linkText = event.currentTarget.innerText || event.target.innerText || '';
      const getClosestClass = event.currentTarget.closest('div.megamenu-products--megamenu__list-item-heading-description');
      const isMobile = event.currentTarget.closest('[class^="mobile-megamenu"]');
      const parentCategory = document.querySelector('ul.main-nav__list li.active button')?.innerText;
      var uiLocation = isMobile ? this._getUiLocationMobile() : this._getUiLocation()
      if (getClosestClass) {
        uiLocation = uiLocation + ' - zoom ai companion banner'
      }


      // Extract only the visible text (excluding <span>)
      let linkText = [...link.childNodes]
        .filter(node => node.nodeType === Node.TEXT_NODE)
        .map(node => node.textContent.trim())
        .join(" ");
      window.dataLayer.push({
        'event': 'navClick',
        'linkText': linkText?.trim()?.toLowerCase(),
        'linkUrl': href,
        'uiLocation': uiLocation.toLowerCase()
      })
    })
  })
}

DataLayerNavigation.prototype._universalMobileMenu = function () {
  document.querySelectorAll("div.mobile-megamenu__list-item-heading a, div.mobile-megamenu-products--megamenu__list-item-heading-description a,div.mobile-megamenu__actionBar ul li a").forEach(link => {
    link.addEventListener('click', (event) => {
      const href = event.currentTarget.href || event.target.href || undefined;
      // const linkText = event.currentTarget.innerText || event.target.innerText || '';
      const getClosestClass = event.currentTarget.closest('div.mobile-megamenu-products--megamenu__list-item-heading-description');
      var uiLocation = this._getUiLocationMobile()
      if (getClosestClass) {
        uiLocation = uiLocation + ' - zoom ai companion banner'
      }


      // Extract only the visible text (excluding <span>)
      let linkText = [...link.childNodes]
        .filter(node => node.nodeType === Node.TEXT_NODE)
        .map(node => node.textContent.trim())
        .join(" ");
      window.dataLayer.push({
        'event': 'navClick',
        'linkText': linkText?.trim()?.toLowerCase(),
        'linkUrl': href,
        'uiLocation': uiLocation.toLowerCase()
      })
    })
  })

  document.querySelector('.main-nav__hamburger-trigger')?.addEventListener('click', function (event) {
    let attrVal = event.currentTarget.getAttribute("aria-expanded") || event.target.getAttribute("aria-expanded") || ""
    let isOpen = attrVal === "true";
    this.DataLayerHelper.pushEvent("navClick", {
      linkText: isOpen ? "expand" : "close",
      linkUrl: undefined,
      uiLocation: "universal nav mobile"
    })
  }.bind(this));

  document.querySelectorAll('.mobile-menu__secondary-nav .mobile-menu__list-item a:not(.resources-nav-search)').forEach(cta => {
    cta.addEventListener("click", function (event) {
      let childNodesArray = Array.from(cta.childNodes);
      let linkText = childNodesArray?.length > 1 ? childNodesArray
        .filter(node => node.nodeType === Node.TEXT_NODE) // Get only text nodes
        .map(node => node.textContent.trim()) // Extract the text and remove any extra spaces
        .join(' ') : cta.innerText?.trim();


      this.DataLayerHelper.pushEvent("navClick", {
        linkText: linkText?.toLowerCase() || "",
        linkUrl: cta.href || undefined,
        uiLocation: "universal nav"
      })
    }.bind(this));
  })

  document.querySelector('.megamenu__column__businessService .megamenu__head .megamenu__column-title a')?.addEventListener("click", function (event) {
    const href = event.currentTarget.href || event.target.href || undefined;
    const cta = event.currentTarget?.innerText || event.target?.innerText;
    this.DataLayerHelper.pushEvent("navClick", {
      linkText: cta.toLowerCase() || undefined,
      linkUrl: href,
      uiLocation: "universal nav - business services menu"
    })
  }.bind(this));

  document.querySelector('.mobile-megamenu__column__businessService .mobile-megamenu__head .mobile-megamenu__column-title a')?.addEventListener("click", function (event) {
    const href = event.currentTarget.href || event.target.href || undefined;
    const cta = event.currentTarget?.innerText || event.target?.innerText;
    this.DataLayerHelper.pushEvent("navClick", {
      linkText: cta.toLowerCase() || undefined,
      linkUrl: href,
      uiLocation: "universal nav - business services menu"
    })
  }.bind(this))
}

DataLayerNavigation.prototype._resourceMenu = function () {
  document.querySelectorAll(".resources-nav__dropdown-link:not([href*='download']):not([href*='join']):not([href*='webmeeting'])").forEach(link => {
    link.addEventListener('click', function (event) {

      let cta = event.target.closest('.resources-nav__dropdown-list-item').querySelector('a');

      let linkText = ([...cta.childNodes]
        .filter(node => node.nodeType === Node.TEXT_NODE)
        .map(node => node.textContent.trim())
        .join(" ")).trim()?.toLowerCase()

      const href = cta.href || undefined;
      window.dataLayer.push({
        'event': 'navClick',
        'linkText': linkText,
        'linkUrl': href,
        'uiLocation': 'universal nav - product selector menu'
      })
    })
  })

  document.querySelectorAll("button.resources-nav-product-menu").forEach(link => {
    link.addEventListener('click', (event) => {
      const href = event.currentTarget.href || event.target.href || undefined;
      var linkText = this._categoryState(event, "product selector menu");
      window.dataLayer.push({
        'event': 'navClick',
        'linkText': linkText.toLowerCase(),
        'linkUrl': href,
        'uiLocation': 'universal nav'
      })
    })
  })

  document.querySelector("button.resources-nav-account-option")?.addEventListener('click', function (event) {
    window.dataLayer.push({
      'event': 'navClick',
      'linkText': 'my account',
      'linkUrl': "#",
      'uiLocation': 'universal nav'
    })
  })

  document.querySelectorAll('li.resources-nav__list-item.nav__list-item-webapp > a').forEach(menuLink => {
    menuLink.addEventListener("click", function (event) {

      this.DataLayerHelper.pushEvent("navClick", {
        linkText: menuLink.innerText?.trim().toLowerCase() || "",
        linkUrl: menuLink.href || undefined,
        uiLocation: "universal nav - product selector menu"
      })
    }.bind(this))
  })

  document.querySelectorAll('.resources-nav-search').forEach(cta => {
    cta.addEventListener("click", function (event) {
      this.DataLayerHelper.pushEvent("searchInteraction", {
        searchInteraction: 'search bar clicked',
        uiLocation: "universal nav"
      })
    }.bind(this))
  })
}

DataLayerNavigation.prototype._mobileSignUp = function () {
  document.querySelectorAll('.mobile-menu__buttons-container a').forEach(cta => {
    cta.addEventListener("click", function (event) {
      let childNodesArray = Array.from(cta.childNodes);
      let linkText = childNodesArray?.length > 1 ? childNodesArray
        .filter(node => node.nodeType === Node.TEXT_NODE) // Get only text nodes
        .map(node => node.textContent.trim()) // Extract the text and remove any extra spaces
        .join(' ') : cta.innerText?.trim();
      this.DataLayerHelper.pushEvent("navClick", {
        linkText: linkText?.toLowerCase() || "",
        linkUrl: cta.href || undefined,
        uiLocation: "universal nav"
      })
    }.bind(this))
  })
}

DataLayerNavigation.prototype._mobilePricingEvent = function () {
  document.querySelectorAll('.resources-nav__list-item.pricing a').forEach(cta => {
    cta.addEventListener("click", function (event) {
      this.DataLayerHelper.pushEvent("navClick", {
        linkText: cta?.innerText?.toLowerCase() || "",
        linkUrl: cta.href || undefined,
        uiLocation: "universal nav"
      })
    }.bind(this))
  })
}

DataLayerNavigation.prototype._zoomProductAndContactSaleButton = function () {
  document.querySelectorAll("li.resources-nav__list-item.nav__list-item-webapp .resources-nav__dropdown-list-webapprestricted .fdn-button").forEach(button => {
      button.addEventListener("click", function (event) {
        if (!event) return
        let linkText = ([...event.currentTarget.childNodes]
          .filter(node => node.nodeType === Node.TEXT_NODE)
          .map(node => node.textContent.trim())
          .join(" ")).trim()?.toLowerCase()
        const linkUrl = event.currentTarget?.href || undefined
        let uiLocation = "universal nav - product selector menu"
        // Push event data to the data layer
        this.DataLayerHelper.pushEvent("navClick", {
          linkText: linkText,
          linkUrl: linkUrl,
          uiLocation: uiLocation
        });
      }.bind(this));
  });
}

DataLayerNavigation.prototype._trackClickEvents = function (event) {
  document.addEventListener("click", this._trackNavigationEvents.bind(this));
}

DataLayerNavigation.prototype._trackNavigationEvents = function (event) {
  this._trackSolutionsMenuClick(event)
  this._trackResourcesMenuClick(event)
  this._trackNavLinksClick(event)
}
// Track clicks in the Solutions menu
DataLayerNavigation.prototype._trackSolutionsMenuClick = function (event) {
  let solutionsAnchor = event.target.closest("section.megamenu-solutions[aria-label='Solutions'] .megamenu__head a");

  if (solutionsAnchor) {
    let childNodesArray = Array.from(solutionsAnchor.childNodes);
    let linkText = childNodesArray
      .filter(node => node.nodeType === Node.TEXT_NODE) // Get only text nodes
      .map(node => node.textContent.trim()) // Extract the text and remove any extra spaces
      .join(' ');
    this.DataLayerHelper.pushEvent("navClick", {
      linkText: linkText?.toLowerCase() || "",
      linkUrl: solutionsAnchor.href || undefined,
      uiLocation: "universal nav - solutions menu"
    })
  }
}
// Track clicks in the Resources menu
DataLayerNavigation.prototype._trackResourcesMenuClick = function (event) {
  let resourcesMenuLink = event.target.closest(".megamenu__highlight-item-cta");
  let mobileResourcesMenuLink = event.target.closest(".mobile-megamenu__highlight-item-heading a")
  if (mobileResourcesMenuLink)
    resourcesMenuLink = mobileResourcesMenuLink

  if (resourcesMenuLink) {
    try {
      this.DataLayerHelper.pushEvent("navClick", {
        linkText: resourcesMenuLink.innerText?.trim().toLowerCase() || "",
        linkUrl: resourcesMenuLink.href || undefined,
        uiLocation: "universal nav - resources menu"
      })
    } catch (e) {
    }
  }
}
// Universal Navigation Menu
DataLayerNavigation.prototype._trackNavLinksClick = function (event) {

  let link = event.target.closest(    ".main-nav__right .resources-nav__list-item:not(.pricing) > a:not(.resources-nav-search), " +    ".main-nav__right .resources-nav__list-item:not(.pricing) > button.resources-nav__dropdownrestricted, " +    ".main-nav__right .resources-nav__list-item:not(.pricing) .resources-nav__dropdown-listrestricted .resources-nav__dropdown-link[href*='download']"  );

  let dropdown = link?.closest(".resources-nav__dropdownrestricted");

  if (!link) {
    return;
  }
  try {
    let linkText = ([...link.childNodes]
      .filter(node => node.nodeType === Node.TEXT_NODE)
      .map(node => node.textContent.trim())
      .join(" ")).trim()?.toLowerCase(),
      linkUrl = link.href || undefined,
      uiLocation = link.matches(".resources-nav__dropdown-listrestricted .resources-nav__dropdown-link[href*='download']")
        ? "universal nav - meet"
        : "universal nav";

    if (dropdown) {
      let isOpen = dropdown.getAttribute("aria-expanded") === "true";
      let action = `${linkText} - ${isOpen ? "expand" : "collapse"}`;
      this.DataLayerHelper.pushEvent("navClick", {
        linkText: action,
        linkUrl: undefined,
        uiLocation
      })
    } else {
      this.DataLayerHelper.pushEvent("navClick", {
        linkText,
        linkUrl,
        uiLocation
      })
    }
  } catch (e) {
  }
}

export { DataLayerNavigation }
