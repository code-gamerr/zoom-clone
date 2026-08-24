import { AccordionWidget } from '../../../js/utilities/accordion.js'

class Dropdown {
  constructor(el) {
    this.el = el
    this.inputs = this.el.querySelectorAll(
      'input[type="checkbox"]:not(.checkbox-sort), input[type="radio"]'
    )
    this.filterLists = document.querySelectorAll('.fdn-dropdown__wrapper')
    this.dropdownValue = this.el.querySelector('.fdn-dropdown__popup-button')

    this.defaultDropdown = el.getAttribute('data-type') === 'single'
    this.isctaDropdown = el.getAttribute('data-isctadropdown') === '1'

    this._handleGlobalDropdownOpen = this._handleGlobalDropdownOpen.bind(this)
    this.setupGlobalDropdownListener()

    this.setupDropdownToggleListener()
    this.onChange()
    this.keyboardNavigation()
    this.initAccordion()
  }

  setupDropdownToggleListener() {
    this.dropdownValue?.addEventListener('click', () => {
      const isExpanded = this.dropdownValue.getAttribute('aria-expanded') === 'true'
      if (!isExpanded) {
        const event = new CustomEvent('dropdown:open', {
          detail: { dropdown: this.el }
        })
        window.dispatchEvent(event)
      }
    })
  }

  setupGlobalDropdownListener() {
    window.addEventListener('dropdown:open', this._handleGlobalDropdownOpen)
  }

  _handleGlobalDropdownOpen(e) {
    if (e.detail.dropdown !== this.el) this.closeDropdown()
  }

  onChange(callback) {
    this.inputs.forEach((input) => {
      input.addEventListener(
        'change',
        (e) => {
          const type = e.target.type
          if (callback) callback(e.target.value)

          if (this.defaultDropdown || type === 'radio') {
            this.clearPreviousSelection(type)
            e.target.checked = true
            this.dropdownValue.value = e.target.value
            this.dropdownValue.innerHTML = e.target.nextElementSibling.textContent
            this.closeDropdown()
          }
        },
        false
      )
    })
  }

  clearPreviousSelection(type) {
    if (type === 'radio' || this.defaultDropdown) {
      this.inputs.forEach((input) => {
        if (input.type === 'radio' || input.type === 'checkbox') {
          input.checked = false
        }
      })
    }
  }

  initAccordion() {
    new AccordionWidget(this.el)
    window.addEventListener('click', this.detectOutsideClick.bind(this))
  }

  detectOutsideClick(e) {
    if (this.el.classList.contains('has-expanded-el')) {
      if (
        !e.target.closest('.fdn-dropdown__popup-button') &&
        !e.target.closest('.fdn-dropdown__popup-container')
      ) {
        this.closeDropdown()
      }
    }
  }

  closeDropdown() {
    const expandedButton = this.el.querySelector(
      '.fdn-dropdown__popup-button[aria-expanded="true"]'
    )
    if (expandedButton) expandedButton.click()
  }

  keyboardNavigation() {
    const dropdownWrapper = this.el.querySelector('.fdn-dropdown__wrapper')
    const dropdownToggleButton = this.el.querySelector('.fdn-dropdown__popup-button')
    const dropdownMenu = this.el.querySelector('.fdn-dropdown__popup-container')
    const inputs = this.el.querySelectorAll('.fdn-dropdown__checkbox input, .fdn-dropdown__radio input')
    const ctas = this.el.querySelectorAll('.fdn-cta')
    let selectedIndex = -1
    const isctaDropdown = this.isctaDropdown

    dropdownWrapper?.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!dropdownMenu.classList.contains('is-open')) {
          dropdownMenu.classList.add('is-open')
        }

        if (!isctaDropdown) {
          if (e.key === 'ArrowDown') {
            selectedIndex = (selectedIndex + 1) % inputs.length
          } else if (e.key === 'ArrowUp') {
            selectedIndex = (selectedIndex - 1 + inputs.length) % inputs.length
          }
          inputs[selectedIndex].focus()
        } else {
          if (e.key === 'ArrowDown') {
            selectedIndex = (selectedIndex + 1) % ctas.length
          } else if (e.key === 'ArrowUp') {
            selectedIndex = (selectedIndex - 1 + ctas.length) % ctas.length
          }
          ctas[selectedIndex].focus()
        }
      }
    })

    dropdownWrapper?.addEventListener('keydown', function (e) {
      if (dropdownWrapper.classList.contains('is-active') && e.key === 'Enter') {
        if (!isctaDropdown) {
          e.preventDefault()
          const selectedInput = inputs[selectedIndex]
          if (selectedInput) {
            selectedInput.checked = !selectedInput.checked
            dropdownToggleButton.innerHTML = selectedInput.nextElementSibling.textContent
            dropdownToggleButton.click()
          }
        }
      }
    })
  }

  getSelectedCountryCode() {
    let selectedCountry = this.el.querySelector('.fdn-dropdown__popup-button')?.textContent?.trim()

    if (selectedCountry) {
      let inputs = this.el.querySelectorAll('.fdn-dropdown__checkbox input, .fdn-dropdown__radio input')
      for (let input of inputs) {
        let label = this.el.querySelector(`label[for="${input.id}"]`)
        if (label && label.textContent.trim() === selectedCountry) {
          return input.value
        }
      }
    }

    return null
  }
}

export default Dropdown
