class AlertBanner {
  constructor(el) {
    this.el = el
    this.domMap = {
      $closeBtn: el.querySelector('.fdn-alert-banner__close'),
      $link: el.querySelector('.fdn-alert-banner__link')
    }
    this.init()
  }

  init() {
    this.domMap.$closeBtn?.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      this.el.style.display = 'none'
    })

    if (this.el.classList.contains('fdn-alert-banner--homepage-v2')) {
      this.el.addEventListener('click', (e) => {
        const isLinkClick = this.domMap.$link && this.domMap.$link.contains(e.target)
        if (!isLinkClick) {
          e.preventDefault()
        }
      })
    }
  }
}

export default AlertBanner
