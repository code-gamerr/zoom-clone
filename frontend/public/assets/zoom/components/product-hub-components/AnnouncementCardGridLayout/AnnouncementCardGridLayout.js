class AnnouncementCardGridLayout {
  constructor(el) {
    this.el = el
    //this.maxCardCount = parseInt(this.el.getAttribute('data-cardcount')) || 0
    this.isMobileCarousel = this.el.getAttribute('data-mobile-carousel') === '1'

    // ---- Add media query listener for responsive handling ----
    this.mediaQuery = window.matchMedia('(max-width: 1024px)')
    this.handleViewportChange = this.handleViewportChange.bind(this)
    this.mediaQuery.addEventListener('change', this.handleViewportChange)

    // ---- Run once on load ----
    this.handleViewportChange(this.mediaQuery)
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
        '../CustomSwiperSlider/CustomSwiperSlider.js'
      )
      this.mobileCarousel = new CustomSwiperSlider(this.el)
    //   if (typeof this.mobileCarousel.init === 'function') {
    //     //this.mobileCarousel.init()
    //   }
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




  injectSwiperMarkup() {
    if (this.el.querySelector('.custom-swiper-slider')) return

    const wrapper = this.el
    const mobileSwiper = wrapper.querySelector('.fdn-announcement-card-swiper')
    const announcementcards = wrapper ? wrapper.querySelectorAll('.zdcm-fdn-announcement-card') : []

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

    // Loop and copy announcementcards into slides
    announcementcards.forEach((announcementcard) => {
      const slide = document.createElement('div')
      slide.className = 'custom-swiper-slider__slide'

      const slideContent = document.createElement('div')
      slideContent.className = 'custom-swiper-slider__slide-content'

      // Copy announcementcard content
      const clonedCard = announcementcard.cloneNode(true)
      slideContent.appendChild(clonedCard)


      slide.appendChild(slideContent)
      sliderWrapper.appendChild(slide)
    })
    mobileSwiper.innerHTML = ''
    mobileSwiper.appendChild(sliderContainer)
  }


}

export default AnnouncementCardGridLayout
