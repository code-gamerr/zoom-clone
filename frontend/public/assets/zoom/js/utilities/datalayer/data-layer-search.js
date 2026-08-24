function DataLayerSearch() {
  this.searchIntractionEvent = 'searchInteraction'
  this.searchValueEvent = 'search'
  this.searchBarClickIntraction = 'search bar clicked'
  this.clearSearchIntraction = 'clear search'
  this.coveoSearchLabel = 'coveo search'
  this.searchBox = document.querySelector('#q')
  this.apiEndpoint = document.querySelector('#q')?.closest('.grid-landing-page')?.getAttribute('data-api-endpoint')
  this.clearSearch = document.querySelector('.grid-landing-page__text-input__search-icon--close')
  this.resultCount = 0
  this.uiLocation = (this.apiEndpoint) ? this.apiEndpoint.split('/')[2] : 'grid landing page'
  this.coveoSearchBox = document.querySelector('.FlyoutButton')
  this.coveoSearchInput = document.querySelector('.magic-box-input input')
  this.coveoClearSearch = document.querySelector('.magic-box-icon')
  this.coveoSearchIcon = document.querySelector('.CoveoSearchButton')
  this.coveoSearchPageInput = document.querySelector('main .magic-box-input input')
  this.coveoPageClearSearch = document.querySelector('main .magic-box-icon')
  this.coveoPageSearchIcon = document.querySelector('main .CoveoSearchButton')
}
DataLayerSearch.prototype._init = function () {
  this._searchClick()
}

DataLayerSearch.prototype._updateDataLayerWithCardCount = function (resultCount) {  if (resultCount && !isNaN(resultCount)) {    this.resultCount = parseInt(resultCount)  }
  if (this.searchBox.value) {
    let eventData = {
      event: this.searchValueEvent,
      searchTermUsed: this.searchBox.value,
      numResults: this.resultCount,
      uiLocation: this.uiLocation
    }
    window.dataLayer.push(eventData)
  }}

DataLayerSearch.prototype._searchClickIntraction = function (searchBoxClick, searchBarClickIntraction, uiLocation) {
  if (searchBoxClick != null) {
    searchBoxClick.addEventListener('click', () => {
        let eventData = {
          event: this.searchIntractionEvent,
          searchInteraction: searchBarClickIntraction,
          uiLocation: uiLocation
        }
        window.dataLayer.push(eventData)
    })
  }
}

DataLayerSearch.prototype._searchValueIntraction = function (searchElementClick, searchTerm, uiLocation) {
  if (searchElementClick != null) {
    searchElementClick.addEventListener('click', () => {
      let eventData = {
        event: this.searchValueEvent,
        searchTermUsed: searchTerm?.value,
        uiLocation: uiLocation
      }
      window.dataLayer.push(eventData)
    })
  }
}

DataLayerSearch.prototype._searchValueIntractionByPressEnter = function (searchElementClick, searchTerm, uiLocation) {
  if (searchElementClick != null) {
    searchElementClick.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.keyCode === 13) {
        let eventData = {
          event: this.searchValueEvent,
          searchTermUsed: searchTerm?.value,
          uiLocation: uiLocation
        }
        window.dataLayer.push(eventData)
      }
    })
  }
}
DataLayerSearch.prototype._searchClick = function () {
  try {
 
    this._searchClickIntraction(this.searchBox,this.searchBarClickIntraction,this.uiLocation)

    this._searchClickIntraction(this.clearSearch,this.clearSearchIntraction,this.uiLocation)

    this._searchClickIntraction(this.coveoSearchBox,this.searchBarClickIntraction, this.coveoSearchLabel)

    this._searchClickIntraction(this.coveoSearchInput,this.searchBarClickIntraction, this.coveoSearchLabel)

    this._searchClickIntraction(this.coveoSearchPageInput, this.searchBarClickIntraction, this.coveoSearchLabel)

    this._searchValueIntractionByPressEnter(this.coveoSearchInput, this.coveoSearchInput, this.coveoSearchLabel)

    this._searchValueIntractionByPressEnter(this.coveoSearchPageInput, this.coveoSearchPageInput, this.coveoSearchLabel)

    this._searchClickIntraction(this.coveoClearSearch,this.clearSearchIntraction, this.coveoSearchLabel)

    this._searchClickIntraction(this.coveoPageClearSearch,this.clearSearchIntraction, this.coveoSearchLabel)

    this._searchValueIntraction(this.coveoSearchIcon,this.coveoSearchInput, this.coveoSearchLabel)

    this._searchValueIntraction(this.coveoPageSearchIcon, this.coveoSearchPageInput, this.coveoSearchLabel)

    document.addEventListener("click", function (e) {
      const target = e.target.closest(".magic-box-suggestion");
      if (target) {
        let eventData = {
          event: 'search',
          searchTermUsed: target.getAttribute('aria-label'),
          uiLocation: 'coveo search'
        }
        window.dataLayer.push(eventData)
      }
    });
  }
  catch (e) { }
}
export { DataLayerSearch }
