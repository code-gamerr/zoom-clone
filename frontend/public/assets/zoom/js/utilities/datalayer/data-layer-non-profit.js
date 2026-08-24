function DataLayerZoomForNonProfit() {
}

DataLayerZoomForNonProfit.prototype = {
    _init: function () {
        this.zoomForNonProfit = document.querySelector(`#zoomfornonprofits`)
        this.uiLocation = 'nonprofits discount program'
        this.contentTitle = this.getContentTitle()

        if (!this.zoomForNonProfit) return
        window.extraPageLoadFields = { pageVersion: this.uiLocation }

        this.addCtaLinkClickListener()
        this.addShowMoreButtonClickListener()
        this.addFAQClickListener()
    },

    getContentTitle: function () {
        return this.zoomForNonProfit.querySelector('h3')?.innerText?.trim()?.toLowerCase()
    },

    addCtaLinkClickListener: function () {
        const ctaElements = document.querySelectorAll('#zoomfornonprofits div.fdn-copy-block__sub-title a')
        ctaElements.forEach((link) => {
            link.addEventListener('click', (event) => this.handleLinkClick(event, link))
        })
    },

    handleLinkClick: function (event, link) {
        const linkUrl = link.href?.toLowerCase() || undefined
        const linkText = link.innerText?.trim()?.toLowerCase() || undefined

        const eventData = {
            event: 'linkClick',
            linkUrl: linkUrl,
            linkText: linkText,
            uiLocation: this.uiLocation,
            contentTitle: this.contentTitle
        }

        window.dataLayer.push(eventData)
    },

    addShowMoreButtonClickListener: function () {
        const showMoreHideButton = document.querySelector('[data-cmp-is="pricingcard-standard"] button.show-more')
        if (showMoreHideButton) {
            showMoreHideButton.addEventListener('click', (event) => this.handleShowMoreButtonClick(event))
        }
    },

    handleShowMoreButtonClick: function (event) {
        let linkText = event.target?.innerHTML?.trim()?.toLowerCase()
        
        window.dataLayer.push({
            event: 'linkClick',
            linkText: linkText,
            linkUrl: undefined,
            uiLocation: this.uiLocation,
            contentTitle: this.contentTitle
        })
    },

    addFAQClickListener: function () {
        const faqButton = document.querySelectorAll('button.accordion__item-button')
        faqButton.forEach((link) => {
            link.addEventListener('click', (event) =>  this.handleFaqButtonClick(event))
        })
    },

    handleFaqButtonClick: function (event) {
        const buttonElement = event.target.closest('button')
        if (buttonElement) {
            const isExpanded = buttonElement.getAttribute('aria-expanded') === 'true'
            const faqInteraction = buttonElement.textContent?.trim()?.toLowerCase()

            window.dataLayer.push({
                event: 'faqInteraction',
                faqInteraction: faqInteraction,
                faqSelection: isExpanded ? "expand" : "collapse",
                uiLocation: "zoom for nonprofits"
            })
        }
    }
}

export { DataLayerZoomForNonProfit }
