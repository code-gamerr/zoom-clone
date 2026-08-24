class CustomerStoriesExpandedCardsHover {
  constructor(el) {
    this.el = el
    this.domMap = {
      $swiper: el,
      $slides: el.querySelectorAll('.swiper-slide'),
      $nextBtn: el.querySelector('.swiper-button-next'),
      $prevBtn: el.querySelector('.swiper-button-prev')
    }

    if (!this.domMap.$slides.length) {
      return
    }

    this.activeIndex = 0
    this.swiper = null
    this.isTransitioning = false
    this.hoverTimeout = null
    this.isHovering = false
    this.isMobile = false

    this.config = {
      collapsedWidth: 112, // Fixed width for collapsed cards
      spacing: 16,
      transitionDuration: 800,
      transitionEasing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      hoverDelay: 200
    }

    this.init()
  }

  init() {
    try {
      this.checkDevice()
      this.initSwiper()
      this.initInteractionHandlers()
      this.initCustomNavigation()
      this.initKeyboardNavigation()
      this.initResizeObserver()
      this.updateThumbnailImagePosition()
    } catch (error) {}
  }

  updateThumbnailImagePosition() {
    // Loop through each slide element
    this.domMap.$slides.forEach((slide) => {
      // Get the data-image-position value
      const position = slide.getAttribute('data-image-position')

      // Find the image inside this slide
      const img = slide.querySelector(
        'img.zdcm-cs-expanded-card__background-image'
      )

      // If both exist and position has a value, apply it
      if (img && position) {
        img.style.objectPosition = position
      }
    })
  }

  checkDevice() {
    this.isMobile = window.innerWidth <= 1024
  }

  initSwiper() {
    const { $swiper, $nextBtn, $prevBtn } = this.domMap

    this.swiper = new Swiper($swiper, {
      slidesPerView: 'auto',
      spaceBetween: 0,
      centeredSlides: false,
      watchSlidesProgress: true,
      allowTouchMove: true,
      navigation: {
        nextEl: $nextBtn,
        prevEl: $prevBtn,
        disabledClass: 'swiper-button-disabled'
      },
      on: {
        init: (swiper) => {
          this.setEqualWidths()
          requestAnimationFrame(() => {
            this.expandSlide(0)
          })
        },
        transitionEnd: (swiper) => {
          this.isTransitioning = false
        },
        transitionStart: (swiper) => {
          this.isTransitioning = true
        }
      }
    })
  }

  initInteractionHandlers() {
    const { $slides } = this.domMap

    $slides.forEach((slide, index) => {
      slide.addEventListener('mouseenter', () => {
        if (this.isMobile) return

        const isExpanded = slide.classList.contains('expanded')

        if (!isExpanded) {
          if (this.hoverTimeout) {
            clearTimeout(this.hoverTimeout)
          }

          this.hoverTimeout = setTimeout(() => {
            this.expandSlide(index)
          }, this.config.hoverDelay)
        }

        this.isHovering = true
      })

      slide.addEventListener('mouseleave', () => {
        if (this.isMobile) return

        if (this.hoverTimeout) {
          clearTimeout(this.hoverTimeout)
          this.hoverTimeout = null
        }

        this.isHovering = false
      })

      slide.addEventListener('click', () => {
        if (this.isMobile) {
          this.expandSlide(index)
        }
      })

      slide.addEventListener('touchstart', () => {
        this.expandSlide(index)
      })
    })
  }

  initCustomNavigation() {
    const prevBtn = document.getElementById('customPrev')
    const nextBtn = document.getElementById('customNext')

    if (prevBtn && nextBtn) {
      this.customNavHandlers = {
        prev: () => this.navigatePrev(),
        next: () => this.navigateNext()
      }

      prevBtn.addEventListener('click', this.customNavHandlers.prev)
      nextBtn.addEventListener('click', this.customNavHandlers.next)

      this.updateNavButtons()
    }
  }

  initKeyboardNavigation() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        this.navigatePrev()
      } else if (e.key === 'ArrowRight') {
        this.navigateNext()
      }
    })
  }

  initResizeObserver() {
    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(() => {
        this.handleResize()
      })
      this.resizeObserver.observe(this.el)
    } else {
      window.addEventListener('resize', this.handleResize.bind(this))
    }
  }

  handleResize = debounce(() => {
    this.checkDevice()
    this.updateSlideWidths()
  }, 150)

  navigatePrev() {
    if (this.isTransitioning) return

    const { $slides } = this.domMap
    const slideCount = $slides.length

    if (slideCount === 0) return

    const targetIndex = (this.activeIndex - 1 + slideCount) % slideCount
    this.expandSlide(targetIndex)
    this.swiper?.slideTo(targetIndex)
  }

  navigateNext() {
    if (this.isTransitioning) return

    const { $slides } = this.domMap
    const slideCount = $slides.length

    if (slideCount === 0) return

    const targetIndex = (this.activeIndex + 1) % slideCount
    this.expandSlide(targetIndex)
    this.swiper?.slideTo(targetIndex)
  }

  updateNavButtons() {
    const prevBtn = document.getElementById('customPrev')
    const nextBtn = document.getElementById('customNext')

    if (!prevBtn || !nextBtn) return
  }

  calculateDimensions() {
    const { $slides } = this.domMap
    const slideCount = $slides.length
    const containerWidth = this.el.offsetWidth
    const totalSpacing = this.config.spacing * (slideCount - 1)

    return {
      slideCount,
      containerWidth,
      totalSpacing
    }
  }

  setEqualWidths() {
    const { $slides } = this.domMap
    const { containerWidth, slideCount, totalSpacing } =
      this.calculateDimensions()

    if (slideCount === 0) return

    const availableWidth = containerWidth - totalSpacing
    const slideWidth = availableWidth / slideCount

    $slides.forEach((slide) => {
      slide.style.width = `${slideWidth}px`
      slide.style.transition = `width ${this.config.transitionDuration}ms ${this.config.transitionEasing}`
    })
  }

  expandSlide(hoveredIndex) {
    if (this.isTransitioning) return

    const { $slides } = this.domMap
    const { containerWidth, slideCount, totalSpacing } =
      this.calculateDimensions()

    if (slideCount === 0 || hoveredIndex < 0 || hoveredIndex >= slideCount)
      return

    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout)
      this.hoverTimeout = null
    }

    // Calculate expanded width based on fixed collapsed width
    const totalCollapsedWidth = this.config.collapsedWidth * (slideCount - 1)
    const expandedWidth = containerWidth - totalCollapsedWidth - totalSpacing

    $slides.forEach((slide, index) => {
      // Ensure Safari uses hardware acceleration
      slide.style.transform = 'translateZ(0)'
      slide.style.webkitTransform = 'translateZ(0)'

      // Set consistent transitions
      slide.style.transition = `width ${this.config.transitionDuration}ms ${this.config.transitionEasing}, transform ${this.config.transitionDuration}ms ${this.config.transitionEasing}`
      slide.style.webkitTransition = `width ${this.config.transitionDuration}ms ${this.config.transitionEasing}, -webkit-transform ${this.config.transitionDuration}ms ${this.config.transitionEasing}`

      if (index === hoveredIndex) {
        slide.style.width = `${expandedWidth}px`
        slide.classList.add('expanded')
        slide.classList.remove('collapsed')
        slide.setAttribute('aria-expanded', 'true')
      } else {
        slide.style.width = `${this.config.collapsedWidth}px`
        slide.classList.add('collapsed')
        slide.classList.remove('expanded')
        slide.setAttribute('aria-expanded', 'false')
      }
    })

    this.activeIndex = hoveredIndex
    this.swiper?.update()
    this.updateNavButtons()

    this.el.dispatchEvent(
      new CustomEvent('slideExpanded', {
        detail: { index: hoveredIndex }
      })
    )
  }

  updateSlideWidths() {
    if (this.activeIndex !== null) {
      const tempIndex = this.activeIndex
      this.activeIndex = null
      this.expandSlide(tempIndex)
    } else {
      this.setEqualWidths()
    }
  }

  destroy() {
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout)
      this.hoverTimeout = null
    }

    if (this.customNavHandlers) {
      const prevBtn = document.getElementById('customPrev')
      const nextBtn = document.getElementById('customNext')

      if (prevBtn)
        prevBtn.removeEventListener('click', this.customNavHandlers.prev)
      if (nextBtn)
        nextBtn.removeEventListener('click', this.customNavHandlers.next)
    }

    if (this.resizeObserver) {
      this.resizeObserver.disconnect()
      this.resizeObserver = null
    }

    if (this.swiper) {
      this.swiper.destroy(true, true)
      this.swiper = null
    }

    const { $slides } = this.domMap
    $slides.forEach((slide) => {
      slide.style.width = ''
      slide.style.transition = ''
      slide.classList.remove('expanded', 'collapsed')
      slide.removeAttribute('aria-expanded')
    })

    this.el = null
    this.domMap = null
    this.activeIndex = null
  }
}

function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

export default CustomerStoriesExpandedCardsHover
