function DataLayerSmbRoiCalculator() {
    this.container = document.querySelector('.bandwidth-calculator');
    if (!this.container) return; 
  
    this.slider = this.container.querySelector('#rangeSlider');
    this.sliderInput = this.container.querySelector('#webinarParticipantsValue');
    this.appCards = this.container.querySelectorAll('.bandwidth-calculator__manualTabs-card');
  
    this.viewPlansButton = this.container.querySelector('a[title="View Plans"]');
    this.contactSalesButton = Array.from(this.container.querySelectorAll('a')).find(
      (a) => a.textContent.trim().toLowerCase() === 'contact sales'
    );
  
    this.interactionCaptured = false;
    this._onFirstInteraction = this._onFirstInteraction.bind(this);
  }
  
  DataLayerSmbRoiCalculator.prototype._init = function () {
    if (!this.container) return;
    this._trackFirstInteraction();
    this._trackCtaClicks();
  };
  
  DataLayerSmbRoiCalculator.prototype._trackFirstInteraction = function () {
    const interactiveElements = [
      ...this.appCards,
      this.slider,
      this.sliderInput,
      this.viewPlansButton,
      this.contactSalesButton
    ].filter(Boolean);
  
    interactiveElements.forEach((el) => {
      el.addEventListener('click', this._onFirstInteraction, { once: true });
    });
  };
  
  DataLayerSmbRoiCalculator.prototype._onFirstInteraction = function (e) {
    if (this.interactionCaptured) return;
    this.interactionCaptured = true;
  
    let uiLocation = e.target.closest('.bandwidth-calculator__manualTabs-card') ? 'app click' :
                     e.target === this.slider ? 'employee count slider' :
                     e.target === this.sliderInput ? 'employee count input' :
                     e.target === this.viewPlansButton ? 'view plans cta' :
                     e.target === this.contactSalesButton ? 'contact sales cta' :
                     'unknown';
  
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'roiCalculatorInteraction',
      roiCalculatorInteraction: 'smb roi calculator',
      roiCalculatorSelection: 'interaction start',
      uiLocation: uiLocation
    });
  };
  
  DataLayerSmbRoiCalculator.prototype._trackCtaClicks = function () {
    const handleClick = (e, label) => {
      const employeeCount = this.sliderInput?.value || '';
      const selectedApps = Array.from(this.appCards)
        .filter(card => card.classList.contains('selected'))
        .map(card => {
          const category = card.querySelector('p')?.textContent?.trim()?.toLowerCase() || 'unknown';
          const name = card.querySelector('h4')?.textContent?.trim()?.toLowerCase() || 'unnamed';
          return `${category} - ${name}`;
        });
  
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'roiCalculatorInteraction',
        roiCalculatorInteraction: 'smb roi calculator',
        roiCalculatorSelection: label,
        employeeCount: employeeCount,
        numAppsSelected: selectedApps.length,
        appsSelectedArray: selectedApps
      });
    };
  
    if (this.viewPlansButton) {
      this.viewPlansButton.addEventListener('click', (e) => handleClick(e, 'view plans'));
    }
  
    if (this.contactSalesButton) {
      this.contactSalesButton.addEventListener('click', (e) => handleClick(e, 'contact sales'));
    }
  };
  
  export { DataLayerSmbRoiCalculator };
