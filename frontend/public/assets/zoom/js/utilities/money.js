import { getCookie } from './utilities.js'
import { rewriteNumberToFixed } from './number.js';

export const separatorConfig = {
  'en-US': { decimal: '.', commaStyle: ',', place: 'begin', space: false },
  'en-GB': { decimal: '.', commaStyle: ',', place: 'begin', space: false },
  'zh-CN': { decimal: '.', commaStyle: ',', place: 'end', space: true, specialSymbol: true },
  'es-ES': { decimal: ',', commaStyle: '.', place: 'end', space: true },
  'fr-FR': { decimal: ',', commaStyle: ' ', place: 'end', space: true },
  'jp-JP': { decimal: '.', commaStyle: ',', place: 'begin', space: false },
  'de-DE': { decimal: ',', commaStyle: '.', place: 'end', space: true },
  'pt-PT': { decimal: ',', commaStyle: '.', place: 'begin', space: true },
  'ru-RU': { decimal: ',', commaStyle: ' ', place: 'end', space: true, specialSymbol: true },
  'zh-TW': { decimal: '.', commaStyle: ',', place: 'end', space: true, specialSymbol: true },
  'ko-KO': { decimal: '.', commaStyle: ',', place: 'begin', space: false },
  'it-IT': { decimal: ',', commaStyle: '.', place: 'begin', space: true },
  'vi-VN': { decimal: ',', commaStyle: '.', place: 'begin', space: true },
};

export const langMapping = {
  'en': 'en-US',
  'es': 'es-ES',
  'fr': 'fr-FR',
  'de': 'de-DE',
  'zh': 'zh-CN',
  'jp': 'jp-JP',
  'pt': 'pt-PT',
  'ru': 'ru-RU',
  'ko': 'ko-KO',
  'it': 'it-IT',
  'vi': 'vi-VN',
};
export const NO_DECIMAL_CURRENCIES = ['VND'];

export const CURRENCY_COOKIE_KEY = '_zm_currency';

export const NEED_REMOVE_DECIMAL_CURRENCY = ['JPY', 'INR', 'VND'];

export const getLanguageFromURL = () => window.location.pathname?.split('/')[1] || null;
/**
   *
   * @param {String: en-US | en-GB | zh-CN | zh-TW | es-ES | jp-JP | de-DE | pt-PT | ru-RU | ko-KO | it-IT | vi-VN } language
   *
   */
export const getSeparatorConfig = language => {
  if (!language) language = langMapping[getLanguageFromURL()] || 'en-US';
  return separatorConfig[language || 'en-US'] || { decimal: '.', commaStyle: ',', place: 'begin', space: false };
};

export const separators = getSeparatorConfig((getCookie('_zm_lang')));

export const toThousands = (num, comma = separators['commaStyle']) => {
  return (num || 0).toString().replace(/(\d)(?=(?:\d{3})+$)/g, `$1${comma}`);
};
export const getEffectiveCurrency = () => {
  const currency = getCookie(CURRENCY_COOKIE_KEY);
  return currency || 'USD';
};

/**
 *
 * @param {String: USD | AUD | EUR | GBP | JPY | CAD | CNY} currency
 *
 */
export const getCurrencySymbol = currency => {
  switch (currency) {
    case 'USD':
      return '$';
    case 'AUD':
      return 'A$';
    case 'EUR':
      return '\u20AC';
    case 'GBP':
      return '\u00A3';
    case 'JPY':
      return '\uFFE5';
    case 'CAD':
      return 'CAD';
    case 'CNY':
      return '\uFFE5';
    case 'INR':
      return '₹';
    case 'NZD':
      return 'NZ$';
    case 'SAR':
      return 'SAR';
    case 'ZAR':
      return 'R';
    case 'AED':
      return 'AED';
    default:
      return window.SB?.getCurrencySymbol(currency) ?? currency;
  }
};

/**
 *
 * @param amount
 * @param options {TransferMoneyOptionsBean}
 * @return {number}
 */
export const getDecimalsWithCurrency = (amount, options = {}) => {
  if (isNaN(+amount)) return 0;

  const { fixedLength = 2, needRemoveDecimal = true } = options;

  if (!needRemoveDecimal) return fixedLength;

  const currency = getEffectiveCurrency();

  return NEED_REMOVE_DECIMAL_CURRENCY.includes(currency) ? 0 : fixedLength;
};

export class PriceHandler {
  #priceInCents
  #billingCycle
  #options

  // export values
  currency = {
    symbol: '',
    place: 'begin'
  }
  integer = ''
  decimal = ''
  constructor (priceInCents, billingCycle, options) {
    this.#priceInCents = priceInCents;
    this.#billingCycle = billingCycle;
    this.#options = options;
  }
  static of (priceInCents, billingCycle, options) {
    return new PriceHandler(priceInCents, billingCycle, options);
  }
  build () {
    return this.currencyWrapper().priceWrapper();
  }
  currencyWrapper () {
    const { place } = separators;
    this.currency = {
      place: place
    };
    return this;
  }
  priceWrapper () {
    rewriteNumberToFixed();
    const priceInCents = this.#priceInCents;
    // Nan check
    if (isNaN(priceInCents)) {
      this.integer = priceInCents.toString();
      this.decimal = '';
      return this;
    }
    const options = this.#options;
    // get dollar amount, cents / 100
    const amount = priceInCents / 100;
    const { forceDiff = false } = options;
    let currencyFixedLength = 2;
    const isNoDecimalCurrencies = NO_DECIMAL_CURRENCIES.indexOf(getEffectiveCurrency()) !== -1;
    currencyFixedLength = isNoDecimalCurrencies ? 0 : getDecimalsWithCurrency(priceInCents, options);
    let fixedDollars = amount.toFixed(currencyFixedLength);
    if (forceDiff && parseInt(fixedDollars) === parseFloat(fixedDollars)) {
      fixedDollars = amount.toFixed(0);
    }
    const { commaStyle } = separators;

    if(this.#billingCycle===12){
      const divide = 12;
      // transfer all to monthly price
      fixedDollars = (fixedDollars / divide).toFixed(currencyFixedLength);
    }
    const moneySplitByMonth = fixedDollars.split('.');
    const [integerPartByMonth, decimalPartByMonth = ''] = moneySplitByMonth;
    this.integer = `${toThousands(integerPartByMonth, commaStyle)}`;
    this.decimal = decimalPartByMonth;
    return this;
  }
}

export const priceByMonth = (priceInCents = 0, billingCycle = 12, options = {}) => {
  return PriceHandler
    .of(priceInCents, billingCycle, options)
    .build();
};
