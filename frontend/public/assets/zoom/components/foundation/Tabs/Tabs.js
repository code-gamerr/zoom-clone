import { DataLayerTab } from '../../../js/utilities/datalayer/data-layer-tab.js'

class Tabs {
  constructor(el) {
    this.el = el

    this.domMap = {
      $tabs: el.querySelectorAll('.fdn-tabs__tab:not([disabled])'),
      $tabPanels: el.querySelectorAll('.fdn-tabs__tabpanel'),
      initialActiveTabs: el.querySelectorAll('.nav-link.active'),
      $innerTabs: el.querySelectorAll('.nested-product-tab-wrapper__inner-nav .nav-link'),
      indicators: el.querySelectorAll('.nav-tabs__indicator--horizontal')
    }

    this.addListeners()
    this.DataLayerTab = new DataLayerTab()
    this.initNestedTabsIndicator()
    this.handleResize = this.debounce(this.handleResize.bind(this), 200)
    window.addEventListener('resize', this.handleResize)
    this.updateIndicatorWidth = this.updateIndicatorWidth.bind(this)
    window.addEventListener('resize', this.updateIndicatorWidth)
    this.updateIndicatorWidth()

    requestAnimationFrame(() => {
      const defaultTab = this.el.querySelector('.fdn-tabs__tab[aria-selected="true"]') || this.domMap.initialActiveTabs[0]
      if (defaultTab) {
        this.scrollToSection(defaultTab)
      }
    })
  }

  addListeners() {
    const { $tabs, $innerTabs } = this.domMap
    $tabs.forEach((tab) =>
      tab.addEventListener('click', this.handleTabClick.bind(this))
    )
    $innerTabs.forEach((innerTab) =>
      innerTab.addEventListener('click', this.handleInnerTabClick.bind(this))
    )
  }

  handleTabClick(e) {
    const { $tabs, $tabPanels } = this.domMap
    const $tab = e.currentTarget
    const tabPanelId = $tab.getAttribute('aria-controls')
    const $tabPanel = this.el.querySelector(`#${tabPanelId}`)

    $tabs.forEach((tab) => tab.setAttribute('aria-selected', false))
    $tab.setAttribute('aria-selected', true)
    $tab.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })

    $tabPanels.forEach((panel) => {
      panel.classList.remove('show', 'active')
      panel.hidden = true
    })
    
    this.scrollToSection($tab)

    $tabPanel.classList.add('show', 'active')
    $tabPanel.hidden = false

    const video = $tabPanel.querySelector('div[data-cmp-is="autosized-video"]')
    if (video) {
      this.initInlineVideo(video)
    }

    const lottieWrapper = $tabPanel.querySelector('.lottie-animation-wrapper')
    if (lottieWrapper) {
      lottieWrapper.classList.remove('active')
      void lottieWrapper.offsetWidth
      lottieWrapper.classList.add('active')
    }

    const mainIndicator = this.el.querySelector('.nav-tabs__indicator--horizontal')
    if (mainIndicator) {
      this.updateIndicator($tab, 'horizontal', mainIndicator)
    }
  }

  initInlineVideo(video) {
    if (!video) return
    const videoPlayer = video.querySelector('video')
    const pauseBtn = video.querySelector('.fdn-autoVideo__video-control--pause')
    const playBtn = video.querySelector('.fdn-autoVideo__video-control--play')
    const restartBtn = video.querySelector('.fdn-autoVideo__video-control--restart')

    restartBtn.hidden = true
    videoPlayer.currentTime = 0
    videoPlayer.play()
    playBtn.hidden = true
    pauseBtn.hidden = false
  }

  initNestedTabsIndicator() {
    const { initialActiveTabs, indicators } = this.domMap
    if (indicators.length > 0 && initialActiveTabs.length > 0) {
      const indicator = indicators[0]
      const activeTab = initialActiveTabs[0]
      this.updateIndicator(activeTab, 'horizontal', indicator)
    }
  }

  updateIndicator(tab, orientation, indicator) {
    const context = tab.closest('.nested-product-tab-wrapper__inner-nav') || this.el
    const targetIndicator = indicator || context.querySelector(`.nav-tabs__indicator--${orientation}`)

    if (targetIndicator && tab) {
      if (orientation === 'horizontal') {
        const { offsetLeft, offsetWidth } = tab
        targetIndicator.style.left = `${offsetLeft}px`
        targetIndicator.style.width = `${offsetWidth}px`
      }
    }
  }

  handleInnerTabClick(event) {
    event.preventDefault()
    const currentTab = event.currentTarget
    const tabContainer = currentTab.closest('.nested-product-tab-wrapper__inner-nav')

    tabContainer.querySelectorAll('.nav-link').forEach((tab) => {
      tab.classList.remove('active', 'first-active')
      tab.setAttribute('aria-selected', 'false')
    })

    currentTab.classList.add('active')
    currentTab.setAttribute('aria-selected', 'true')

    const indicator = tabContainer.querySelector('.nav-tabs__indicator--horizontal')
    this.updateIndicator(currentTab, 'horizontal', indicator)

    this.scrollToSection(currentTab)

    const nestedTabPanelId = currentTab.getAttribute('data-target')
    const nestedTabPanel = this.el.querySelector(nestedTabPanelId)

    if (nestedTabPanel) {
      this.el.querySelectorAll('.fdn-tabs__tabpanel').forEach((pane) => {
        pane.classList.remove('show', 'active')
        pane.hidden = true
      })

      nestedTabPanel.classList.add('show', 'active')
      nestedTabPanel.hidden = false

      const lottieWrapper = nestedTabPanel.querySelector('.lottie-animation-wrapper')
      if (lottieWrapper) {
        lottieWrapper.classList.remove('active')
        void lottieWrapper.offsetWidth
        lottieWrapper.classList.add('active')
      }

      const lottieJsonEls = nestedTabPanel.querySelectorAll('.lottie-animation-json')
      lottieJsonEls.forEach(lottieJsonEl => {
        if (lottieJsonEl.LottieInstance) {
          lottieJsonEl.LottieInstance.goToAndPlay(0, true)
        }
      })
    }
  }

  scrollToSection(currentTab) {
    const container = currentTab.parentElement
    const containerRect = container.getBoundingClientRect()
    const tabRect = currentTab.getBoundingClientRect()
    const offset = currentTab.offsetLeft - ((containerRect.width - tabRect.width) / 2)
    container.scrollTo({ left: offset, behavior: 'smooth' })
  }
  
  

  updateIndicatorWidth() {
    const activeTab = this.el.querySelector('.fdn-tabs__tab[aria-selected="true"]')
    const indicator = this.el.querySelector('.nav-tabs__indicator--horizontal')

    if (activeTab && indicator) {
      requestAnimationFrame(() => {
        let tabWidth = activeTab.getBoundingClientRect().width
        if (tabWidth === 0) {
          setTimeout(() => {
            tabWidth = activeTab.getBoundingClientRect().width
            if (tabWidth > 0) {
              indicator.style.width = `${tabWidth}px`
              indicator.style.left = `${activeTab.getBoundingClientRect().left}px`
            }
          }, 100)
        } else {
          indicator.style.width = `${tabWidth}px`
          indicator.style.left = `${activeTab.getBoundingClientRect().left}px`
        }
      })
    }
  }

  handleResize() {
    this.domMap.$innerTabs.forEach((tab) => {
      if (tab.classList.contains('active')) {
        this.updateIndicator(tab, 'horizontal')
        this.scrollToSection(tab)
      }
    })
  }
  

  debounce(func, wait) {
    let timeout
    const context = this
    return function (...args) {
      clearTimeout(timeout)
      timeout = setTimeout(() => func.apply(context, args), wait)
    }
  }
}

export default Tabs
