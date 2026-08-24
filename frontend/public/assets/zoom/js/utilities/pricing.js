import { getCookie, getFromLocalStorage,saveToLocalStorage } from './utilities.js'
import{getFormatVal, safeToFixed ,SafeNumber,divide} from './numberFormat.js'
import{priceByMonth, separators} from './money.js'

function getApiValue(jsonData, currency,property) {
    return getCurrencyProperty(jsonData, currency, property)
}
let currencyLocale = ''
let currencyValue = ''

function getCurrencyProperty(jsonData, currency, property) {
    const currencyAbbreviation= currency?.currencyAbbreviation || "USD"
    let currencyAbb=(currencyAbbreviation=="R")?"ZAR":currencyAbbreviation
    switch (currencyAbb) {
        case 'USD':
            currencyValue = jsonData?.result?.USD[property] || ''
            currencyLocale = 'en-US'
            break
        case 'AUD':
            currencyValue = jsonData?.result?.AUD[property] || ''
            currencyLocale = 'en-AU'
            break
        case 'BRL':
            currencyValue = jsonData?.result?.BRL[property] || ''
            currencyLocale = 'pt-BR'
            break
        case 'CAD':
            currencyValue = jsonData?.result?.CAD[property] || ''
            currencyLocale = 'pt-BR'
            break
        case 'DKK':
            currencyValue = jsonData?.result?.DKK[property] || ''
            currencyLocale = 'da-DK'
            break
        case 'AED':
            currencyValue = jsonData?.result?.AED[property] || ''
            currencyLocale = 'ar-AE'
            break
        case 'HKD':
            currencyValue = jsonData?.result?.HKD[property] || ''
            currencyLocale = 'ar-AE'
            break
        case 'INR':
            currencyValue = jsonData?.result?.INR[property] || ''
            currencyLocale = 'en-IN'
            break
        case 'IDR':
            currencyValue = jsonData?.result?.IDR[property] || ''
            currencyLocale = 'id-ID'
            break
        case 'JPY':
            currencyValue = jsonData?.result?.JPY[property] || ''
            currencyLocale = 'ja-JP'
            break
        case 'MYR':
            currencyValue = jsonData?.result?.MYR[property] || ''
            currencyLocale = 'ms-MY'
            break
        case 'MXN':
            currencyValue = jsonData?.result?.MXN[property] || ''
            currencyLocale = 'es-MX'
            break
        case 'NZD':
            currencyValue = jsonData?.result?.NZD[property] || ''
            currencyLocale = 'en-NZ'
            break
        case 'NOK':
            currencyValue = jsonData?.result?.NOK[property] || ''
            currencyLocale = 'no-NO'
            break
        case 'PHP':
            currencyValue = jsonData?.result?.PHP[property] || ''
            currencyLocale = 'en-PH'
            break
        case 'PLN':
            currencyValue = jsonData?.result?.PLN[property] || ''
            currencyLocale = 'pl-PL'
            break
        case 'GBP':
            currencyValue = jsonData?.result?.GBP[property] || ''
            currencyLocale = 'en-GB'
            break
        case 'SAR':
            currencyValue = jsonData?.result?.SAR[property] || ''
            currencyLocale = 'ar-SA'
            break
        case 'SGD':
            currencyValue = jsonData?.result?.SGD[property] || ''
            currencyLocale = 'en-SG'
            break
        case 'ZAR':
            currencyValue = jsonData?.result?.ZAR[property] || ''
            currencyLocale = 'en-ZA'
            break
        case 'KRW':
            currencyValue = jsonData?.result?.KRW[property] || ''
            currencyLocale = 'ko-KR'
            break
        case 'SEK':
            currencyValue = jsonData?.result?.SEK[property] || ''
            currencyLocale = 'sv-SE'
            break
        case 'CHF':
            currencyValue = jsonData?.result?.CHF[property] || ''
            currencyLocale = 'de-CH'
            break
        case 'VND':
            currencyValue = jsonData?.result?.VND[property] || ''
            currencyLocale = 'vi-VN'
            break
        case 'EUR':
            currencyValue = jsonData?.result?.EUR[property] || ''
            currencyLocale = 'fr-FR' 
            break
        default:
            currencyValue = jsonData?.result?.USD[property] || ''
            currencyLocale = 'en-US'
            break
    }

if (currencyValue && currencyValue !== '' && Array.isArray(currencyValue) && currencyValue[0]?.price !== undefined) {
    let prices = currencyValue[0].price
    currencyValue=prices
} 
    return currencyValue
}

function convertToMonthlyPrice(rawPrice,subType) {
    const currencyPrice = divide(rawPrice,100)
    return formatToTwoDecimalPlaces(currencyPrice,subType)
}

function monthlyPriceBilledMonthly(monthlyPrice) {
    return priceByMonth(monthlyPrice,1);
}

function monthlyPriceBilledAnnually(monthlyPrice, subType) {
    return priceByMonth(monthlyPrice,12);
}

function annualPriceBilledAnnually(monthlyPrice, subType) {
    return priceByMonth(monthlyPrice,0);
}

function convertToYearlyPrice(monthlyPrice,subType) {
    const currencyPrice = divide(divide(monthlyPrice,100), 12)
    return formatToTwoDecimalPlaces(currencyPrice,subType)
}

function formatToTwoDecimalPlaces(number,subType) {
    let isJapanese=currencyLocale==='ja-JP'
   return getFormatVal(isJapanese?SafeNumber(number,2):number.toFixed(2),isJapanese,subType===1)
}

function formatNumberToString(number) {
    let numStr = number.toString()
    let [integerPart, decimalPart] = numStr.split('.')
    if (decimalPart) {
        decimalPart = decimalPart.slice(0, 2) 
    } else {
        decimalPart = '' 
    }
    let result= (decimalPart && decimalPart !== '00')? `${integerPart}.${decimalPart.padEnd(2, '0')}`:`${integerPart}`

    return parseFloat(result).toLocaleString('en-US')
}

function findCurrency(currencyAbbreviation) {
    let selectedCurrency = "usd";

    if (typeof currencyAbbreviation === "string" && currencyAbbreviation.trim() !== "") {
        selectedCurrency = currencyAbbreviation.toLowerCase();
    }
    return allCurrencyList?.find(currency => {
        const abbr = typeof currency?.currencyAbbreviation === "string"
            ? currency.currencyAbbreviation.toLowerCase()
            : "";
        return abbr === selectedCurrency;
    });
}


export function callPricingAPI() {
    const fetchOpts = {
        method: 'GET',
        credentials: 'include',
        mode: 'cors',
    }
    const currencyCookieName = "_zm_currency"
    const currencyCookieValue = getCookie(currencyCookieName)
    let currencyValue=(currencyCookieValue=="R")?"ZAR":currencyCookieValue
    let planPriceStorageName = `_zm_plan_price_${currencyValue}`
    const planPriceStorageValue = getFromLocalStorage(planPriceStorageName)

    if(planPriceStorageValue)
    {
        const body = JSON.parse(planPriceStorageValue)
        processPriceApiResponse(body)
        return
    }

    const planPriceApi= document.getElementById("plan-price-api")?.value
    if(!planPriceApi) return
    fetch(`${planPriceApi}?currency=${currencyValue}`, fetchOpts)
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok')
            }
            return response.json()
        })
        .then(body => {
            let planResponse= JSON.stringify(body)
            saveToLocalStorage(planPriceStorageName,planResponse, 15)
            processPriceApiResponse(body)
        })
        .catch(err => {
            console.error('Plan Price Request Failed:', err)
        })

       // Function to handle the response from the price API
    function processPriceApiResponse(body) {
        const pricingHtmlElements = document.querySelectorAll('.fdn-api-price');
        if (pricingHtmlElements.length === 0) return;

        const currency = findCurrency(currencyCookieValue);
        if (!currency) {
            return;
        }

        pricingHtmlElements.forEach(priceElement => {
            try {
                const pricePlan = priceElement.getAttribute('data-price');
                const priceType = parseInt(priceElement.getAttribute('data-price-type'), 10);
                const subType = parseInt(priceElement.getAttribute('data-price-sub'), 10);
                const discount = priceElement.hasAttribute('data-price-discount') ? parseFloat(priceElement.getAttribute('data-price-discount')) : undefined;

                if (!pricePlan || isNaN(priceType)) return;

                const rawPrice = getApiValue(body, currency, pricePlan);
                if (typeof rawPrice !== 'number' || isNaN(rawPrice)) return;

                let isDiscount=false;
                if (discount !== undefined && !isNaN(discount) && discount>0) {
                  let price = rawPrice * (1 - (discount / 100));
                    PriceHtml(price,isDiscount);
                    isDiscount=true;
                }

                PriceHtml(rawPrice,isDiscount);

                function PriceHtml(rawPrice, isStrikeOutPrice) {
                    if (priceType !== 0 && priceType !== 1 && priceType!==2) return;
                
                    let result;

                    switch (priceType) {
                        case 0:
                            result = monthlyPriceBilledMonthly(rawPrice);
                            break;
                        case 1:
                            result = monthlyPriceBilledAnnually(rawPrice);
                            break;
                        case 2:
                            result = annualPriceBilledAnnually(rawPrice);
                            break;
                        default:
                            result = undefined;
                            break;
                    }
                    if (!result) return;
                
                    let { decimal, integer } = result;
                    const { decimal: separatorDecimal, place } = separators;
                    let currencySymbol = (currency.currencyAbbreviation === "AED" || currency.currencyAbbreviation === "SAR") 
                        ? currency.currencyAbbreviation 
                        : currency.currencySymbol;
                
                    const formattedPrice = integer + (decimal && (subType && !isStrikeOutPrice ? `<sup>${decimal}</sup>` : decimal !== '00' ? separatorDecimal + decimal : ''));
                    let htmlString = place === 'begin' ? `${currencySymbol}${formattedPrice}` : `${formattedPrice} ${currencySymbol}`;
                
                    if (isStrikeOutPrice) {
                        let parentElement = undefined;
                        const descriptionElement = priceElement.closest('.fdn-api-price-description');
                        if (descriptionElement)
                            parentElement = descriptionElement.parentElement;
                        else
                            parentElement = priceElement.parentElement;
                        if (parentElement) {
                            if (parentElement.nextElementSibling && parentElement.nextElementSibling.tagName === 'S') {
                                parentElement.nextElementSibling.remove();
                            }
                            const clonedParent = parentElement.cloneNode(true);
                            const priceElementInClonedParent = clonedParent.querySelector('.fdn-api-price');
                          
                            if (priceElementInClonedParent) {
                                priceElementInClonedParent.removeAttribute('data-price');
                                priceElementInClonedParent.removeAttribute('data-price-type');
                                priceElementInClonedParent.removeAttribute('data-price-sub');
                                priceElementInClonedParent.removeAttribute('data-price-discount');
                            }

                            if (priceElementInClonedParent) {
                                priceElementInClonedParent.innerHTML = htmlString;
                                const sTag = document.createElement('s');
                                sTag.classList.add('fdn-pricingcard-discount')
                                sTag.innerHTML = clonedParent.innerHTML;
                                clonedParent.replaceWith(sTag);
                                parentElement.insertAdjacentElement('afterend', sTag);
                            }
                        }
                    } else {
                        priceElement.innerHTML = htmlString;
                    }
                }
                

            } catch (error) {
                console.error('Error processing price element:', error);
            }
        });
    }
}