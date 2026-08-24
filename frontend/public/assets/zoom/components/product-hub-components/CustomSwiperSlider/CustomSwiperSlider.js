class CustomSwiperSlider {
  constructor(el) {
    this.el = el
    this.wrapper = el.querySelector('.custom-swiper-slider__wrapper')
    this.viewport = el.querySelector('.custom-swiper-slider__viewport')
    this.prevBtn = el.querySelector('.custom-swiper-slider__button--prev')
    this.nextBtn = el.querySelector('.custom-swiper-slider__button--next')
    this.dotsContainer = el.querySelector('.custom-swiper-slider__dots')
    this.navWrapper = el.querySelector('.custom-swiper-slider__navigation-wrapper')
    this.fixedSlideWidth = parseInt(this.el.getAttribute('data-slide-width')) || 0

    this.slides = Array.from(this.wrapper.children)
    this.total = this.slides.length
    this.slides.forEach((s, i) => { s.dataset.slideIndex = i })

    this.bufferCount = 0

    this.config = {
      gap: 20,
      speed: 450,
      autoDelay: 4000,
      visibleSlides: 5,
      sidePeek: 0.5,
      loopEnabled: true
    }

    this.state = {
      isAnimating: false,
      auto: null,
      current: 0
    }

    this.drag = {
      active: false,
      locked: false,
      didDrag: false,
      startX: 0,
      startY: 0,
      deltaX: 0,
      startPositions: [],
      threshold: 50
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize())
    this.heightResizeObserver = new ResizeObserver(() => this.scheduleEqualizeSlideHeights())
    this.init()
  }

  /* ---------- INIT ---------- */

  init() {
    this.createDots()
    this.bind()
    this.resizeObserver.observe(this.viewport)

    this.wrapper.querySelectorAll("img").forEach(img => {
      img.addEventListener("load", () => this.scheduleEqualizeSlideHeights(), { once: true })
      img.addEventListener("error", () => this.scheduleEqualizeSlideHeights(), { once: true })
    })

    this.setInitialPositions()
    this.observeDynamicSlideHeights()
    this.startAuto()
  }

  /* ---------- LAYOUT ---------- */

  getSlideWidth() {
    const vp = this.viewport.offsetWidth
    const w = window.innerWidth

    if (this.fixedSlideWidth) {
      const fw = this.fixedSlideWidth
      const gap = this.config.gap

      this.config.visibleSlides = Math.max(1, Math.floor((vp + gap) / (fw + gap)))

      const usedWidth = this.config.visibleSlides * fw + Math.max(0, this.config.visibleSlides - 1) * gap
      this.config.sidePeek = Math.max(0, (vp - usedWidth) / 2 / fw)

      if (this.total <= this.config.visibleSlides) {
        this.config.visibleSlides = this.total
        this.config.sidePeek = 0
        this.config.loopEnabled = false
        this.bufferCount = 0
      } else if (this.total >= this.config.visibleSlides + 3) {
        this.config.loopEnabled = true
        this.bufferCount = 2
      } else {
        this.config.loopEnabled = true
        this.config.sidePeek = 0
        this.bufferCount = 1
      }

      return fw
    }

    if (w < 536) {
      this.config.visibleSlides = 1
      this.config.sidePeek = 0.15
    } else if (w < 768) {
      this.config.visibleSlides = 1
      this.config.sidePeek = 0.5
    }else if (w <= 820 && w >= 768) {
      this.config.visibleSlides = 2
      this.config.sidePeek = 0.25
    }else if (w <= 1024) {
      this.config.visibleSlides = 3
      this.config.sidePeek = 0.25
    }else if (w >= 1024 && w <= 1550) {
      this.config.visibleSlides = 3
      this.config.sidePeek = 0.96
    }
    else {
      this.config.visibleSlides = 5
      this.config.sidePeek = 0.54
    }

    const isThreeTilesMobile =
      this.el?.id === "three-tiles" && window.innerWidth < 768

    if (this.total <= this.config.visibleSlides) {
      this.config.visibleSlides = this.total
      this.config.sidePeek = 0
      this.config.loopEnabled = false
      this.bufferCount = 0
    } else if (isThreeTilesMobile && this.total >= this.config.visibleSlides + 2) {
      this.config.loopEnabled = true
      this.bufferCount = 1
    } else if (this.total >= this.config.visibleSlides + 3) {
      this.config.loopEnabled = true
      this.bufferCount = 2
    } else {
      this.config.loopEnabled = true
      this.config.sidePeek = 0
      this.bufferCount = 1
    }

    const totalVisible =
      this.config.visibleSlides + this.config.sidePeek * 2

    return (vp - this.config.gap * (this.config.visibleSlides - 1)) / totalVisible
  }

  resetSlideOrder() {
    const sorted = Array.from(this.wrapper.children).sort((a, b) =>
      parseInt(a.dataset.slideIndex) - parseInt(b.dataset.slideIndex)
    )
    sorted.forEach(s => this.wrapper.appendChild(s))

    for (let i = 0; i < this.bufferCount; i++) {
      this.wrapper.prepend(this.wrapper.lastElementChild)
    }

    this.slides = Array.from(this.wrapper.children)
  }

  alignFirstSlideCenter() {
    if (!this.config.loopEnabled) return

    this.slides = Array.from(this.wrapper.children)
    const desiredIndex = this.bufferCount + Math.floor(this.config.visibleSlides / 2)
    const firstSlideIndex = this.slides.findIndex((slide) => parseInt(slide.dataset.slideIndex) === 0)

    if (firstSlideIndex === -1 || firstSlideIndex === desiredIndex) return

    const shift = firstSlideIndex - desiredIndex
    const stepCount = Math.abs(shift)

    for (let i = 0; i < stepCount; i++) {
      if (shift > 0) {
        this.wrapper.appendChild(this.wrapper.firstElementChild)
      } else {
        this.wrapper.prepend(this.wrapper.lastElementChild)
      }
    }

    this.slides = Array.from(this.wrapper.children)
  }

 setInitialPositions() {
  this.viewport.style.paddingLeft = "0px"
  this.viewport.style.paddingRight = "0px"

  const slideWidth = this.getSlideWidth()
  const slideW = slideWidth + this.config.gap

  this.resetSlideOrder()
  this.alignFirstSlideCenter()

  const peek = slideWidth * this.config.sidePeek
  const hasRightPeek =
    this.bufferCount === 2 ||
    (this.el?.id === "three-tiles" && window.innerWidth < 768 && this.total === 3)

  if (!this.config.loopEnabled) {
    const totalWidth = this.total * slideWidth + Math.max(0, this.total - 1) * this.config.gap
    const centerPad = Math.max(0, (this.viewport.offsetWidth - totalWidth) / 2)
    this.viewport.style.paddingLeft = centerPad + "px"
    this.viewport.style.paddingRight = centerPad + "px"
  } else if (peek > 0 && !hasRightPeek) {
    this.viewport.style.paddingLeft = (peek * 2) + "px"
    this.viewport.style.paddingRight = "0px"
  } else {
    this.viewport.style.paddingLeft = peek + "px"
    this.viewport.style.paddingRight = peek + "px"
  }

  const offset = -this.bufferCount

  this.slides.forEach((slide, i) => {
    slide.style.transition = "none"
    slide.style.width = slideWidth + "px"
    slide.style.transform = `translateX(${(i + offset) * slideW}px)`
  })

  this.equalizeSlideHeights()
  const activeSlide = this.slides[this.bufferCount + Math.floor(this.config.visibleSlides / 2)]
  this.state.current = activeSlide ? parseInt(activeSlide.dataset.slideIndex) : 0
  this.updateDots()
  this.updateCenter()
  this.updateNavVisibility()
  this.el.classList.add('custom-swiper-slider--initialized')
 }

  scheduleEqualizeSlideHeights() {
    cancelAnimationFrame(this._heightFrame)
    this._heightFrame = requestAnimationFrame(() => this.equalizeSlideHeights())
  }

  observeDynamicSlideHeights() {
    this.heightResizeObserver.disconnect()
    this.wrapper.querySelectorAll(
      '.custom-swiper-slider__slide-content, .fdn-image-card, picture, img'
    ).forEach(el => this.heightResizeObserver.observe(el))
  }

  equalizeSlideHeights() {
    this.slides = Array.from(this.wrapper.children)
    this.wrapper.style.minHeight = ''
    this.slides.forEach(s => { s.style.height = '' })

    let maxH = 0
    this.slides.forEach(s => {
      const measured = [
        s,
        s.querySelector('.custom-swiper-slider__slide-content'),
        s.querySelector('.fdn-image-card'),
        s.querySelector('img')
      ]
        .filter(Boolean)
        .map(el => Math.max(
          el.scrollHeight || 0,
          el.offsetHeight || 0,
          el.getBoundingClientRect().height || 0
        ))

      const h = Math.max(...measured)
      if (h > maxH) maxH = h
    })

    if (maxH > 0) {
      const height = Math.ceil(maxH)
      this.slides.forEach(s => { s.style.height = height + 'px' })
      this.wrapper.style.minHeight = height + 'px'
    }
  }

  getTranslateX(el) {
    return new DOMMatrix(window.getComputedStyle(el).transform).m41
  }

  updateNavVisibility() {
    if (this.navWrapper) {
      this.navWrapper.style.display = this.config.loopEnabled ? '' : 'none'
    }
  }

  /* ---------- MOVE ---------- */
move(dir) {
  if (!this.config.loopEnabled) return
  if (this.state.isAnimating) return
  this.state.isAnimating = true

  const slideWidth = this.getSlideWidth()
  const slideW = slideWidth + this.config.gap
  const duration = this.config.speed

  this.slides = Array.from(this.wrapper.children)

  /* ---------- PREP ---------- */
  if (dir === "next") {
    const first = this.wrapper.firstElementChild
    const last = this.wrapper.lastElementChild
    const lastX = this.getTranslateX(last)

    first.style.transition = "none"
    first.style.transform = `translateX(${lastX + slideW}px)`
    this.wrapper.appendChild(first)
  } else {
    const first = this.wrapper.firstElementChild
    const last = this.wrapper.lastElementChild
    const firstX = this.getTranslateX(first)

    last.style.transition = "none"
    last.style.transform = `translateX(${firstX - slideW}px)`
    this.wrapper.prepend(last)
  }

  this.wrapper.offsetHeight
  this.slides = Array.from(this.wrapper.children)

  /* ---------- INDEX ---------- */
  this.state.current =
    dir === "next"
      ? (this.state.current + 1) % this.total
      : (this.state.current - 1 + this.total) % this.total

  this.updateDots()

  /* ---------- ANIMATE ---------- */
  const shift = dir === "next" ? -slideW : slideW
  const positions = this.slides.map(s => this.getTranslateX(s))

  this.slides.forEach((slide, i) => {
    slide.style.transition = `transform ${duration}ms ease`
    slide.style.transform = `translateX(${positions[i] + shift}px)`
  })

  /* ---------- AFTER ---------- */
  setTimeout(() => {
    this.slides = Array.from(this.wrapper.children)

    this.slides.forEach((slide, i) => {
      slide.style.transition = "none"
      slide.style.transform = `translateX(${(i - this.bufferCount) * slideW}px)`
    })

    this.updateCenter()
    this.state.isAnimating = false
  }, duration)
}


  next() { this.move("next") }
  prev() { this.move("prev") }

  /* ---------- DOTS ---------- */

  createDots() {
    this.dotsContainer.innerHTML = ""
    for (let i = 0; i < this.total; i++) {
      const d = document.createElement("div")
      d.className = "custom-swiper-slider__dot"
      d.onclick = () => this.goTo(i)
      this.dotsContainer.appendChild(d)
    }
  }

  updateDots() {
    Array.from(this.dotsContainer.children).forEach((d, i) => {
      d.classList.toggle("custom-swiper-slider__dot--active", i === this.state.current)
    })
  }

  /* ---------- GO TO ---------- */

goTo(index) {
  if (!this.config.loopEnabled) return
  if (index === this.state.current) return
  if (this.state.isAnimating) return

  this.stopAuto()

  const slideWidth = this.getSlideWidth()
  const slideW = slideWidth + this.config.gap
  const duration = 400

  let diff = index - this.state.current

  if (Math.abs(diff) > this.total / 2) {
    diff = diff > 0 ? diff - this.total : diff + this.total
  }

  this.state.isAnimating = true
  this.slides = Array.from(this.wrapper.children)

  const absDiff = Math.abs(diff)

  /* ---------- PREP ---------- */
  if (diff > 0) {
    const first = this.wrapper.firstElementChild
    const last = this.wrapper.lastElementChild
    const lastX = this.getTranslateX(last)

    first.style.transition = "none"
    first.style.transform = `translateX(${lastX + slideW}px)`
    this.wrapper.appendChild(first)
  } else {
    const first = this.wrapper.firstElementChild
    const last = this.wrapper.lastElementChild
    const firstX = this.getTranslateX(first)

    last.style.transition = "none"
    last.style.transform = `translateX(${firstX - slideW}px)`
    this.wrapper.prepend(last)
  }

  this.wrapper.offsetHeight
  this.slides = Array.from(this.wrapper.children)

  /* ---------- ANIMATE ---------- */
  const positions = this.slides.map(s => this.getTranslateX(s))

  this.slides.forEach((slide, i) => {
    slide.style.transition = `transform ${duration}ms ease`
    slide.style.transform = `translateX(${positions[i] - diff * slideW}px)`
  })

  setTimeout(() => {
    if (diff > 0 && absDiff > 1) {
      for (let i = 0; i < absDiff - 1; i++) {
        this.wrapper.appendChild(this.wrapper.firstElementChild)
      }
    } else if (diff < 0 && absDiff > 1) {
      for (let i = 0; i < absDiff - 1; i++) {
        this.wrapper.prepend(this.wrapper.lastElementChild)
      }
    }

    this.slides = Array.from(this.wrapper.children)

    this.slides.forEach((slide, i) => {
      slide.style.transition = "none"
      slide.style.transform = `translateX(${(i - this.bufferCount) * slideW}px)`
    })

    this.state.current = index
    this.updateDots()
    this.updateCenter()
    this.state.isAnimating = false
    this.startAuto()
  }, duration)
}

  /* ---------- CENTER ---------- */

  updateCenter() {
    const slides = Array.from(this.wrapper.children)
    const center = Math.floor(slides.length / 2)
    slides.forEach((s, i) => s.classList.toggle("is-center", i === center))
  }

  /* ---------- AUTO ---------- */

  startAuto() {
    this.stopAuto()
    if (!this.config.loopEnabled) return
    this.state.auto = setInterval(() => this.next(), this.config.autoDelay)
  }

  stopAuto() {
    clearInterval(this.state.auto)
    this.state.auto = null
  }

  /* ---------- RESIZE ---------- */

  handleResize() {
    this.stopAuto()
    this.state.isAnimating = false

    clearTimeout(this._resizeTimer)
    this._resizeTimer = setTimeout(() => {
      this.setInitialPositions()
      this.startAuto()
    }, 150)
  }

  /* ---------- EVENTS ---------- */

  bind() {
    this.nextBtn?.addEventListener("click", () => {
      this.stopAuto(); this.next(); this.startAuto()
    })

    this.prevBtn?.addEventListener("click", () => {
      this.stopAuto(); this.prev(); this.startAuto()
    })

    this.el.addEventListener("mouseenter", () => this.stopAuto())
    this.el.addEventListener("mouseleave", () => this.startAuto())

    this.bindDrag()
  }

  /* ---------- DRAG / SWIPE ---------- */

  bindDrag() {
    this._onDragStart = (e) => this.onDragStart(e)
    this._onDragMove = (e) => this.onDragMove(e)
    this._onDragEnd = (e) => this.onDragEnd(e)

    this.viewport.addEventListener("pointerdown", this._onDragStart)
    window.addEventListener("pointermove", this._onDragMove)
    window.addEventListener("pointerup", this._onDragEnd)
    window.addEventListener("pointercancel", this._onDragEnd)

    this.viewport.addEventListener("dragstart", (e) => e.preventDefault())

    this.viewport.addEventListener("click", (e) => {
      if (this.drag.didDrag) {
        e.preventDefault()
        e.stopPropagation()
        this.drag.didDrag = false
      }
    }, true)
  }

  onDragStart(e) {
    if (this.state.isAnimating) return
    if (e.button && e.button !== 0) return

    this.drag.active = true
    this.drag.locked = false
    this.drag.didDrag = false
    this.drag.startX = e.clientX
    this.drag.startY = e.clientY
    this.drag.deltaX = 0

    this.stopAuto()

    this.slides = Array.from(this.wrapper.children)
    this.drag.startPositions = this.slides.map(s => this.getTranslateX(s))
    this.slides.forEach(s => { s.style.transition = "none" })

    this.wrapper.style.userSelect = "none"
  }

  onDragMove(e) {
    if (!this.drag.active) return

    const dx = e.clientX - this.drag.startX
    const dy = e.clientY - this.drag.startY

    if (!this.drag.locked) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return
      if (Math.abs(dy) > Math.abs(dx)) {
        this.drag.active = false
        this.wrapper.style.userSelect = ""
        return
      }
      this.drag.locked = true
    }

    this.drag.deltaX = dx

    this.slides.forEach((slide, i) => {
      slide.style.transform =
        `translateX(${this.drag.startPositions[i] + dx}px)`
    })
  }

  onDragEnd() {
    if (!this.drag.active) return
    this.drag.active = false
    this.wrapper.style.userSelect = ""

    const delta = this.drag.deltaX
    const absDelta = Math.abs(delta)

    if (absDelta > 5) this.drag.didDrag = true

    const slideWidth = this.getSlideWidth()
    const slideW = slideWidth + this.config.gap
    const duration = this.config.speed

    if (!this.config.loopEnabled) {
      this.slides.forEach((slide, i) => {
        slide.style.transition = `transform ${duration}ms ease`
        slide.style.transform =
          `translateX(${this.drag.startPositions[i]}px)`
      })
      setTimeout(() => {
        this.slides.forEach(s => { s.style.transition = "none" })
      }, duration)
      return
    }

    if (absDelta > this.drag.threshold) {
      const dir = delta < 0 ? "next" : "prev"
      this.state.isAnimating = true

      this.slides = Array.from(this.wrapper.children)

      if (dir === "next") {
        const first = this.wrapper.firstElementChild
        const last = this.wrapper.lastElementChild
        const lastX = this.getTranslateX(last)

        first.style.transition = "none"
        first.style.transform = `translateX(${lastX + slideW}px)`
        this.wrapper.appendChild(first)
      } else {
        const first = this.wrapper.firstElementChild
        const last = this.wrapper.lastElementChild
        const firstX = this.getTranslateX(first)

        last.style.transition = "none"
        last.style.transform = `translateX(${firstX - slideW}px)`
        this.wrapper.prepend(last)
      }

      this.wrapper.offsetHeight
      this.slides = Array.from(this.wrapper.children)

      this.state.current =
        dir === "next"
          ? (this.state.current + 1) % this.total
          : (this.state.current - 1 + this.total) % this.total
      this.updateDots()

      const targetShift = dir === "next" ? -slideW : slideW
      const dragPositions = this.slides.map(s => this.getTranslateX(s))

      this.slides.forEach((slide, i) => {
        slide.style.transition = `transform ${duration}ms ease`
        slide.style.transform = `translateX(${dragPositions[i] + (targetShift - delta)}px)`
      })

      setTimeout(() => {
        this.slides = Array.from(this.wrapper.children)
        this.slides.forEach((slide, i) => {
          slide.style.transition = "none"
          slide.style.transform = `translateX(${(i - this.bufferCount) * slideW}px)`
        })
        this.updateCenter()
        this.state.isAnimating = false
        this.startAuto()
      }, duration)

    } else {
      this.slides.forEach((slide, i) => {
        slide.style.transition = `transform ${duration}ms ease`
        slide.style.transform =
          `translateX(${this.drag.startPositions[i]}px)`
      })
      setTimeout(() => {
        this.slides.forEach(s => { s.style.transition = "none" })
        this.startAuto()
      }, duration)
    }
  }

  destroy() {
    this.resizeObserver.disconnect()
    this.heightResizeObserver.disconnect()
    cancelAnimationFrame(this._heightFrame)
    this.stopAuto()
    window.removeEventListener("pointermove", this._onDragMove)
    window.removeEventListener("pointerup", this._onDragEnd)
    window.removeEventListener("pointercancel", this._onDragEnd)
  }
}

export default CustomSwiperSlider
