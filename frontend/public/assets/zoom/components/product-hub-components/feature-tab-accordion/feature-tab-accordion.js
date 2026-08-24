import { AccordionWidget } from '../../../js/utilities/accordion.js'

class FeatureTabAccordion {
  constructor(el) {
    this.el = el
    this.tabs = Array.from(
      el.querySelectorAll('.fdn-zdcm-feature-accordion__tab')
    )
    this.tabPanels = el.querySelectorAll('.fdn-tabs__tabpanel')
    this.accordionWidget = null
    this.intersectionObserver = null
    this.autoSwitchInterval = null
    this.currentTabIndex = Math.max(
      0,
      this.tabs.findIndex((tab) =>
        tab.classList.contains('fdn-zdcm-feature-accordion__tab-active')
      )
    )
    this.currentAccordionIndex = 0
    this.isPaused = false
    this.userInteracted = false
    const durationAttr = this.el.getAttribute('data-auto-switch-duration')
    this.AUTO_SWITCH_DURATION = parseInt(durationAttr, 10) || 6000

    this.el.style.setProperty(
      '--auto-switch-duration',
      `${this.AUTO_SWITCH_DURATION / 1000}s`
    )

    this.TRANSITION_DELAY = 200
    this.preloadedImages = new Map()
    this.preloadedVideos = new Map()
    this.isIntersecting = false
    this.isDestroyed = false

    this.PLACEHOLDER_HTML = `
      <div class="fdn-autoImage">
        <div class="fdn-autoImage--container aspect-ratio-4-3">
          <img fetchpriority="auto" style="display: none;" />
        </div>
      </div>
      <div class="tab-content-two-column tab-content-two-column-video-block">
        <div class="fdn-autoVideo bg-white" data-cmp-is="autosized-video">
          <div class="fdn-autoVideo--container">
            <video class="video-horizontal" autoplay muted playsinline>
              <source src="" type="video/mp4">
            </video>
          </div>
        </div>
      </div>
    `

    this.boundClickHandler = this.handleClick.bind(this)
    this.boundIntersectionHandler = this.handleIntersection.bind(this)
    this.init()
  }

  init() {
    this.setupInitialState()
    this.accordionWidget = new AccordionWidget(this.el, { preventClose: true })
    this.createPlaceholderContent()
    this.preloadContent()
    this.bindEvents()
    this.updateContent()
    this.setupIntersectionObserver()
  }

  preloadContent() {
    this.tabPanels.forEach((panel) => {
      const accordionItems = panel.querySelectorAll(
        '.fdn-zdcm-feature-accordion__accordion-item'
      )
      accordionItems.forEach((item) => {
        const img = item.querySelector('.accordion-image img')
        if (img && img.src && !this.preloadedImages.has(img.src)) {
          const preloadImg = new Image()
          preloadImg.onload = () =>
            this.preloadedImages.set(img.src, preloadImg)
          preloadImg.src = img.src
        }

        const videoUrl = item.getAttribute('data-video-url')
        const isVideo =
          (videoUrl && videoUrl.includes('.mp4')) ||
          item.getAttribute('data-content-type') === 'video'

        if (isVideo && videoUrl && !this.preloadedVideos.has(videoUrl)) {
          const preloadVideo = document.createElement('video')
          preloadVideo.muted = true
          preloadVideo.preload = 'metadata'
          preloadVideo.src = videoUrl
          preloadVideo.onloadedmetadata = () =>
            this.preloadedVideos.set(videoUrl, preloadVideo)
        }
      })
    })
  }

  createPlaceholderContent() {
    this.tabPanels.forEach((panel) => {
      const placeholder = panel.querySelector(
        '.fdn-zdcm-feature-accordion__placeholder'
      )
      if (placeholder) {
        this.ensureImageContainer(placeholder)
        this.ensureVideoContainer(placeholder)
        if (!placeholder.style.transition) {
          placeholder.style.transition = `opacity ${
            this.TRANSITION_DELAY * 2
          }ms ease`
        }
      }
    })
  }

  ensureImageContainer(placeholder) {
    let imageContainer = placeholder.querySelector('.fdn-autoImage')
    if (!imageContainer) {
      imageContainer = document.createElement('div')
      imageContainer.className = 'fdn-autoImage'
      imageContainer.style.display = 'none'

      const imageContainerDiv = document.createElement('div')
      imageContainerDiv.className = 'fdn-autoImage--container aspect-ratio-4-3'

      const img = document.createElement('img')
      img.setAttribute('fetchpriority', 'auto')
      img.style.display = 'none'

      imageContainerDiv.appendChild(img)
      imageContainer.appendChild(imageContainerDiv)
      placeholder.appendChild(imageContainer)
    } else {
      const imageContainerDiv = imageContainer.querySelector(
        '.fdn-autoImage--container'
      )
      if (imageContainerDiv && !imageContainerDiv.querySelector('img')) {
        const img = document.createElement('img')
        img.setAttribute('fetchpriority', 'auto')
        img.style.display = 'none'
        imageContainerDiv.appendChild(img)
      }
    }
  }

  ensureVideoContainer(placeholder) {
    let videoContainer = placeholder.querySelector(
      '.tab-content-two-column-video-block'
    )
    if (!videoContainer) {
      videoContainer = document.createElement('div')
      videoContainer.className =
        'tab-content-two-column tab-content-two-column-video-block'
      videoContainer.style.display = 'none'

      const autoVideo = document.createElement('div')
      autoVideo.className = 'fdn-autoVideo bg-white'

      const autoVideoContainer = document.createElement('div')
      autoVideoContainer.className = 'fdn-autoVideo--container'

      const video = document.createElement('video')
      video.className = 'video-horizontal'
      video.setAttribute('autoplay', '')
      video.setAttribute('muted', '')
      video.setAttribute('playsinline', '')

      const source = document.createElement('source')
      source.setAttribute('type', 'video/mp4')
      source.src = ''

      video.appendChild(source)
      video.appendChild(
        document.createTextNode('Your browser does not support the video tag.')
      )
      autoVideoContainer.appendChild(video)
      autoVideo.appendChild(autoVideoContainer)
      videoContainer.appendChild(autoVideo)
      placeholder.appendChild(videoContainer)
    }
  }

  updateContent() {
    const activePanel = this.tabPanels[this.currentTabIndex]
    if (!activePanel) return

    const accordionItems = activePanel.querySelectorAll(
      '.fdn-zdcm-feature-accordion__accordion-item'
    )
    const activeItem = accordionItems[this.currentAccordionIndex]
    if (!activeItem) return

    const placeholder = activePanel.querySelector(
      '.fdn-zdcm-feature-accordion__placeholder'
    )
    if (!placeholder) return

    const videoUrl = activeItem.getAttribute('data-video-url')
    const isVideo =
      (videoUrl && videoUrl.includes('.mp4')) ||
      activeItem.getAttribute('data-content-type') === 'video'

    this.ensureImageContainer(placeholder)
    this.ensureVideoContainer(placeholder)

    const imageContainer = placeholder.querySelector('.fdn-autoImage')
    const videoContainer = placeholder.querySelector(
      '.tab-content-two-column-video-block'
    )

    if (!imageContainer || !videoContainer) {
      console.warn('Could not create required containers')
      return
    }
    // Hide opacity for flashing effect.
    //placeholder.style.opacity = '0'

    setTimeout(() => {
      if (isVideo && videoUrl) {
        this.showVideoContent(videoContainer, imageContainer, videoUrl)
      } else {
        this.showImageContent(activeItem, imageContainer, videoContainer)
      }
      placeholder.style.opacity = '1'
    }, this.TRANSITION_DELAY)
  }

  showVideoContent(videoContainer, imageContainer, videoUrl) {
    imageContainer.style.display = 'none'
    videoContainer.style.display = 'block'

    const video = videoContainer.querySelector('video')
    const source = video.querySelector('source')

    if (source && source.src !== videoUrl) {
      source.src = videoUrl
      video.load()
    }

    video.currentTime = 0
    const playPromise = video.play()
    if (playPromise !== undefined) {
      playPromise.catch(() => console.warn('Video autoplay failed:', videoUrl))
    }
  }

  showImageContent(activeItem, imageContainer, videoContainer) {
    const video = videoContainer.querySelector('video')
    if (video) {
      video.pause()
      video.currentTime = 0
    }

    videoContainer.style.display = 'none'

    const sourceImg = activeItem.querySelector('.accordion-image img')
    const targetImg = imageContainer.querySelector('img')

    if (sourceImg && targetImg) {
      const preloadedImg = this.preloadedImages.get(sourceImg.src)
      if (preloadedImg) {
        this.copyImageAttributes(sourceImg, targetImg)
        targetImg.style.display = 'block'
        imageContainer.style.display = 'block'
      } else if (targetImg.src !== sourceImg.src) {
        const tempImg = new Image()
        tempImg.onload = () => {
          this.copyImageAttributes(sourceImg, targetImg)
          targetImg.style.display = 'block'
          imageContainer.style.display = 'block'
        }
        tempImg.onerror = () => {
          console.warn('Failed to load image:', sourceImg.src)
          imageContainer.style.display = 'none'
        }
        tempImg.src = sourceImg.src
      } else {
        targetImg.style.display = 'block'
        imageContainer.style.display = 'block'
      }
    } else {
      imageContainer.style.display = 'none'
    }
  }

  copyImageAttributes(sourceImg, targetImg) {
    const attrs = [
      'src',
      'alt',
      'title',
      'srcset',
      'className',
      'width',
      'height'
    ]
    attrs.forEach((attr) => {
      if (sourceImg[attr]) targetImg[attr] = sourceImg[attr]
    })
    // Harvested markup keeps `lazy` blur until `lazy-loaded` is set.
    targetImg.classList.remove('lazy')
    targetImg.classList.add('lazy-loaded')
    targetImg.setAttribute('data-lazy-exclude', 'true')
    targetImg.removeAttribute('loading')
    targetImg.loading = 'eager'
  }

  updateAccordionItemState(item, isActive) {
    const button = item.querySelector('.fdn-zdcm-feature-accordion__menu-item')
    const content = item.querySelector(
      '.fdn-zdcm-feature-accordion__accordion-content'
    )

    item.classList.toggle('is-active', isActive)

    if (button) {
      button.classList.toggle('is-selected', isActive)
      button.classList.toggle('is-expanded', isActive)
      button.setAttribute('aria-expanded', String(isActive))
    }

    if (content) {
      content.classList.toggle('is-open', isActive)
      content.setAttribute('aria-hidden', String(!isActive))
      content.style.height = isActive ? 'auto' : '0px'
      if (isActive) {
        content.removeAttribute('hidden')
      } else {
        content.setAttribute('hidden', '')
      }
    }

    if (isActive) {
      setTimeout(() => this.updateContent(), 50)
    }
  }

  startAutoSwitch() {
    if (
      this.isDestroyed ||
      this.isPaused ||
      this.userInteracted ||
      !this.isIntersecting
    )
      return

    this.pauseAutoSwitch()

    this.autoSwitchInterval = setInterval(() => {
      if (this.isDestroyed) {
        this.pauseAutoSwitch()
        return
      }

      if (!this.isPaused && !this.userInteracted && this.isIntersecting) {
        try {
          this.switchToNext()
        } catch (error) {
          console.warn('Error in auto-switch:', error)
          this.pauseAutoSwitch()
        }
      }
    }, this.AUTO_SWITCH_DURATION)

    setTimeout(() => {
      if (!this.isDestroyed) {
        this.updateBorderAnimation()
      }
    }, 100)
  }

  updateBorderAnimation() {
    if (
      this.isDestroyed ||
      this.isPaused ||
      this.userInteracted ||
      !this.isIntersecting
    )
      return

    const activePanel = this.tabPanels[this.currentTabIndex]
    if (!activePanel) return

    const items = activePanel.querySelectorAll(
      '.fdn-zdcm-feature-accordion__accordion-item'
    )

    try {
      items.forEach((item) => {
        if (item.classList) {
          item.classList.remove('border-animating')
        }
      })

      if (
        items[this.currentAccordionIndex] &&
        items[this.currentAccordionIndex].classList
      ) {
        items[this.currentAccordionIndex].classList.add('border-animating')
      }
    } catch (error) {
      console.warn('Error updating border animation:', error)
    }
  }

  switchToNext() {
    if (this.isDestroyed) return

    const activePanel = this.tabPanels[this.currentTabIndex]
    if (!activePanel) return

    const items = activePanel.querySelectorAll(
      '.fdn-zdcm-feature-accordion__accordion-item'
    )
    if (items.length === 0) return

    this.updateAccordionItemState(items[this.currentAccordionIndex], false)

    this.currentAccordionIndex = (this.currentAccordionIndex + 1) % items.length

    if (this.currentAccordionIndex === 0) {
      this.currentTabIndex = (this.currentTabIndex + 1) % this.tabs.length
      this.switchToTab(this.currentTabIndex)
      return
    }

    this.updateAccordionItemState(items[this.currentAccordionIndex], true)

    setTimeout(() => {
      if (!this.isDestroyed) {
        this.updateBorderAnimation()
      }
    }, 100)
  }

  switchToTab(index) {
    if (this.isDestroyed) return

    this.tabs.forEach((tab, i) => {
      const isActive = i === index
      tab.classList.toggle('fdn-zdcm-feature-accordion__tab-active', isActive)
      tab.classList.toggle(
        'fdn-zdcm-feature-accordion__tab-inactive',
        !isActive
      )
      tab.setAttribute('aria-selected', String(isActive))
      tab.setAttribute('tabindex', isActive ? '0' : '-1')
    })

    this.tabPanels.forEach((panel, i) => {
      const isActive = i === index
      panel.setAttribute('aria-hidden', String(!isActive))
      if (isActive) {
        panel.removeAttribute('hidden')
      } else {
        panel.setAttribute('hidden', '')
      }
      panel.setAttribute('tabindex', isActive ? '0' : '-1')
    })

    this.currentTabIndex = index
    this.currentAccordionIndex = 0
    this.ensureFirstAccordionOpen()

    if (this.userInteracted) {
      const activePanel = this.tabPanels[this.currentTabIndex]
      const firstItem = activePanel.querySelector(
        '.fdn-zdcm-feature-accordion__accordion-item'
      )
      if (firstItem) {
        activePanel
          .querySelectorAll('.fdn-zdcm-feature-accordion__accordion-item')
          .forEach((item) =>
            item.classList.remove('border-static', 'border-animating')
          )
        firstItem.classList.add('border-static')
      }
    } else {
      setTimeout(() => {
        if (!this.isDestroyed) {
          this.updateBorderAnimation()
        }
      }, 100)
    }
  }

  ensureFirstAccordionOpen() {
    if (this.isDestroyed) return

    const activePanel = this.tabPanels[this.currentTabIndex]
    if (!activePanel) return

    const accordionItems = activePanel.querySelectorAll(
      '.fdn-zdcm-feature-accordion__accordion-item'
    )
    accordionItems.forEach((item, index) =>
      this.updateAccordionItemState(item, index === 0)
    )
  }

  setupInitialState() {
    this.tabPanels.forEach((panel, tabIndex) => {
      const accordionItems = panel.querySelectorAll(
        '.fdn-zdcm-feature-accordion__accordion-item'
      )
      accordionItems.forEach((item, index) => {
        const shouldBeOpen = tabIndex === this.currentTabIndex && index === 0
        this.updateAccordionItemState(item, shouldBeOpen)
      })
    })
  }

  setupIntersectionObserver() {
    if (!window.IntersectionObserver) {
      this.isIntersecting = true
      this.startAutoSwitch()
      return
    }

    try {
      this.intersectionObserver = new IntersectionObserver(
        this.boundIntersectionHandler,
        {
          threshold: 0.1,
          rootMargin: '0px 0px -10% 0px'
        }
      )
      this.intersectionObserver.observe(this.el)
    } catch (error) {
      console.warn('IntersectionObserver failed, falling back:', error)
      this.isIntersecting = true
      this.startAutoSwitch()
    }
  }

  handleIntersection(entries) {
    if (this.isDestroyed) return

    try {
      entries.forEach((entry) => {
        this.isIntersecting = entry.isIntersecting

        if (entry.isIntersecting && !this.userInteracted) {
          this.isPaused = false
          setTimeout(() => {
            if (
              !this.isDestroyed &&
              this.isIntersecting &&
              !this.userInteracted
            ) {
              this.startAutoSwitch()
            }
          }, 100)
        } else {
          this.pauseAutoSwitch()
        }
      })
    } catch (error) {
      console.warn('Error in intersection handler:', error)
    }
  }

  bindEvents() {
    this.el.addEventListener('click', this.boundClickHandler)
  }

  handleClick(e) {
    if (this.isDestroyed) return
    const tab = e.target.closest('.fdn-zdcm-feature-accordion__tab')
    if (tab) {
      this.userInteracted = true
      this.stopAutoSwitch()
      this.switchToTab(this.tabs.indexOf(tab))
      return
    }

    const accordionTrigger = e.target.closest('.js-accordion-trigger')
    if (accordionTrigger) {
      this.userInteracted = true
      this.stopAutoSwitch()

      const item = accordionTrigger.closest(
        '.fdn-zdcm-feature-accordion__accordion-item'
      )
      const panel = item.closest('.fdn-tabs__tabpanel')
      const items = Array.from(
        panel.querySelectorAll('.fdn-zdcm-feature-accordion__accordion-item')
      )

      const clickedIndex = items.indexOf(item)
      this.currentAccordionIndex = clickedIndex

      // Close all other accordion items and open the clicked one
      items.forEach((accordionItem, index) => {
        this.updateAccordionItemState(accordionItem, index === clickedIndex)
        accordionItem.classList.remove('border-animating', 'border-static')
      })
      item.classList.add('border-static')
    }
  }

  pauseAutoSwitch() {
    if (this.autoSwitchInterval) {
      clearInterval(this.autoSwitchInterval)
      this.autoSwitchInterval = null
    }
  }

  stopAutoSwitch() {
    this.isPaused = true
    this.userInteracted = true
    this.pauseAutoSwitch()

    try {
      this.el
        .querySelectorAll('.fdn-zdcm-feature-accordion__accordion-item')
        .forEach((item) => {
          if (item.classList) {
            item.classList.remove('border-animating', 'border-static')
          }
        })
    } catch (error) {
      console.warn('Error clearing border animations:', error)
    }
  }

  destroy() {
    this.isDestroyed = true
    this.stopAutoSwitch()

    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect()
      this.intersectionObserver = null
    }

    this.el.removeEventListener('click', this.boundClickHandler)
    this.preloadedImages.clear()
    this.preloadedVideos.clear()

    if (
      this.accordionWidget &&
      typeof this.accordionWidget.destroy === 'function'
    ) {
      this.accordionWidget.destroy()
    }
  }
}

export default FeatureTabAccordion
