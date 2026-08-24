// LogoSlide Component
class LogoSlide {
  constructor(el) {
    this.el = el
    this.domMap = {
      $slidesContainer: this.el.querySelector('.fdn-logo-slide__slides'),
      $slides: this.el.querySelectorAll('.fdn-logo-slide__slide'),
      $playButton: this.el.querySelector('.fdn-logo-slide__control--play'),
      $pauseButton: this.el.querySelector('.fdn-logo-slide__control--pause')
    }
    this.widths = {
      mobile: 184,
      desktop: 286
    }
    this.largeBreakpoint = 1025
    const logoSlider = this.el.querySelector('.fdn-logo-slide__slides');
    if (logoSlider && logoSlider.dataset.duration !== '0s') {
      this.init(el);
      this.addListeners();
    }
    
  }

  addListeners() {
    const { $playButton, $pauseButton, $slidesContainer } = this.domMap
    $playButton.addEventListener('click', this.play.bind(this))
    $pauseButton.addEventListener('click', this.pause.bind(this))
    $slidesContainer.addEventListener('mouseover', this.pause.bind(this))
    $slidesContainer.addEventListener('mouseout', this.play.bind(this))
    window.addEventListener('resize', this.init.bind(this))
  }

  play() {
    const { $slidesContainer, $playButton, $pauseButton } = this.domMap
    $slidesContainer.classList.add('fdn-logo-slide__slides--playing')
    $playButton.setAttribute('hidden', '')
    $pauseButton.removeAttribute('hidden')
  }

  pause() {
    const { $slidesContainer, $playButton, $pauseButton } = this.domMap
    $slidesContainer.classList.remove('fdn-logo-slide__slides--playing')
    $playButton.removeAttribute('hidden')
    $pauseButton.setAttribute('hidden', '')
  }

  init() {
    const { $slidesContainer, $slides } = this.domMap
    const { mobile, desktop } = this.widths

    if (window.innerWidth >= this.largeBreakpoint) {
      $slidesContainer.style.width = `${desktop * $slides.length}px`
      $slidesContainer.classList.add('fdn-logo-slide__slides--playing')
    } else {
      $slidesContainer.style.width = `${mobile * $slides.length}px`
      $slidesContainer.classList.add('fdn-logo-slide__slides--playing')
    }
  }
}

export default LogoSlide
