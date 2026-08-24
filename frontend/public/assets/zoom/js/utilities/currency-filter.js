import { ensureCurrencyFilterFlag, listenCurrencyChange } from "./utilities.js";
import { default as Dropdown } from '../../components/foundation/Dropdown/Dropdown.js'

export function initCountryCurrencyFilter(instance, options = {}) {
  const { el } = instance;
  const { 
    onCountryChange, 
    onCurrencyChange 
  } = options;

  const iscurrencyfilter = el?el.dataset?.isCurrencyfilter:instance.getAttribute("data-is-currencyfilter");
  const divId = el?el.dataset?.id:instance.getAttribute("data-id");

  if(iscurrencyfilter) ensureCurrencyFilterFlag(iscurrencyfilter);
  const ddEl = divId &&el? el.querySelector(`#country-${divId}`):instance.querySelector(`#country-${divId}`);
  if (ddEl) {
    instance.dropDownElement = new Dropdown(ddEl);
    instance.dropDownElement.onChange(code =>
    onCountryChange && onCountryChange(code, instance)
    );
  }

  listenCurrencyChange(() => {
    const code = instance.dropDownElement
      ? instance.dropDownElement.getSelectedCountryCode()
      : "";
         onCurrencyChange && onCurrencyChange(code, instance);
  });
}
