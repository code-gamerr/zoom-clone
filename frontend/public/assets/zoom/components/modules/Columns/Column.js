class Column {
  constructor(el) {
    this.el = el
    this.maxCardCount = parseInt(this.el.getAttribute('data-cardcount')) || 0
    this.isMobileCarousel = this.el.getAttribute('data-mobile-carousel') === '1'

    // Ensure mobile carousel runs even when maxCardCount === 0
    // if (this.isMobileCarousel) {
    //   this.handleMobileCarousel()
    // }

    // ---- Add media query listener for responsive handling ----
    this.mediaQuery = window.matchMedia('(max-width: 1024px)')
    this.handleViewportChange = this.handleViewportChange.bind(this)
    this.mediaQuery.addEventListener('change', this.handleViewportChange)

    // ---- Run once on load ----
    this.handleViewportChange(this.mediaQuery)

    if (this.maxCardCount === 0) return

    this.columnElements = this.el.querySelectorAll('.column')
    this.domMap = {
      $showHideButton: this.el.querySelector('.fdn-showhide-button')
    }

    this.defaultButtonText = this.domMap.$showHideButton?.innerText || ''
    this.showHideText =
      this.domMap.$showHideButton?.getAttribute('data-showmore-text') || ''
    this.showLessText =
      this.domMap.$showHideButton?.getAttribute('data-showless-text') || ''

    this.initialize()
  }

  // ✅ Handles viewport resize dynamically
  handleViewportChange(e) {
    if (!this.isMobileCarousel) return

    if (e.matches) {
      // Screen <= 1024px → enable carousel
      if (!this.mobileCarouselInitialized) {
        this.mobileCarouselInitialized = true
        this.handleMobileCarousel()
      }
    } else {
      // Screen > 1024px → destroy carousel
      if (this.mobileCarouselInitialized) {
        this.mobileCarouselInitialized = false
        this.destroyMobileCarousel()
      }
    }
  }

  async handleMobileCarousel() {
    if (!this.isMobileCarousel) return

    this.injectSwiperMarkup()

    try {
      const { default: CustomSwiperSlider } = await import(
        '../../product-hub-components/CustomSwiperSlider/CustomSwiperSlider.js'
      )
      this.mobileCarousel = new CustomSwiperSlider(this.el)
      if (typeof this.mobileCarousel.init === 'function') {
        //this.mobileCarousel.init()
      }
    } catch (err) {
      console.error('Failed to load CustomSwiperSlider:', err)
    }
  }

  // ✅ Cleanly removes the injected slider when switching back to desktop
  destroyMobileCarousel() {
    const existing = this.el.querySelector('.custom-swiper-slider')
    if (existing) existing.remove()
    this.mobileCarousel = null
  }

  initialize() {
    if (!this.isMobileCarousel && this.maxCardCount >= 1) {
      this.initCards()
      if (this.domMap.$showHideButton) {
        this.domMap.$showHideButton.addEventListener(
          'click',
          this.showHideCards.bind(this)
        )
      }
    }
  }

  initCards() {
    this.columnElements.forEach((col, i) => {
      if (i < this.maxCardCount) {
        col.removeAttribute('hidden')
      } else {
        col.setAttribute('hidden', '')
      }
    })
  }

  showHideCards() {
    this.columnElements.forEach((col, i) => {
      const isHidden = col.hasAttribute('hidden')
      if (i < this.maxCardCount) {
        col.removeAttribute('hidden')
      } else {
        if (isHidden) col.removeAttribute('hidden')
        else col.setAttribute('hidden', '')
      }
    })
    this.toggleButtonText()
  }

  injectSwiperMarkup() {
    if (this.el.querySelector('.custom-swiper-slider')) return

    const wrapper = this.el.querySelector('.wrapper')
    const columns = wrapper ? wrapper.querySelectorAll('.column.column-1') : []

    const sliderContainer = document.createElement('div')
    sliderContainer.className = 'custom-swiper-slider custom-swiper-slider--no-hover'
    //sliderContainer.setAttribute('data-cmp-is', 'custom-swiper-slider')

    const containerInner = document.createElement('div')
    containerInner.className = 'custom-swiper-slider__container'

    const viewport = document.createElement('div')
    viewport.className = 'custom-swiper-slider__viewport'

    const sliderWrapper = document.createElement('div')
    sliderWrapper.className = 'custom-swiper-slider__wrapper'
    sliderWrapper.id = 'sliderWrapper'

    viewport.appendChild(sliderWrapper)

    // --- Navigation wrapper ---
    const navWrapper = document.createElement('div')
    navWrapper.className = 'custom-swiper-slider__navigation-wrapper'

    const prevBtn = document.createElement('button')
    prevBtn.type = 'button'
    prevBtn.className =
      'custom-swiper-slider__button custom-swiper-slider__button--prev'
    prevBtn.id = 'prevBtn'
    prevBtn.setAttribute('aria-label', 'Previous slide')

    const dotsContainer = document.createElement('div')
    dotsContainer.className = 'custom-swiper-slider__dots'
    dotsContainer.id = 'dotsContainer'

    const nextBtn = document.createElement('button')
    nextBtn.type = 'button'
    nextBtn.className =
      'custom-swiper-slider__button custom-swiper-slider__button--next'
    nextBtn.id = 'nextBtn'
    nextBtn.setAttribute('aria-label', 'Next slide')

    navWrapper.appendChild(prevBtn)
    navWrapper.appendChild(dotsContainer)
    navWrapper.appendChild(nextBtn)

    // Append viewport and navigation to container
    containerInner.appendChild(viewport)
    containerInner.appendChild(navWrapper)
    sliderContainer.appendChild(containerInner)

    // Loop and copy columns into slides
    columns.forEach((column) => {
      const slide = document.createElement('div')
      slide.className = 'custom-swiper-slider__slide'

      const slideContent = document.createElement('div')
      slideContent.className = 'custom-swiper-slider__slide-content'

      // Copy column content
      slideContent.innerHTML = column.innerHTML

      // ✅ Inject arrow circle inside .fdn-image-card__main-container
      const imageContainer = slideContent.querySelector(
        '.fdn-image-card__main-container'
      )
      if (imageContainer) {
        const arrowDiv = document.createElement('div')
        arrowDiv.className = 'fdn-arrow-circle'
        arrowDiv.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="11" height="10" viewBox="0 0 11 10" fill="none">
        <path d="M2.64062 7.76074L7.96853 2.43284" stroke="#181819" stroke-width="1.02046" stroke-linecap="round" stroke-linejoin="round"></path>
        <path d="M3.70312 2.43066H7.96545V6.69298" stroke="#181819" stroke-width="1.02046" stroke-linecap="round" stroke-linejoin="round"></path>
      </svg>
    `
        // Append arrow inside the image container
        imageContainer.appendChild(arrowDiv)
      }

      slide.appendChild(slideContent)
      sliderWrapper.appendChild(slide)
    })

    this.el.insertAdjacentElement('afterbegin', sliderContainer)
  }

  toggleButtonText() {
    const currentText = this.domMap.$showHideButton?.innerText || ''
    if (this.domMap.$showHideButton) {
      this.domMap.$showHideButton.innerText =
        currentText === this.showHideText
          ? this.showLessText
          : this.showHideText || this.defaultButtonText
    }
  }
}

export default Column
