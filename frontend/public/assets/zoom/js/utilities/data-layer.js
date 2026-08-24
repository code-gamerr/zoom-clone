import { DataLayerSearch } from './datalayer/data-layer-search.js'
import { DataLayerTab } from './datalayer/data-layer-tab.js'
import { DataLayerCta } from './datalayer/data-layer-cta.js'
import { DataLayerFilter } from './datalayer/data-layer-filter.js'
import { DataLayerBlog } from './datalayer/data-layer-blog.js'
import { DataLayerSmbRoiCalculator } from './datalayer/data-layer-smb-roi.js'
import { DataLayerNavigation } from './datalayer/data-layer-navigation.js'
import { DataLayerNavigationVfive } from './datalayer/data-layer-navigation-vfive.js'
import { DataLayerFooter } from './datalayer/data-layer-footer.js'
import { DataLayerProductNavMenu } from './datalayer/data-layer-product-nav.js'
import { DataLayerAiImpactCalculator } from './datalayer/data-layer-ai-impact-calc.js'
import { DataLayerAdditionalComponent } from './datalayer/data-layer-additional-component.js'
import { DataLayerZoomForNonProfit } from './datalayer/data-layer-non-profit.js'
import { DataLayerNavigationWorkplace } from './datalayer/data-layer-navigation-workplace.js'


function DataLayerTracking() {
  this.footerUiLocation = 'Footer Nav'
  this.headerUiLocation = 'Universal Nav'
  this.bodyUiLocation = 'Body Content'
  this.DataLayerAiImpact = new DataLayerAiImpactCalculator()
  this.dataLayerSearch = new DataLayerSearch()
  this.dataLayerTab = new DataLayerTab()
  this.dataLayerCta = new DataLayerCta()
  this.dataLayerFilter = new DataLayerFilter()
  this.DataLayerBlog = new DataLayerBlog()
  this.dataLayerSmbRoi = new DataLayerSmbRoiCalculator();
  this.DataLayerNavigation = new DataLayerNavigation();
  this.DataLayerProductNavMenu = new DataLayerProductNavMenu()
  this.DataLayerNavigationVfive = new DataLayerNavigationVfive();
  this.DataLayerFooter = new DataLayerFooter()
  this.DataLayerAdditionalComponent = new DataLayerAdditionalComponent()
  this.DataLayerZoomForNonProfit = new DataLayerZoomForNonProfit()
  this.DataLayerNavigationWorkplace = new DataLayerNavigationWorkplace()
}
DataLayerTracking.prototype._init = function () {
  this.dataLayerSearch._init()
  var hubPageSelector = document.querySelector(".zdcm-hub-navigation")
  this.isNewNavigation = document.querySelector("[data-cmp-is='navigation-workplace']")
  if (hubPageSelector && !isNewNavigation) {
    window.extraPageLoadFields = window.extraPageLoadFields || {};
    window.extraPageLoadFields = {
      ...window.extraPageLoadFields,
      experimentVariant: "global nav july 2025",
      pageVersion: "product hub july 2025"
    };
  }

  if (this.isNewNavigation) {
    window.extraPageLoadFields = window.extraPageLoadFields || {};
    window.extraPageLoadFields = {
      ...window.extraPageLoadFields,
      experimentVariant: "global nav march 2026",
    };
    this.DataLayerNavigationWorkplace._init()
  }
  else {
    this._phoneNumberClick()
    this.DataLayerNavigation._init()
  }
  this.DataLayerAiImpact._init()
  this.DataLayerNavigationVfive._init()
  this.dataLayerTab._init()
  this.dataLayerCta._init()
  this.dataLayerFilter._init()
  this.DataLayerBlog._init()
  this.dataLayerSmbRoi._init()
  this.DataLayerProductNavMenu._init()
  this.DataLayerFooter._init()
  this.DataLayerAdditionalComponent._init()
  this.DataLayerZoomForNonProfit._init()
}
DataLayerTracking.prototype._phoneNumberClick = function () {
  try {
    document.querySelectorAll('a[href^="tel:"]').forEach(link => {
      let trackingLocation = this.bodyUiLocation
      if ((link.closest("footer")) && (link.closest("footer") != null)) {
        trackingLocation = this.footerUiLocation
      } else if ((link.closest("header")) && (link.closest("header") != null)) {
        trackingLocation = this.headerUiLocation
      }
      link.addEventListener("click", function (e) {
        let eventData = {
          event: 'phoneClick',
          linkUrl: e?.target?.href || "",
          linkText: e?.target?.innerText.split('\n')[0].trim() || "",
          uiLocation: trackingLocation
        }
        window.dataLayer.push(eventData)
      })
    }, this)
  }
  catch (e) { }
}

export { DataLayerTracking }
