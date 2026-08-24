function DataLayerFooter() {
  this.footer = document.querySelector('.footer-content');
  this.phoneClickEventName = 'phoneClick';

  this.DataLayerHelper = {
    pushEvent: function (eventName, data = {}) {
      if (!eventName) return;
      let eventData = { event: eventName }
      Object.keys(data).forEach(key => {
        eventData[key] = (data[key] === "") ? undefined : data[key];
      });

      window.dataLayer = window.dataLayer || []
      window.dataLayer.push(eventData)
    }
  };
}

DataLayerFooter.prototype._init = function () {
  if (this.footer) {
    this._trackFooterLinks()
    this._trackFooterPhoneClicks()
    this._trackSocialLinks()
    this._trackLegalLinks()
    this._trackCurrencyDropdown()
    this._trackLanguageDropdown()
    this._trackFooterDesktopDownloadCenter()
    this._trackFooterMobileDownloadLinks()
    this._trackMobileCurrencyLanguageDropdowns()
    this._trackMobilePrimaryDropdownToggles()
  }
}

DataLayerFooter.prototype._trackFooterLinks = function () {
  this.footer.querySelectorAll('.zdcm-module-footer-nav__link').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.href || undefined

      if (href && href.startsWith('tel:')) {
        return;
      }

      const linkLabel = [...link.childNodes]
        .filter(n => n.nodeType === Node.TEXT_NODE)
        .map(n => n.textContent.trim())
        .join(" ").toLowerCase();

      const section = link.closest('section')
      const sectionHeader = section?.querySelector('.zdcm-module-footer-nav__title')?.getAttribute('Title')?.toLowerCase();

      const linkText = sectionHeader && linkLabel ? `${sectionHeader} - ${linkLabel}` : linkLabel;

      this.DataLayerHelper.pushEvent("navClick", {
        linkText,
        linkUrl: href,
        uiLocation: "universal footer"
      });
    });
  });

  this.footer.querySelectorAll('.zdcm-module-footer-nav__title').forEach(mainLink => {
    if (window.innerWidth > 1024) {
      mainLink.addEventListener('click', (e) => {
        const href = mainLink.href || undefined;
        const linkText = mainLink.innerText?.split('\n')[0].trim()

        this.DataLayerHelper.pushEvent("navClick", {
          linkText,
          linkUrl: href,
          uiLocation: "universal footer"
        });
      });
    }
  });
};

DataLayerFooter.prototype._trackFooterPhoneClicks = function () {
  this.footer.addEventListener('click', (event) => {
    const phoneLink = event.target.closest('a[href^="tel:"], a[data-market-phone-managed="true"]');
    if (!phoneLink || !this.footer.contains(phoneLink)) return;

    this.DataLayerHelper.pushEvent(this.phoneClickEventName, {
      linkText: (phoneLink.textContent || '').trim(),
      linkUrl: phoneLink.href || undefined,
      uiLocation: 'universal footer'
    });
  });
}

DataLayerFooter.prototype._trackSocialLinks = function () {
  this.footer.querySelectorAll('ul.social__list li.social__item a.social__link').forEach(link => {
    link.addEventListener('click', () => {
      const platform = link.title?.trim().toLowerCase() || '';

      this.DataLayerHelper.pushEvent("navClick", {
        linkText: platform,
        linkUrl: link.href,
        uiLocation: "universal footer"
      })
    })
  })
}

DataLayerFooter.prototype._trackLegalLinks = function () {
  this.footer.querySelectorAll('div.utility-nav ul.utility-nav__list li.utility-nav__item a').forEach(link => {
    link.addEventListener('click', () => {
      const text = link.innerText?.trim().toLowerCase() || '';

      this.DataLayerHelper.pushEvent("navClick", {
        linkText: text,
        linkUrl: link.href || "",
        uiLocation: "universal footer"
      });
    });
  });
}

DataLayerFooter.prototype._trackCurrencyDropdown = function () {
  const currencyBtn = this.footer.querySelector('[data-template="js-currency-content"]');

  if (currencyBtn) {
   let isExpanded = false
  currencyBtn.addEventListener('click', () => {
    // Toggle our own flag on click
    isExpanded = !isExpanded;
    const state = isExpanded ? 'expand' : 'collapse'

    this.DataLayerHelper.pushEvent('linkClick', {
      linkText: `currency - ${state}`,
      uiLocation: 'universal footer'
    });

    // Add selection listeners only when expanding
    if (isExpanded) {
      const currencyButtons = document.querySelectorAll('#js-currency-content .zdcm-module-footer-dropdown__link');
      currencyButtons.forEach(button => {
        if (!button.hasAttribute('data-dl-bound')) {
          button.setAttribute('data-dl-bound', 'true')
          button.addEventListener('click', () => {
            const label = button.textContent.trim().toLowerCase();
            this.DataLayerHelper.pushEvent('linkClick', {
              linkText: `currency - ${label}`,
              uiLocation: 'universal footer'
            });

            // Collapse the dropdown after selection
            isExpanded = false;
            this.DataLayerHelper.pushEvent('linkClick', {
              linkText: `currency - collapse`,
              uiLocation: 'universal footer'
            });
          });
        }
      });
    }
  });
  }
}

DataLayerFooter.prototype._trackLanguageDropdown = function () {
  const languageBtn = this.footer.querySelector('[data-template="js-language-content"]');

  if (languageBtn) {
  let isExpanded = false;
  languageBtn.addEventListener('click', () => {
    isExpanded = !isExpanded;
    const state = isExpanded ? 'expand' : 'collapse';
    this.DataLayerHelper.pushEvent('linkClick', {
      linkText: `language - ${state}`,
      uiLocation: 'universal footer'
    });

    // Only attach listeners when expanding
    if (isExpanded) {
      const languageLinks = document.querySelectorAll('#js-language-content .zdcm-module-footer-dropdown__link');

      languageLinks.forEach(link => {
        if (!link.hasAttribute('data-dl-bound')) {
          link.setAttribute('data-dl-bound', 'true');

          link.addEventListener('click', () => {
            const label = link.textContent.trim().toLowerCase();
            this.DataLayerHelper.pushEvent('linkClick', {
              linkText: `language - ${label}`,
              uiLocation: 'universal footer'
            });

            // Auto-collapse after selection
            isExpanded = false;
            this.DataLayerHelper.pushEvent('linkClick', {
              linkText: `language - collapse`,
              uiLocation: 'universal footer'
            });
          });
        }
      });
    }
  });
  }
}

DataLayerFooter.prototype._trackFooterDesktopDownloadCenter = function () {
  const downloadLink = document.querySelector('.zdcm-module-footer-nav__getApp-desktop a.link-app-desktop');

  if (downloadLink) {
    downloadLink.addEventListener('click', () => {
      const linkText = downloadLink.querySelector('.zdcm-module-footer-nav-downloadText')?.textContent.trim() || 'Download Center';
      const linkUrl = downloadLink.getAttribute('href');

      this.DataLayerHelper.pushEvent('navClick', {
        linkText,
        linkUrl,
        uiLocation: 'universal footer',
      });
    });
  }
};


DataLayerFooter.prototype._trackFooterMobileDownloadLinks = function () {
  const downloadLinks = document.querySelectorAll('.zdcm-module-footer-nav__getApp a.link-app');

  if (downloadLinks.length > 0) {
    downloadLinks.forEach(link => {
      link.addEventListener('click', () => {
        const linkText = link.querySelector('.zdcm-module-footer-nav-downloadText')?.textContent.trim() || 'Download App';
        const linkUrl = link.getAttribute('href');

        this.DataLayerHelper.pushEvent('navClick', {
          linkText,
          linkUrl,
          uiLocation: 'universal footer - mobile',
        });
      });
    });
  }
}

DataLayerFooter.prototype._trackMobileCurrencyLanguageDropdowns = function () {
  // Helper to push events consistently
  const pushDL = (linkText) => {
    this.DataLayerHelper.pushEvent('linkClick', {
      linkText,
      uiLocation: 'universal footer - mobile',
    });
  };

  // --- LANGUAGE DROPDOWN ---
  const languageContainer = document.querySelector('#js-language-mobile-content');
  const languageBtn = this.footer.querySelector('[data-template="js-language-mobile-content"]');
  if (languageBtn && languageContainer) {
    let langExpanded = false;

    languageBtn.addEventListener('click', () => {
      langExpanded = !langExpanded;
      pushDL(`language - ${langExpanded ? 'expand' : 'collapse'}`);
    });

    const langLinks = languageContainer.querySelectorAll('.zdcm-module-footer-dropdown__link');
    langLinks.forEach(link => {
      if (!link.hasAttribute('data-dl-bound')) {
        link.setAttribute('data-dl-bound', 'true');
        link.addEventListener('click', () => {
          const label = link.textContent.trim().toLowerCase();
          pushDL(`language - ${label}`);
          langExpanded = false;
          pushDL(`language - collapse`);
        });
      }
    });
  }

  // --- CURRENCY DROPDOWN ---
  const currencyContainer = document.querySelector('#js-currency-mobile-content');
  const currencyBtn = this.footer.querySelector('[data-template="js-currency-mobile-content"]');
  if (currencyBtn && currencyContainer) {
    let curExpanded = false;

    currencyBtn.addEventListener('click', () => {
      curExpanded = !curExpanded;
      pushDL(`currency - ${curExpanded ? 'expand' : 'collapse'}`);
    });

    const curButtons = currencyContainer.querySelectorAll('.zdcm-module-footer-dropdown__link');
    curButtons.forEach(button => {
      if (!button.hasAttribute('data-dl-bound')) {
        button.setAttribute('data-dl-bound', 'true');
        button.addEventListener('click', () => {
          const label = button.textContent.trim().toLowerCase();
          pushDL(`currency - ${label}`);
          curExpanded = false;
          pushDL(`currency - collapse`);
        });
      }
    });
  }
}

DataLayerFooter.prototype._trackMobilePrimaryDropdownToggles = function () {
  function waitForFooterLinks(selector, callback) {
    const interval = setInterval(() => {
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        clearInterval(interval);
        callback(elements);
      }
    }, 100); // check every 100ms
  }

  waitForFooterLinks(".zdcm-module-footer-top__primary .zdcm-module-footer-nav section > a", (links) => {
    links.forEach(link => {
      link.addEventListener('click', function (event) {
        var linkText = event.currentTarget.innerText || event.target.innerText || '';
        if (linkText) {
          var textContent = ([...event.currentTarget.childNodes]
            .filter(node => node.nodeType === Node.TEXT_NODE)
            .map(node => node.textContent.trim())
            .join(" ")).trim()?.toLowerCase()
          linkText = textContent ? textContent : linkText.toLowerCase();
        }
        if (event.currentTarget.classList.contains('active') == true) {
          linkText = linkText + " - expand"
        } else {
          linkText = linkText + " - collapse"
        }
        window.dataLayer = window.dataLayer || [];
        if (window.innerWidth <= 1024) {
          window.dataLayer.push({
            event: 'linkClick',
            linkText: linkText,
            uiLocation: 'universal footer - mobile'
          });
        }
      });
    });
  });
}
export { DataLayerFooter }
