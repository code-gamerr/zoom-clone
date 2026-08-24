import { setCookieWithDomain, setCookie } from '../../../js/utilities/utilities.js'
import { callPricingAPI } from '../../../js/utilities/pricing.js'

class FooterV1 {
    constructor(el) {
        this.el = el;
        this.domMap = {
            titles: this.el.querySelectorAll(".zdcm-module-footer-nav__title"),
            dropdown: this.el.querySelectorAll('.zdcm-module-footer-dropdown')
        };
        this.accordionClickHandlers = [];
        
        this.isMobile = window.innerWidth <= 1024;
        
        this.footerAccordion();
        this.openDropdown();
        
        const languageBtn = this.el.querySelectorAll('.zdcm-module-footer-dropdown__btn[data-template="js-language-content"], .zdcm-module-footer-dropdown__btn[data-template="js-language-mobile-content"]');
        const currencyBtn = this.el.querySelectorAll('.zdcm-module-footer-dropdown__btn[data-template="js-currency-content"], .zdcm-module-footer-dropdown__btn[data-template="js-currency-mobile-content"]');
        languageBtn.forEach((btn) => {
            btn.addEventListener('click', () => this.bindDropdownLogic());
        });
        currencyBtn.forEach((btn) => {
            btn.addEventListener('click', () => this.bindDropdownLogic());
        });
        
        document.addEventListener("currencySync", (data) => this.onChangeCurrencyD(data));
        if (typeof allCurrencyList !== 'undefined' && allCurrencyList) {
            let currencyCurrency = allCurrencyList.find(currency => currency.isSelected == true);
            if (currencyCurrency) {
                this.setCurrencyCookie(currencyCurrency?.currencyAbbreviation);
            }
        }
        
        window.addEventListener("resize", this.handleResize.bind(this));
    }

    footerAccordion() {
        if (window.innerWidth > 1024) {
            this.domMap.titles.forEach((title) => {
                const panel = title.nextElementSibling;
                title.classList.remove("active");
                
                if (panel && panel.classList.contains("zdcm-module-footer-nav__panel")) {
                    panel.style.maxHeight = "";
                    panel.style.opacity = "";
                    panel.style.overflow = "";
                    panel.style.transition = "";
                    panel.style.marginBottom = "";
                    panel.style.display = "";
                }
            });
        } else {
            this.domMap.titles.forEach((title) => {
                const clonedTitle = title.cloneNode(true);
                title.parentNode.replaceChild(clonedTitle, title);
            });
            
            this.domMap.titles = this.el.querySelectorAll(".zdcm-module-footer-nav__title");
            
            this.domMap.titles.forEach((title, index) => {
                const panel = title.nextElementSibling;

                if (panel && panel.classList.contains("zdcm-module-footer-nav__panel")) {
                    panel.style.overflow = "hidden";
                    panel.style.transition = "max-height 0.4s ease, opacity 0.3s ease";
                    
                    if (index === 0) {
                        title.classList.add("active");
                        panel.style.maxHeight = panel.scrollHeight + "px";
                        panel.style.opacity = "1";
                        panel.style.marginBottom = '40px';
                    } else {
                        title.classList.remove("active");
                        panel.style.maxHeight = "0px";
                        panel.style.opacity = "0";
                        panel.style.marginBottom = '0px';
                    }
                }
                const clickHandler = (e) => {
                    e.preventDefault();

                    const isAlreadyOpen = title.classList.contains("active");
                    this.domMap.titles.forEach((t) => {
                        const otherPanel = t.nextElementSibling;
                        if (t !== title) {
                            t.classList.remove("active");
                            if (otherPanel && otherPanel.classList.contains("zdcm-module-footer-nav__panel")) {
                                otherPanel.style.maxHeight = "0px";
                                otherPanel.style.opacity = "0";
                                otherPanel.style.marginBottom = '0px';
                            }
                        }
                    });
                    const currentPanel = title.nextElementSibling;
                    
                    if (currentPanel && currentPanel.classList.contains("zdcm-module-footer-nav__panel")) {
                        if (isAlreadyOpen) {
                            title.classList.remove("active");
                            currentPanel.style.maxHeight = "0px";
                            currentPanel.style.opacity = "0";
                            currentPanel.style.marginBottom = '0px';
                        } else {
                            title.classList.add("active");
                            currentPanel.style.maxHeight = currentPanel.scrollHeight + "px";
                            currentPanel.style.opacity = "1";
                            currentPanel.style.marginBottom = '40px';
                        }
                    }
                };
                
                title.addEventListener("click", clickHandler);
            });
        }
    }

    openDropdown() {
        this.domMap.dropdown.forEach((button) => {
            button.addEventListener('click', (event) => {
                event.stopPropagation(); 

                const targetId = button.getAttribute('data-target');
                const dropdown = document.getElementById(targetId);
                const parent = button.closest('.zdcm-module-footer-dropdown');

                if (parent) {
                    parent.classList.toggle('open');

                    document.querySelectorAll('.zdcm-module-footer-dropdown').forEach(drop => {
                        if (drop !== parent) {
                            drop.classList.remove('open');
                        }
                    });
                }
            });
        });

        // Handle click outside to close all dropdowns
        document.addEventListener('click', (event) => {
            const isInsideDropdown = event.target.closest('.zdcm-module-footer-dropdown');
            if (!isInsideDropdown) {
                document.querySelectorAll('.zdcm-module-footer-dropdown').forEach(drop => {
                    drop.classList.remove('open');
                });
            }
        });
    }

    handleResize() {
        requestAnimationFrame(() => {
            const newIsMobile = window.innerWidth <= 1024;
            if (newIsMobile !== this.isMobile) {
                this.isMobile = newIsMobile; 
                this.footerAccordion(); 
            }
        });
    }

    bindDropdownLogic() {
        const languageLinks = document.querySelectorAll(
            '#js-language-content .zdcm-module-footer-dropdown__link, #js-language-mobile-content .zdcm-module-footer-dropdown__link'
        );
        
        languageLinks.forEach(link => {
            link.addEventListener('click', e => {
                const locale = link.getAttribute('data-locale');
                if (locale) {
                    this.setLanguageCookie(locale);
                    
                    languageLinks.forEach(l => {
                        if (l.getAttribute('data-locale') === locale) {
                            l.classList.add('active');
                        } else {
                            l.classList.remove('active');
                        }
                    });
                }
            });
        });
        
        const currencyItems = document.querySelectorAll(
            '#js-currency-content .zdcm-module-footer-dropdown__item, #js-currency-mobile-content .zdcm-module-footer-dropdown__item'
        );
        
        currencyItems.forEach((item) => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const currency = item.getAttribute('data-currency-value');
                if (currency) {
                    document.dispatchEvent(new CustomEvent("currencySync", { 
                        detail: { currency },    
                        bubbles: true 
                    }));
                }
            });
        });
    }

    onChangeCurrencyD(data) {
        try {
            let currencyAbbreviation = data.detail.currency;
            let currency = currencyAbbreviation;
            
            const currencyItems = document.querySelectorAll(
                '#js-currency-content .zdcm-module-footer-dropdown__item, #js-currency-mobile-content .zdcm-module-footer-dropdown__item'
            );
            
            let item = [...currencyItems].find(li => li.id === currencyAbbreviation);
            
            if (!item) {
                console.warn('Currency item not found:', currencyAbbreviation);
                return;
            }
            
            const button = item.querySelector('.zdcm-module-footer-dropdown__link');
            const currencyButtons = document.querySelectorAll('[data-template="js-currency-content"], [data-template="js-currency-mobile-content"]');

            if (button && currencyButtons.length > 0) {
                document
                    .querySelectorAll('#js-currency-content .zdcm-module-footer-dropdown__link, #js-currency-mobile-content .zdcm-module-footer-dropdown__link')
                    .forEach((el) => el.classList.remove('active'));

                button.classList.add('active');

                currencyButtons.forEach((currencyButton) => {
                    currencyButton.innerHTML = `${button.innerText}<img class="zdcm-module-footer-dropdown__svg" src="https://media.zoom.com/images/assets/CaretDown.svg/Zz0wMWM5Y2RjYzUzMjMxMWYwYjJjY2IyYTMwMzI4ZmQzZQ==">`;
                });
            }

            if (currency) {
                this.setCurrencyCookie(currency);
                
                const flag = document.querySelector("#IsIncludeCurrencyFilter");
                if (flag && flag.value === "1") {
                    document.dispatchEvent(new CustomEvent("currencyChanged", { detail: { currency } }));
                } else {
                    callPricingAPI();
                }

                const allPrices = [
                    ...document.querySelectorAll('.fdn-pricing-card__price-container'),
                    ...document.querySelectorAll('.fdn-event-card__price'),
                    ...document.querySelectorAll('.fdn-expanding-card__price')
                ];

                allPrices.forEach((price) => {
                    if (price.dataset.currencyValue === currency) {
                        price.classList.add('active');
                    } else {
                        price.classList.remove('active');
                    }
                });
            }
        } catch (error) {
            console.error('Error in onChangeCurrencyD:', error);
        }
    }

    setCurrencyCookie(currencyAbbreviation) {
        try {
            const currencyCookie = "_zm_currency";
            let domain;
            
            if (location.hostname.includes('.')) {
                const parts = location.hostname.split('.');
                domain = parts[parts.length - 2] + '.' + parts[parts.length - 1];
            } else {
                domain = location.hostname;
            }
            
            setCookieWithDomain(currencyCookie, currencyAbbreviation, 365, domain);
        } catch (error) {
            console.error('Error setting currency cookie:', error);
        }
    }

    setLanguageCookie(languageCode) {
        try {
            const languageCookie = "_zm_lang";
            setCookie(languageCookie, languageCode, 365);
        } catch (error) {
            console.error('Error setting language cookie:', error);
        }
    }
}

export default FooterV1;

