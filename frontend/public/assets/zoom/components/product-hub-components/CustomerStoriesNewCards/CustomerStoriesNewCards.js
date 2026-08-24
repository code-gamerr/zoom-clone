class CustomerStoriesNewCards {
  constructor(el) {
    this.el = el
    this.isTransitioning = false
    this.debounceTimeouts = new Map()
    this.currentImageUrl = null
    this.imageCache = new Set()
    this.isViewportChanging = false
    this.transitions = {
      background: 'background-image 0.4s ease-in-out',
      content: 'opacity 0.3s ease-in-out, transform 0.3s ease-in-out'
    }

    const q = (s) => el.querySelector(s)
    this.domMap = {
      cards: el.querySelectorAll('.grid-card'),
      cardTitle: q('.fdn-zdcm-customer-stories__story-title'),
      storyContainer: q('.fdn-zdcm-customer-stories__story'),
      statsWrapper: q('.fdn-zdcm-customer-stories__side-content .align-wrap'),
      Industry: q('.fdn-zdcm-customer-stories__story-industry'),
      Cta: q('.fdn-zdcm-customer-stories__story-cta .fdn-button')
    }
    this.domMap.contentElements = [this.domMap.cardTitle, this.domMap.Industry, this.domMap.Cta].filter(Boolean)

    this.initializeTransitions()
    this.setContentFromSelectedCard()
    this.addCardListeners()
    this.addViewportListener()
    this.preloadAllImages()
  }

  getCardData(card) {
    return {
      title: card.getAttribute('data-title'),
      bg: card.getAttribute('data-bg'),
      IndustryText: card.getAttribute('data-industry'),
      CtaText: card.getAttribute('data-cta'),
      CtaLink: card.getAttribute('data-link')
    }
  }

  renderStatsHtml(stats, transition = null) {
    const style = transition ? ` style="opacity: 0; transform: translateX(20px); transition: ${transition};"` : ''
    return stats
      .map(
        (stat, i) =>
          `<div class="fdn-zdcm-customer-stories__side-content__point ${i < stats.length - 1 ? 'line' : ''}"${style}><h3>${stat.title}</h3><p>${stat.desc}</p></div>`
      )
      .join('')
  }

  setContentFromSelectedCard() {
    const card = this.el.querySelector('.grid-card--selected') || this.domMap.cards[0]
    if (!card) return
    this.updateContent(this.getCardData(card))
    const stats = this.parseStatsData(card.getAttribute('data-stats'))
    if (this.domMap.statsWrapper && stats.length) {
      this.domMap.statsWrapper.innerHTML = this.renderStatsHtml(stats)
    }
  }

  debounce(func, wait, key = 'default') {
    return (...args) => {
      if (this.debounceTimeouts.get(key)) clearTimeout(this.debounceTimeouts.get(key))
      this.debounceTimeouts.set(
        key,
        setTimeout(() => {
          this.debounceTimeouts.delete(key)
          func.apply(this, args)
        }, wait)
      )
    }
  }
  
  parseStatsData(statsString) {
    if (!statsString) return []
  
    try {
      return JSON.parse(statsString)
    } catch (e) {
  
      try {
        // Escape quotes inside HTML tags like <p>"Zoom ..."</p>
        const fixed = statsString.replace(
          />([^<]*)</g,
          (match, text) => {
            return '>' + text.replace(/"/g, '\\"') + '<'
          }
        )
  
        return JSON.parse(fixed)
  
      } catch (err) {
        console.warn('Stats parsing failed', err)
        return []
      }
    }
  }

  preloadImage(url) {
    if (!url || this.imageCache.has(url)) return Promise.resolve()
    return new Promise((resolve) => {
      const img = new Image()
      img.onload = img.onerror = () => {
        this.imageCache.add(url)
        resolve()
      }
      img.src = url
    })
  }

  preloadAllImages() {
    this.domMap.cards.forEach((card) => {
      const bg = card.getAttribute('data-bg')
      if (bg) this.preloadImage(bg)
    })
  }

  initializeTransitions() {
    const withTransition = [
      [this.domMap.storyContainer, this.transitions.background],
      [this.domMap.cardTitle, this.transitions.content],
      [this.domMap.statsWrapper, this.transitions.content],
      [this.domMap.Industry, this.transitions.content],
      [this.domMap.Cta, this.transitions.content]
    ]
    withTransition.forEach(([el, t]) => el && (el.style.transition = t))
  }

  fadeContent(elements, opacity, transform) {
    return new Promise((resolve) => {
      elements.forEach((el) => el && (el.style.opacity = opacity) && (el.style.transform = transform))
      setTimeout(resolve, 300)
    })
  }

  fadeInContent(elements) {
    elements.forEach((el, i) => {
      if (el) setTimeout(() => ((el.style.opacity = '1'), (el.style.transform = 'translateY(0)')), i * 50)
    })
  }

  animateStatsTransition(stats) {
    if (!this.domMap.statsWrapper) return
    Array.from(this.domMap.statsWrapper.children).forEach((stat, i) => {
      setTimeout(() => ((stat.style.opacity = '0'), (stat.style.transform = 'translateX(-20px)')), i * 50)
    })
    setTimeout(() => {
      this.domMap.statsWrapper.innerHTML = this.renderStatsHtml(stats, this.transitions.content)
      Array.from(this.domMap.statsWrapper.children).forEach((statEl, i) => {
        setTimeout(() => ((statEl.style.opacity = '1'), (statEl.style.transform = 'translateX(0)')), i * 100 + 50)
      })
    }, 250)
  }

  updateCardStates(selectedCard) {
    this.domMap.cards.forEach((card) => {
      const sel = card === selectedCard
      card.classList.toggle('grid-card--selected', sel)
      card.classList.toggle('grid-card--outline', !sel)
    })
  }

  updateContent(data) {
    const { title, bg, IndustryText, CtaText, CtaLink } = data
    if (bg && this.currentImageUrl !== bg && this.domMap.storyContainer) {
      this.domMap.storyContainer.style.setProperty('--dynamic-bg', `url('${bg}')`)
      this.currentImageUrl = bg
    }
    if (this.domMap.cardTitle) this.domMap.cardTitle.textContent = title || ''
    if (this.domMap.Industry) {
      this.domMap.Industry.textContent = IndustryText || ''
      this.domMap.Industry.style.display = IndustryText ? 'block' : 'none'
    }
    if (this.domMap.Cta && CtaText) {
      this.domMap.Cta.textContent = CtaText
      this.domMap.Cta.href = CtaLink || '#'
    }
  }

  handleCardClick = this.debounce(
    async (card) => {
      if (this.isTransitioning || this.isViewportChanging) return
      this.isTransitioning = true
      this.updateCardStates(card)
      const cardData = this.getCardData(card)
      const stats = this.parseStatsData(card.getAttribute('data-stats'))
      await this.fadeContent(this.domMap.contentElements, '0', 'translateY(10px)')
      this.updateContent(cardData)
      this.animateStatsTransition(stats)
      setTimeout(() => this.fadeInContent(this.domMap.contentElements), 50)
      setTimeout(() => (this.isTransitioning = false), 400)
    },
    100,
    'cardClick'
  )

  addCardListeners = () => {
    this.domMap.cards.forEach((card) =>
      card.addEventListener('click', (e) => {
        e.preventDefault()
        this.handleCardClick(card)
      })
    )
  }

  addViewportListener() {
    const handle = this.debounce(() => {
      this.isViewportChanging = true
      setTimeout(() => (this.isViewportChanging = false), 500)
    }, 500, 'viewport')
    window.addEventListener('resize', handle)
    window.addEventListener('orientationchange', handle)
  }

  destroy() {
    this.debounceTimeouts.forEach((t) => clearTimeout(t))
    this.debounceTimeouts.clear()
    this.imageCache.clear()
  }
}

export default CustomerStoriesNewCards
