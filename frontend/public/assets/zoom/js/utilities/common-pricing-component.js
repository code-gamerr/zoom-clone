import { callPricingAPI } from './pricing.js';
import { initCountryCurrencyFilter } from './currency-filter.js';

function handleOnCurrencyChange(selectedCountryCode, context) {
  const {el}=context;
  const apiUrl = el?context.el.dataset.apiEndpoint:context.getAttribute("data-api-endpoint");;
  const divId = el?el.dataset?.id:context.getAttribute("data-id");

  if (!apiUrl || !divId) return;

  const fetchOpts = {
    method: 'GET',
    credentials: 'include',
    mode: 'cors',
    headers: {
      'Content-Type': 'text/html; charset=utf-8'
    }
  };

  fetch(`${apiUrl}location=${selectedCountryCode}`, fetchOpts)
    .then(response => response.text())
    .then(data => {
      const pricingCardBasic = document.querySelector(`div[data-id='${divId}']`);
      if (pricingCardBasic) {
        pricingCardBasic.outerHTML = data;
        callPricingAPI();

        // Re-initialize the component (if needed)
        const temp = document.createElement('div');
        temp.innerHTML = data;
        const newDivId = temp.querySelector('div[data-id]')?.getAttribute('data-id');
        const updatedElement = newDivId ? document.querySelector(`div[data-id='${newDivId}']`) : null;
        if (updatedElement) {
          // Call this same initializer again
          initSinglePricingComponent(updatedElement);
        }
      }
    })
    .catch(err => {
      console.error("Pricing update failed", err);
    });
}

function initSinglePricingComponent(el) {
  initCountryCurrencyFilter(el, {
    onCountryChange: handleOnCurrencyChange,
    onCurrencyChange: handleOnCurrencyChange
  });
}

export  function initializePricingComponents() {
  const components = document.querySelectorAll('[data-class="js-pricing-component"]');
  components.forEach(initSinglePricingComponent);
}
