import { checkUiLocation } from './common-ui-location-mapping.js'

function DataLayerTab() {
  this.horizontalTabUiLocation = 'Horizontal Tab'
  this.pillTabUiLocation = 'Tabbed Pill'
  this.tabbedCarouselUiLocation = 'Tabbed Carousel'
  this.horizontalTabClickButton = document.querySelectorAll('.fdn-tabs__tab')
  this.pillTabClickButton = document.querySelectorAll('.fdn-tabbed-pills__pill')
  this.carouselTabClickButton = document.querySelectorAll('.tabbed-carousel__tab')
}

DataLayerTab.prototype._init = function () {
  this._TabClick()
}

DataLayerTab.prototype._TabClick = function () {
  this._horizontalTabClick(this.horizontalTabClickButton, this.horizontalTabUiLocation)
  this._pillTabClick(this.pillTabClickButton, this.pillTabUiLocation)
  this._carouselTabClick(this.carouselTabClickButton, this.tabbedCarouselUiLocation)
  this._linkClickTabTracking()
}

DataLayerTab.prototype._horizontalTabClick = function (tabs, horizontalTabUiLocation) {
  if (tabs) {
    tabs.forEach(button => {
      button.addEventListener('click', (e) => {
        let tabContainer = e.target.closest('.fdn-tabs.fdn-tabs--product')
        if (tabContainer != null) {
          let horizontalTabTitle = tabContainer?.querySelector('.fdn-tabs__headline')?.textContent?.trim() || ''
          let targetButton = e.target.closest('.fdn-tabs__tab')
          let tabTextValue = targetButton.querySelector('.fdn-tabs__title')?.textContent.trim() || ''
          let linkText = horizontalTabTitle ? `${horizontalTabTitle} - ${tabTextValue}` : tabTextValue

          let eventData = {
            event: 'contentClick',
            linkText: linkText,
            uiLocation: horizontalTabUiLocation
          }

          window.dataLayer.push(eventData)
        }
      })
    })
  }
}

DataLayerTab.prototype._pillTabClick = function (tabs, pillTabUiLocation) {
  if (tabs) {
    tabs.forEach(button => {
      button.addEventListener('click', (e) => {
        let tabContainer = e.target.closest('.fdn-tabbed-pills__content')
        let pillTabTitle = tabContainer?.querySelector('.fdn-tabbed-pills__title')?.textContent?.trim() || ''
        let tabTextValue = Array.from(e.target.childNodes)
          .filter(node => node.nodeType === Node.TEXT_NODE || (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains('visually-hidden')))
          .map(node => node.textContent.trim())
          .join(' ').trim() || ''

        let linkText = pillTabTitle ? `${pillTabTitle} - ${tabTextValue}` : tabTextValue

        let eventData = {
          event: 'contentClick',
          linkText: linkText,
          uiLocation: pillTabUiLocation
        }
         window.dataLayer.push(eventData)
      })
    })
  }
}

DataLayerTab.prototype._carouselTabClick = function (tabs, tabbedCarouselUiLocation) {
  if (tabs) {
    tabs.forEach(button => {
      button.addEventListener('click', (e) => {
        let tabContainer = e.target.closest('.wrapper')
        let carouselTabTitle = tabContainer?.querySelector('.module-columns-title')?.textContent?.trim() || ''
        let tabTextValue = Array.from(e.target.childNodes)
          .filter(node => node.nodeType === Node.TEXT_NODE || (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains('tabbed-carousel__tab-description')))
          .map(node => node.textContent.trim())
          .join(' ').trim() || ''

        let linkText = carouselTabTitle ? `${carouselTabTitle} - ${tabTextValue}` : tabTextValue

        let eventData = {
          event: 'contentClick',
          linkText: linkText,
          uiLocation: tabbedCarouselUiLocation
        }
        
        window.dataLayer.push(eventData)
      })
    })
  }
}

DataLayerTab.prototype._linkClickTabTracking = function () {
  document.addEventListener('click', (e) => {
    const featureTab = e.target.closest('.fdn-zdcm-feature-accordion__tab')
    const gridCard = e.target.closest('.grid-card')
    const target = featureTab || gridCard

    if (!target) return

    const linkText = featureTab
      ? (featureTab.querySelector('.fdn-zdcm-feature-accordion__tab-title')?.textContent?.trim().toLowerCase() || '')
      : (gridCard.getAttribute('data-id') || gridCard.querySelector('img')?.alt || '').trim().toLowerCase()

    const parentUiLocation = checkUiLocation(target)
    const wrapper = target.closest('.module-columns') || target.closest('.wrapper')

    window.dataLayer = window.dataLayer || []
    window.dataLayer.push({
      event: 'linkClick',
      linkText,
      linkUrl: undefined,
      uiLocation: parentUiLocation ? parentUiLocation + ' - tab' : 'tab',
      contentTitle: wrapper?.querySelector('.module-columns-title')?.textContent?.trim().toLowerCase() || ''
    })
  })
}

export { DataLayerTab }
