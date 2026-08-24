function handleFormInView(form) {
  const formType = form.querySelector('.form-type');
  const numberOfInputs = form.querySelectorAll('input[type=text]:not(.FormHidden__Input):not(.FormHidden):not(.ohnohoney)').length;
  const numberOfSelects = form.querySelectorAll('select').length;
  const numberOfTextArea = form.querySelectorAll('textarea').length;

  const eventData = {
    event: 'form.view',
    eventCategory: 'forms',
    eventAction: 'form view',
    eventLabel: formType?.value, 
    formType: formType?.value,
    formFields: numberOfInputs + numberOfSelects + numberOfTextArea
  };
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(eventData);
}

function DataLayerAiImpactCalculator() {
  this.container = document.querySelector('.fdn-aimpactcalculator-wrapper');
  if (!this.container) return;

  this.industryWrapper = this.container.querySelector('.fdn-dropdown__wrapper[data-key="industry"]');
  this.countryWrapper  = this.container.querySelector('.fdn-dropdown__wrapper[data-key="country"]');

  this.industryButton = this.industryWrapper?.querySelector('.fdn-dropdown__popup-button') || null;
  this.countryButton  = this.countryWrapper?.querySelector('.fdn-dropdown__popup-button') || null;

  this.industryRadios = this.industryWrapper?.querySelectorAll('input[type="radio"][name="industry"]') || [];
  this.countryRadios  = this.countryWrapper?.querySelectorAll('input[type="radio"][name="country"]') || [];

  this.sliders = this.container.querySelectorAll('input[type="range"]');
  this.getResultsBtnSelector = '.fdn-aimpactcalculator-wrapper__calculator__head--button';

  this.interactionCaptured = false;
  this.formViewTracked = false;
  this._onFirstInteraction = this._onFirstInteraction.bind(this);
  this._onClick = this._onClick.bind(this);
  this._onModalOpen = this._onModalOpen.bind(this);
}

DataLayerAiImpactCalculator.prototype._init = function () {
  if (!this.container) return;
  this._trackFirstInteraction();
  this.container.addEventListener('click', this._onClick);
  document.addEventListener('modalOpen', this._onModalOpen);
};

DataLayerAiImpactCalculator.prototype._trackFirstInteraction = function () {
  const interactiveElements = [
    this.industryButton,
    this.countryButton,
    this.industryWrapper,
    this.countryWrapper,
    ...Array.from(this.industryRadios),
    ...Array.from(this.countryRadios),
    ...Array.from(this.sliders),
  ].filter(Boolean);

  interactiveElements.forEach((el) => {
    el.addEventListener('click', this._onFirstInteraction, { once: true });
    el.addEventListener('change', this._onFirstInteraction, { once: true });
    el.addEventListener('input', this._onFirstInteraction, { once: true }); 
  });
};

DataLayerAiImpactCalculator.prototype._onFirstInteraction = function (e) {
  if (e?.target?.closest?.(this.getResultsBtnSelector)) return;
  if (this.interactionCaptured) return;
  this.interactionCaptured = true;

  const uiLocation = this._resolveUiLocation(e?.target);

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: 'roiCalculatorInteraction',
    roiCalculatorInteraction: 'ai impact calculator',
    roiCalculatorSelection: 'interaction start',
    uiLocation: uiLocation
  });
};

DataLayerAiImpactCalculator.prototype._resolveUiLocation = function (target) {
  if (!target) return 'unknown';

  if (this.industryWrapper && (target === this.industryWrapper || this.industryWrapper.contains(target)))
    return 'industry dropdown';

  if (this.countryWrapper && (target === this.countryWrapper || this.countryWrapper.contains(target)))
    return 'country dropdown';

  const range = this._getRangeInputFromTarget(target);
  if (range) return this._resolveSliderName(range);

  return 'unknown';
};

DataLayerAiImpactCalculator.prototype._getRangeInputFromTarget = function (target) {
  if (!target) return null;

  if (target.matches && target.matches('input[type="range"]')) return target;

  if (target.closest) {
    const range = target.closest('input[type="range"]');
    if (range) return range;
  }

  return null;
};

DataLayerAiImpactCalculator.prototype._resolveSliderName = function (rangeEl) {
  const questionWrapper = rangeEl.closest('.fdn-aimpactcalculator-wrapper__calculator__body--wrapper--question');
  const labelText =
    questionWrapper?.querySelector('.text-label-medium')?.textContent?.trim()?.toLowerCase() || '';

  if (labelText.includes('how many customer service agents')) return 'number of agents slider';
  if (labelText.includes('average fully burdened hourly cost')) return 'average hourly cost slider';
  if (labelText.includes('annual volume of inbound chats')) return 'annual volume chats slider';
  if (labelText.includes('annual volume of inbound calls')) return 'annual volume calls slider';
  if (labelText.includes('average handle time') || labelText.includes('(aht)')) return 'aht slider';
  if (labelText.includes('after-call work') || labelText.includes('(acw)')) return 'acw slider';

  return 'slider';
};

DataLayerAiImpactCalculator.prototype._onClick = function (e) {
  const btn = e.target?.closest?.(this.getResultsBtnSelector);
  if (!btn) return;

  const linkText = (btn.textContent || '').trim() || 'Get results';

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: 'roiCalculatorInteraction',
    roiCalculatorInteraction: 'ai impact calculator',
    roiCalculatorSelection: linkText,
    uiLocation: 'get results cta'
  });
};

DataLayerAiImpactCalculator.prototype._onModalOpen = function (e) {
  if (this.formViewTracked) return;

  const modal = document.querySelector('.fdn-modal-box.show.fdn-form-modal-box');
  if (!modal) return;

  const form = modal.querySelector('form[data-f-type="form"]');
  if (!form) return;

  const formType = form.querySelector('.form-type');
  if (formType && formType.value && formType.value.toLowerCase().includes('ai impact calculator')) {
    handleFormInView(form);
    this.formViewTracked = true;
  }
};

export { DataLayerAiImpactCalculator };
