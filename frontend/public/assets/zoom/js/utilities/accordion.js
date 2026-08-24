/* ACCESSIBLE ACCORDION COMPONENT
    Code modified taken from here: https://codepen.io/stowball/pen/eZKwRv
    Options (add to parent element that has class "accordion-interface"):
    Multiselect: aria-multiselectable="true"
    Always expand first item: data-firstexpanded="true"
    To have selected panel(s) expanded at start use data-open-panels attribute with panel numbers separated by commas.
    Example: data-open-panels="1,2"
    To keep panels always open at tablet breakpoints and above add to class list: accordion-interface__open-panels__md
    and for desktop only: accordion-interface__open-panels__lg
*/
import gsap from 'gsap'

function AccordionWidget(el, props = {}) {
  if (!el) return
  this.el = el
  this.props = props || {}
  this.preventClose = props.preventClose === true

  let triggerClass = 'js-accordion-trigger'
  let panelClass = 'js-accordion-panel'
  if (props.id) {
    triggerClass += props.id
    panelClass += props.id
  }
  const expandFirst = el.dataset.firstexpanded === 'true'
  this.multiSelectable = this.el.hasAttribute('aria-multiselectable')

  let selectedIndex
  if (Number.isInteger(props.selectedIndex)) selectedIndex = props.selectedIndex
  else if (expandFirst) selectedIndex = 0

  this.accordionTriggers = this.el.getElementsByClassName(triggerClass)
  this.accordionPanels = this.el.getElementsByClassName(panelClass)

  if (
    this.accordionTriggers.length === 0 ||
    this.accordionTriggers.length !== this.accordionPanels.length
  ) {
    return
  }

  // if we do not already have a selected index see if we have the open panels attribute
  if (selectedIndex === undefined && el.dataset.openPanels) {
    let openPanels = el.dataset.openPanels
    openPanels = openPanels.split(',')
    const panelArr = []
    for (const panel of openPanels) {
      const n = parseInt(panel)
      // quick test to make sure we have a positive value
      if ((n | 0) > 0 && n % 1 === 0 && n <= this.accordionTriggers.length) {
        panelArr.push(n - 1)
        // if this is not multiselectable then stop after first validated value
        if (!this.multiSelectable) break
      }
    }
    if (panelArr.length) selectedIndex = panelArr
  }

  this._init(selectedIndex)
}

AccordionWidget.prototype._init = function (selectedIndex) {
  this.accordionTriggersLength = this.accordionTriggers.length
  this.expandedAccordions = new Array(this.accordionTriggersLength)
  this.clickListener = this._clickEvent.bind(this)
  this.keydownListener = this._keydownEvent.bind(this)
  this.focusListener = this._focusEvent.bind(this)
  this.keys = {
    prev: 38,
    next: 40,
    space: 32
  }

  let initialSelectedIndex

  for (let i = 0; i < this.accordionTriggersLength; i++) {
    this.accordionTriggers[i].index = i
    this.accordionTriggers[i].addEventListener(
      'click',
      this.clickListener,
      false
    )
    this.accordionTriggers[i].addEventListener(
      'keydown',
      this.keydownListener,
      false
    )
    this.accordionTriggers[i].addEventListener(
      'focus',
      this.focusListener,
      false
    )
    this.accordionTriggers[i].classList.add('is-accordion-trigger')

    if (this.accordionTriggers[i].classList.contains('is-selected')) {
      this.expandedAccordions[i] = true
    }
  }

  for (let i = 0; i < this.accordionPanels.length; i++) {
    this.accordionPanels[i].classList.add('is-accordion-panel')
  }

  // determine which panels need to be open
  if (!isNaN(selectedIndex)) {
    initialSelectedIndex = selectedIndex
    this.expandedAccordions = new Array(this.accordionTriggersLength)
    this.expandedAccordions[initialSelectedIndex] = true
  } else if (Array.isArray(selectedIndex)) {
    initialSelectedIndex = selectedIndex
    this.expandedAccordions = new Array(this.accordionTriggersLength)
    for (let i = 0; i < this.accordionTriggersLength; i++) {
      if (selectedIndex.includes(i)) this.expandedAccordions[i] = true
    }
  } else {
    initialSelectedIndex = this.expandedAccordions.lastIndexOf(true)

    if (!this.multiSelectable) {
      this.expandedAccordions = new Array(this.accordionTriggersLength)
      this.expandedAccordions[initialSelectedIndex] = true
    }
  }

  this.initialSetIndex = selectedIndex
  this.setSelected(initialSelectedIndex)
  this.setExpanded()
  this.setAPI()
  this.el.classList.add('is-accordion')
  this.el.classList.add('is-initialized')
}

AccordionWidget.prototype._clickEvent = function (e) {
  e.preventDefault()
  const index = e.target.index

  if (this.preventClose && this.expandedAccordions[index]) {
    return
  }

  this.setSelected(index, true)
  this.setExpanded(index, true)
}

AccordionWidget.prototype._keydownEvent = function (e) {
  let targetIndex

  switch (e.keyCode) {
    case this.keys.space:
    case this.keys.prev:
    case this.keys.next:
      e.preventDefault()
      break
    default:
      return
  }

  if (e.keyCode === this.keys.space) {
    // this.setExpanded(e.target.index, true);
    e.target.click()

    return
  } else if (e.keyCode === this.keys.prev && e.target.index > 0) {
    targetIndex = e.target.index - 1
  } else if (
    e.keyCode === this.keys.next &&
    e.target.index < this.accordionTriggersLength - 1
  ) {
    targetIndex = e.target.index + 1
  } else {
    return
  }

  this.setSelected(targetIndex, true)
}

AccordionWidget.prototype._focusEvent = function () {
  if (this.accordionTriggersLength === 1) {
    this.setSelected(0)
  }
}

AccordionWidget.prototype.setSelected = function (index, userInvoked) {
  if (index === -1) {
    this.accordionTriggers[0].setAttribute('tabindex', 0)

    return
  }

  if (Array.isArray(index)) index = index[0]
  for (let i = 0; i < this.accordionTriggersLength; i++) {
    if (i === index) {
      this.accordionTriggers[i].classList.add('is-selected')
      // this.accordionTriggers[i].setAttribute('tabindex', 0);

      if (userInvoked) {
        this.accordionTriggers[i].focus()
      }
    } else {
      this.accordionTriggers[i].classList.remove('is-selected')

      // this.accordionTriggers[i].setAttribute('tabindex', -1);
    }
  }
}

AccordionWidget.prototype.setExpanded = function (index, userInvoked) {
  let i

  // special case to close all
  if (index === -1) this.expandedAccordions = []

  if (userInvoked) {
    if (this.multiSelectable) {
      this.expandedAccordions[index] = !this.expandedAccordions[index]
    } else {
      for (i = 0; i < this.accordionTriggersLength; i++) {
        if (i === index) {
          this.expandedAccordions[i] = !this.expandedAccordions[i]
        } else {
          this.expandedAccordions[i] = false
        }
      }
    }
  }

  AccordionWidget.prototype.hidePanelContent = function (item) {
    //allows animation to finish before hiding inner content from assistive technology
    setTimeout(() => {
      item.setAttribute('aria-hidden', true)
      item.setAttribute('hidden', true)
    }, 325)
  }

  let hasExpanded = false
  for (i = 0; i < this.accordionTriggersLength; i++) {
    if (this.expandedAccordions[i]) {
      this.accordionPanels[i].setAttribute('aria-hidden', false)
      this.accordionPanels[i].removeAttribute('hidden')

      this.accordionTriggers[i].setAttribute('aria-expanded', true)
      this.accordionTriggers[i].classList.add('is-expanded')

      this.accordionPanels[i].classList.add('is-open')
      gsap.to(this.accordionPanels[i], { height: 'auto', duration: 0.3 })

      this.accordionTriggers[i].parentElement.classList.add('is-active')

      hasExpanded = true
    } else {
      this.accordionTriggers[i].setAttribute('aria-expanded', false)
      this.accordionTriggers[i].classList.remove('is-expanded')

      this.accordionPanels[i].classList.remove('is-open')
      gsap.to(this.accordionPanels[i], { height: 0, duration: 0.3 })

      this.accordionTriggers[i].parentElement.classList.remove('is-active')
      this.hidePanelContent(this.accordionPanels[i])
    }
  }

  // add close to parent to indicate there is an open element
  if (hasExpanded) this.el.classList.add('has-expanded-el')
  else this.el.classList.remove('has-expanded-el')
  this.hasExpanded = hasExpanded
}

AccordionWidget.prototype.setAPI = function () {
  // add API functionality here
  this.close = function () {
    this.setSelected(-1)
    this.setExpanded(-1)
  }
  // open initial index
  this.openInit = function () {
    const index = this.initialSetIndex
    if (Number.isInteger(index)) {
      this.setSelected(index, true)
      this.setExpanded(index, true)
    }
  }
}

AccordionWidget.prototype.destroy = function () {
  this.el.classList.remove('is-initialized')

  for (let i = 0; i < this.accordionTriggersLength; i++) {
    this.accordionTriggers[i].removeAttribute('aria-expanded')
    this.accordionTriggers[i].classList.remove('is-expanded')

    this.accordionPanels[i].removeAttribute('aria-hidden')
    this.accordionPanels[i].classList.remove('is-open')
    this.accordionPanels[i].removeAttribute('tabindex')

    this.accordionTriggers[i].removeEventListener(
      'click',
      this.clickListener,
      false
    )
    this.accordionTriggers[i].removeEventListener(
      'keydown',
      this.keydownListener,
      false
    )
    this.accordionTriggers[i].removeEventListener(
      'focus',
      this.focusListener,
      false
    )

    delete this.accordionTriggers[i].index
  }
}

export { AccordionWidget }
