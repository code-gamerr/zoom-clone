function DataLayerProductNavMenu() {
  this.menu = document.querySelector('.zdcm-hub-page-mobile-menu');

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

DataLayerProductNavMenu.prototype._init = function () {
  if (this.menu) {
    this._trackTeamChatMobileMenu();
    this._trackProductNavExpandCollapse();
    this._trackProductMobileMenuTitle();
  }
  //this._trackDesktopTeamChatFeaturesUseCases();
};

DataLayerProductNavMenu.prototype._trackProductMobileMenuTitle = function () {
  try {
    const anchors = document.querySelectorAll(
      '.zdcm-hub-mobile-menu-title a'
    );

    anchors.forEach(anchor => {
      anchor.addEventListener('click', () => {
        try {
          var linkText = anchor.innerText.trim().toLowerCase();
          const uiLocation = 'product nav - ' + linkText;

          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({
            event: 'navClick',
            linkText: linkText,
            uiLocation: uiLocation
          });
        } catch (error) {
          console.error('Error pushing navClick event:', error);
        }
      });
    });
  } catch (error) {
    console.error('Error binding nav click listeners:', error);
  }
}

DataLayerProductNavMenu.prototype._trackTeamChatMobileMenu = function () {
  document.querySelectorAll('.zdcm-hub-accordion-panel a').forEach(link => {
    link.addEventListener('click', () => {
      const parentSection = link.closest('.zdcm-hub-mobile-menu-items')?.querySelector('button')?.innerText?.trim().toLowerCase();
      const itemText = link.innerText?.trim().toLowerCase();
      const linkText = `${parentSection} - ${itemText}`;
      const uiLocation = 'product nav - team chat';

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'navClick',
        linkText: linkText,
        uiLocation: uiLocation
      });
    });
  });
};

DataLayerProductNavMenu.prototype._trackProductNavExpandCollapse = function () {
  const uiLocation = 'product nav - team chat';
  document.querySelectorAll('.zdcm-hub-menu-open').forEach(button => {
    let previousState = button.getAttribute('aria-expanded') === 'true';
    button.addEventListener('click', function () {
      setTimeout(() => {
        const currentState = button.getAttribute('aria-expanded') === 'true';
        const action = currentState ? 'expand' : 'collapse';
        const linkText = `team chat - ${action}`;
        previousState = currentState;

        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: 'navClick',
          linkText: linkText,
          uiLocation: uiLocation
        });
      }, 50);
    });
  });

  // Track "Features" and "Use Cases" Accordion Toggles
  document.querySelectorAll('.zdcm-hub-accordion').forEach(button => {
    if (!button.hasAttribute('data-dl-bound')) {
      button.setAttribute('data-dl-bound', 'true');
      button.addEventListener('click', function () {
        setTimeout(() => {
          const isExpanded = button.getAttribute('aria-expanded') === 'true';
          const action = isExpanded ? 'expand' : 'collapse';
          const section = button.innerText?.trim().toLowerCase();
          const linkText = `${section} - ${action}`;

          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({
            event: 'navClick',
            linkText: linkText,
            uiLocation: uiLocation
          });
        }, 50)
      });
    }
  });
};


DataLayerProductNavMenu.prototype._trackDesktopTeamChatFeaturesUseCases = function () {
  const uiLocation = 'product nav - desktop/tablet';

  // Team Chat Direct Link
  const teamChatLink = document.querySelector('.zdcm-main-nav__link[href*="/products/team-chat"]');
  if (teamChatLink) {
    teamChatLink.addEventListener('click', () => {
      window.dataLayer.push({
        event: 'navClick',
        linkText: 'team chat',
        uiLocation: uiLocation
      });
    });
  }

  // Features Dropdown Links
  document.querySelectorAll('.zdcm-megamenu[aria-label="Features"] .zdcm-main-nav__dropdown-link').forEach(link => {
    link.addEventListener('click', () => {
      const itemText = link.textContent.trim().toLowerCase();
      window.dataLayer.push({
        event: 'navClick',
        linkText: `features - ${itemText}`,
        uiLocation: uiLocation
      });
    });
  });

  // Use Cases Dropdown Links
  document.querySelectorAll('.zdcm-megamenu[aria-label="Use Cases"] .zdcm-main-nav__dropdown-link').forEach(link => {
    link.addEventListener('click', () => {
      const itemText = link.textContent.trim().toLowerCase();
      window.dataLayer.push({
        event: 'navClick',
        linkText: `use cases - ${itemText}`,
        uiLocation: uiLocation
      });
    });
  });

  document.querySelectorAll('.zdcm-main-nav__megamenu-trigger').forEach(button => {
    const label = button.innerText.trim().toLowerCase()
    if (label === 'features' || label === 'use cases') {
      button.addEventListener('click', function () {
        setTimeout(() => {
          const isExpanded = button.getAttribute('aria-expanded') === 'true';
          const action = isExpanded ? 'expand' : 'collapse';
          const linkText = `${label} - ${action}`;
          window.dataLayer.push({
            event: 'navClick',
            linkText: linkText,
            uiLocation: uiLocation
          });
        }, 50)
      });
    }
  });

  // Pricing link tracking (desktop + tablet)
  const pricingLink = document.querySelector('.zdcm-main-nav__link[href*="/pricing"]');
  if (pricingLink) {
    pricingLink.addEventListener('click', () => {
      window.dataLayer.push({
        event: 'navClick',
        linkText: 'pricing',
        uiLocation: 'product nav - desktop'
      });
    });
  }

};


export { DataLayerProductNavMenu };
