class Hero {
  constructor(el) {
    this.el = el
    this.domMap = {
      image: el.querySelector('.hero__image'),
      contentHero: el.querySelector('.hero__content'),
      $printButton: el.querySelector('.fdn-button--button-style-icon-download')
    }
    this.links = Array.from(el.querySelectorAll('.fdn-button'))
    this.classes = el.classList
    this.setImageHeight()
    this.deviceSize()
    this.setContentHeight()
    this.addListeners()
    this.handlePricingCardMove()
    this.initSliderValue()
  }

  addListeners = () => {
    window.addEventListener('resize', this.handlePricingCardMove)
    window.addEventListener('resize', this.setImageHeight)
    window.addEventListener('resize', this.deviceSize)
    window.addEventListener('resize', this.setContentHeight)
    window.addEventListener('resize', this.handleResize)
    this.handleResize()
    this.links.forEach((link) => {
      link.addEventListener('click', this.handleCtaClicks)
    })

    const scrollLinks = document.querySelectorAll('a[href^="#"]')
    scrollLinks.forEach((scrollLinks) => {
      scrollLinks.addEventListener('click', this.handleAnchorClick)
    })

    if (this.domMap.$printButton) {
      this.domMap.$printButton.addEventListener('click', function () {
        if (window && window.print) {
          window.print()
        } else {
          console.error('Printing not supported')
        }
      })
    }
  }
  setImageHeight = () => {
    if (this.domMap.image) {
      this.el.style.setProperty(
        '--image-height',
        `${this.domMap.image.clientHeight}px`
      )
    }
  }
  deviceSize = () => {
    this.el.style.setProperty('--device-width', `${this.el.clientWidth}px`)
  }
  setContentHeight = () => {
    if (this.domMap.contentHero) {
      this.el.style.setProperty(
        '--content-height',
        `${this.domMap.contentHero.clientHeight}px`
      )
    }
  }

  handleAnchorClick = (event) => {
    event.preventDefault()
    const targetId = event.target.getAttribute('href').substring(1)
    const targetSection = document.getElementById(targetId)

    if (targetSection) {
      const offset = 100
      const offsetTop =
        targetSection.getBoundingClientRect().top + window.pageYOffset - offset

      window.scrollTo({
        top: offsetTop,
        behavior: 'smooth'
      })
    }
  }

  // New Pricing API
  handlePricingCardMove = () => {
    const heroContent = this.el.querySelector('.hero__content')
    const heroContainer = this.el.querySelector('.hero__container')
    const pricingCardWrapper = this.el.querySelector(
      '.fdn-pricingcard-uni-wrapper'
    )

    if (heroContent && heroContainer && pricingCardWrapper) {
      // Get current viewport width
      const viewportWidth = window.innerWidth

      if (viewportWidth >= 768 && viewportWidth < 1220) {
        // Move the pricing card wrapper as the last element of hero__container
        if (heroContainer.lastElementChild !== pricingCardWrapper) {
          heroContainer.appendChild(pricingCardWrapper)
          // Add the class __hasPricingCard to heroContainer
          heroContainer.classList.add('__hasPricingCard')
        }
      } else {
        // Move the pricing card wrapper back inside the hero__content
        if (!heroContent.contains(pricingCardWrapper)) {
          heroContent.appendChild(pricingCardWrapper)
          // Remove the class __hasPricingCard from heroContainer
          heroContainer.classList.remove('__hasPricingCard')
        }
      }
    }
  }

  initIconBlockSwiper = () => {
    const hasSwiperClass = this.el.classList.contains(
      'hero--hub-component-image-with-swiper'
    )
    if (!hasSwiperClass) return

    const container = this.el.querySelector('.layout-3-columns')
    const wrapper = container?.querySelector('.wrapper')

    if (!container || !wrapper) return

    wrapper.classList.add('swiper-wrapper')
    Array.from(wrapper.children).forEach((col) =>
      col.classList.add('swiper-slide')
    )
    container.classList.add('swiper')

    let paginationEl = container.querySelector('.swiper-pagination')
    if (!paginationEl) {
      paginationEl = document.createElement('div')
      paginationEl.className = 'swiper-pagination'
      container.appendChild(paginationEl)
    }

    if (typeof Swiper === 'undefined') {
      console.error('Swiper is not loaded')
      return
    }

    this.swiper = new Swiper(container, {
      slidesPerView: 1.5,
      spaceBetween: 16,
      breakpoints: {
        640: {
          slidesPerView: 2.3,
          spaceBetween: 20
        }
      },
      pagination: {
        el: paginationEl,
        clickable: true
      }
    })

    this.el.classList.add('__swiperInitialized')
  }

  initSliderValue = () => {
    const slider = this.el.querySelector('.ai-impact-results_slider-input')
    const displaySpan = this.el.querySelector(
      '.ai-impact-results_slider-header span'
    )

    if (!slider || !displaySpan) {
      return
    }

    const updateSliderBackground = () => {
      const val = slider.value || slider.getAttribute('value')
      const min = slider.getAttribute('min')
      const max = slider.getAttribute('max')
      const pct = ((val - min) / (max - min)) * 100
      slider.style.background = `linear-gradient(to right, #00FF8E ${pct}%, #E0E0E6 ${pct}%)`
    }

    const updateValue = () => {
      displaySpan.textContent = slider.value + '%'
      updateSliderBackground()
    }

    updateValue()
    slider.addEventListener('input', updateValue)
    slider.addEventListener('change', updateValue)
  }

  destroySwiper = () => {
    if (this.swiper) {
      this.swiper.destroy(true, true)
      this.swiper = null

      const wrapper = this.el.querySelector('.layout-3-columns > .wrapper')
      const container = this.el.querySelector('.layout-3-columns')

      if (wrapper) {
        wrapper.classList.remove('swiper-wrapper')
        Array.from(wrapper.children).forEach((col) =>
          col.classList.remove('swiper-slide')
        )
      }

      if (container) {
        container.classList.remove('swiper')
        const pagination = container.querySelector('.swiper-pagination')
        if (pagination) pagination.remove()
      }

      this.el.classList.remove('__swiperInitialized')
    }
  }

  handleResize = () => {
    const isMobile = window.innerWidth <= 767

    if (isMobile && !this.swiper) {
      this.initIconBlockSwiper()
    } else if (!isMobile && this.swiper) {
      this.destroySwiper()
    }
  }
}

export default Hero
