function DataLayerFilter() {
  this.filterInteractionEvent = 'filterInteraction';
  this.filterAppliedInteraction = 'filter applied';
  this.excludeContainers = ['.fdn-aimpactcalculator-wrapper'];
  this.apiEndpoint = document.querySelector('#q')?.closest('.grid-landing-page')?.getAttribute('data-api-endpoint');
  this.uiLocation = this.apiEndpoint ? this.apiEndpoint.split('/')[2] : 'grid landing page';
  this.filterInputs = document.querySelectorAll('input[type="checkbox"], input[type="radio"], select');
  this._handleFilterChange = this._handleFilterChange.bind(this);
}

DataLayerFilter.prototype._init = function () {
  this._trackFilterInteractions();
};

DataLayerFilter.prototype._isExcludedTarget = function (el) {
  if (!el) return false;
  return this.excludeContainers.some((sel) => el.closest(sel));
};

DataLayerFilter.prototype._trackFilterInteractions = function () {
  this.filterInputs.forEach(filter => {
    if (!filter.hasEventListener) {
      filter.addEventListener('change', (event) => {
        if (this._isExcludedTarget(event.target)) return;
        if (event.target.checked || event.target.tagName === 'SELECT') {
          setTimeout(() => {
            this._handleFilterChange()
          }, 50)
        }
      });
      filter.hasEventListener = true;
    }
  });
};

DataLayerFilter.prototype._handleFilterChange = function () {
  let filtersApplied = this._getAppliedFilters();

  if (!filtersApplied || Object.keys(filtersApplied).length === 0) {
    return;
  }

  // Filter out unnecessary keys like "sort" and "ot-group-id-C000X"
  const validFilterKeys = Object.keys(filtersApplied).filter(
    key => !key.startsWith("ot-group-id") && key !== "sort"
  );

  // Extract all selected values from relevant filters
  let selectedFilters = [];
  validFilterKeys.forEach(key => {
    selectedFilters = selectedFilters.concat(filtersApplied[key]);
  });

  // Remove duplicates if the same filter is clicked multiple times
  selectedFilters = [...new Set(selectedFilters)];

  if (selectedFilters.length === 0) {
    return;
  }

  window.dataLayer.push({
    event: this.filterInteractionEvent,
    filterInteraction: this.filterAppliedInteraction,
    filtersUsed: selectedFilters, 
    uiLocation: this.uiLocation
  });
};

DataLayerFilter.prototype._getAppliedFilters = function () {
  const appliedFilters = {};
  document.querySelectorAll('input[type="checkbox"]:checked, input[type="radio"]:checked').forEach(input => {
    const filterType = input.name || 'unknown';
    if (!appliedFilters[filterType]) appliedFilters[filterType] = [];
    appliedFilters[filterType].push(input.value);
  });

  document.querySelectorAll('select').forEach(select => {
    if (select.value) {
      const filterType = select.name || 'unknown';
      if (!appliedFilters[filterType]) appliedFilters[filterType] = [];
      appliedFilters[filterType].push(select.value);
    }
  });

  return appliedFilters;
};

export { DataLayerFilter };
