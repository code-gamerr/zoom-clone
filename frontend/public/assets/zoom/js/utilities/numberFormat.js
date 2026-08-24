import { getCookie } from "./utilities.js";

function strip (num, precision = 15) {
  return +parseFloat(Number(num).toPrecision(precision));
}

function digitLength (num) {
  const eSplit = num.toString().split(/[eE]/);
  const len = (eSplit[0].split('.')[1] || '').length - +(eSplit[1] || 0);
  return len > 0 ? len : 0;
}

function float2Fixed (num) {
  if (num.toString().indexOf('e') === -1) {
    return Number(num.toString().replace('.', ''));
  }
  const dLen = digitLength(num);
  return dLen > 0 ? strip(Number(num) * Math.pow(10, dLen)) : Number(num);
}

function safeToFixed (num, decimal) {
  const base = Math.pow(10, decimal);
  let result = divide(Math.round(Math.abs(times(num, base))), base);

  if (num < 0 && result !== 0) {
    result = times(result, -1);
  }

  return result;
}

function SafeNumber(value, needCeil, multiplier = 1){
  if (isNaN(value)) {
    throw new Error('Invalid number');
  }
  let initialValue = Number(value);
  needCeil && (initialValue = Math.ceil(initialValue));
  value = initialValue * multiplier;

  return value;
}

function times (num1, num2) {
  const num1Changed = float2Fixed(num1);
  const num2Changed = float2Fixed(num2);
  const baseNum = digitLength(num1) + digitLength(num2);
  const leftValue = num1Changed * num2Changed;
  return leftValue / Math.pow(10, baseNum);
}

function divide (num1, num2) {
  const num1Changed = float2Fixed(num1);
  const num2Changed = float2Fixed(num2);
  return times(num1Changed / num2Changed, strip(Math.pow(10, digitLength(num2) - digitLength(num1))));
}

function getLanguageFromURL() {
  try{
  const url = window.location.pathname; 
  const parts = url.split('/'); 
  return parts.length > 1 ? parts[1] : null; 
  }
  catch{
    return "en";
  }
}

function getSeparatorConfig(language){
  const langMapping = {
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

  if(!language){
    let currentLanguage=getLanguageFromURL()
    if(currentLanguage){
      language = langMapping[currentLanguage] 
    }
  }

  if(!language){
    language='en-US'
  }

 let separatorConfig={
    'en-US': { decimal: '.', commaStyle: ',', place: 'begin', space: false },
    'en-GB': { decimal: '.', commaStyle: ',', place: 'begin', space: false },
    'zh-CN': { decimal: '.', commaStyle: ',', place: 'end', space: true ,specialSymbol: true },
    'es-ES': { decimal: ',', commaStyle: '.', place: 'end', space: true },
    'fr-FR': { decimal: ',', commaStyle: ' ', place: 'end', space: true },
    'jp-JP': { decimal: '.', commaStyle: ',', place: 'begin', space: false },
    'de-DE': { decimal: ',', commaStyle: '.', place: 'end', space: true },
    'pt-PT': { decimal: ',', commaStyle: '.', place: 'begin', space: true },
    'ru-RU': { decimal: ',', commaStyle: ' ', place: 'end', space: true ,specialSymbol: true },
    'zh-TW': { decimal: '.', commaStyle: ',', place: 'end', space: true ,specialSymbol: true },
    'ko-KO': { decimal: '.', commaStyle: ',', place: 'begin', space: false },
    'it-IT': { decimal: ',', commaStyle: '.', place: 'begin', space: true },
    'vi-VN': { decimal: ',', commaStyle: '.', place: 'begin', space: true },
  }
  return separatorConfig[language] || { decimal: '.', commaStyle: ',', place: 'begin', space: false }
}

function toThousands(num,dot){
  return (num || 0).toString().replace(/(\d)(?=(?:\d{3})+$)/g, '$1'+dot);
}

function getFormatVal(val, noFractionalPart,subType){
  if (isNaN(+val)) return val.toString();
  var separators = getSeparatorConfig(getCookie("_zm_lang"));
  var moneySplit = val.toString().split('.');
  var formatIntegerPart = toThousands(moneySplit[0], separators['commaStyle']);
  if (noFractionalPart) {
   return formatIntegerPart;
  }

  let decimal=moneySplit[1];
  if(subType){
    return formatIntegerPart + (decimal ?`<sup>${decimal}</sup>` : '');
  }
  return formatIntegerPart + (decimal && decimal!=='00' ? separators['decimal'] + decimal : '');
}

export {
  strip,
  digitLength,
  float2Fixed,
  safeToFixed,
  times,
  divide,
  getFormatVal,
  SafeNumber
};
