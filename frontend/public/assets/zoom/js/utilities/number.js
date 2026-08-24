export function strip(num, precision = 15) {
    if (isNaN(num)) return NaN;
    return +parseFloat(Number(num).toPrecision(precision))
  }
  
   export function digitLength(num) {
    if (!isFinite(num)) return 0;
    const eSplit = num.toString().split(/[eE]/)
    const len = (eSplit[0].split('.')[1] || '').length - +(eSplit[1] || 0)
    return len > 0 ? len : 0
  }
  
   export function float2Fixed(num) {
    if (num.toString().indexOf('e') === -1) {
      return Number(num.toString().replace('.', ''))
    }
    const dLen = digitLength(num)
    return dLen > 0 ? strip(Number(num) * Math.pow(10, dLen)) : Number(num)
  }
  
   export function times(num1, num2) {
    const num1Changed = float2Fixed(num1)
    const num2Changed = float2Fixed(num2)
    const baseNum = digitLength(num1) + digitLength(num2)
    const leftValue = num1Changed * num2Changed
    return leftValue / Math.pow(10, baseNum)
  }
  
   export function divide(num1, num2) {
    const num1Changed = float2Fixed(num1)
    const num2Changed = float2Fixed(num2)
    return times(num1Changed / num2Changed, strip(Math.pow(10, digitLength(num2) - digitLength(num1))))
  }
  
  const originalToFixed = Number.prototype.toFixed;
  window.originalToFixed = originalToFixed;
  
   export function safeToFixed(num, decimal) {
    try {
      if (isNaN(num) || isNaN(decimal) || typeof decimal !== 'number') {
        return (Number.prototype.originalToFixed || originalToFixed).call(num, decimal);
      }
  
      const base = Math.pow(10, decimal);
      let result = divide(Math.round(Math.abs(times(num, base))), base);
  
      if (num < 0 && result !== 0) {
        result = times(result, -1);
      }
  
      const [intPart, decimalPart = ""] = result.toString().split(".");
  
      const paddedDecimal = decimalPart.length >= decimal
        ? decimalPart
        : decimalPart + '0'.repeat(decimal - decimalPart.length);
  
      return decimal > 0
        ? `${intPart}.${paddedDecimal}`
        : intPart;
    } catch (e) {
      console.warn("safeToFixed error", { num, decimal, error: e });
      return (Number.prototype.originalToFixed || originalToFixed).call(num, decimal);
    }
  }
  
   export function rewriteNumberToFixed() {
    if (!Number.prototype.originalToFixed) {
      Number.prototype.originalToFixed = Number.prototype.toFixed;
    }
    Number.prototype.toFixed =  function (decimal) {
      return safeToFixed(this.valueOf(), decimal);
    };
  }