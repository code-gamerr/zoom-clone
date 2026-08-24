function BlockVisibilityService(response,isNewHeader) {
     // User identity role
     this.UserIdentityRole = {
        DefaultText: "",
        DefaultValue: "",
        AnonymousText: "Anonymous",
        AnonymousValue: "97af72b4-4108-4885-b753-f02a39956839",
        AuthorizedFreeText: "Authorized Free",
        AuthorizedFreeValue: "e833b0a4-49b2-4a65-8270-598b5650186f",
        AuthorizedPaidText: "Authorized Paid",
        AuthorizedPaidValue: "be0a4727-2dc2-47cf-aa36-55e9b69bb501",
        AuthorizedText: "Authorized",
        AuthorizedValue: "82c0350d-4c26-4b95-8feb-330fef53cda3"
    }

    this.userStatusKey = "userStatus"
    this.currencyKey = "currency"
    this.accountPlanTypeKey ="accountPlanType"
    this.accPubCalendarKey="__accPubCalendar"
    this.elementVisibleForAttribute = "data-user-for"
    this.restrictAccessCssClass = "authorized-access"
    
    this.userStatusCookie = "authorized-access"
    this.publicCalendarCookieKey = "public-calendar-access"
    this.currencyCookie = "_zm_currency"

    this.isNewHeader=isNewHeader;

    this.user = response || {}
    this.elementVisibleForRoles = []
    this.paidUserPlanType= ["1098","1096","42","43","119","120","12030","12025","12024","12023","12022","12021","12020","12019","12018","12017","12016","12015","12014","12013","12012","12011","12010","12009","12008","12007","12006","12005","12004","12003","12002","12001"];
    this.domain = location.hostname.split('.').reverse()[1] + '.' + location.hostname.split('.').reverse()[0]
   
    this._int()
}

BlockVisibilityService.prototype._int = function () {
    this._processUserRole()
    this._displayAuthorizedElements()
    this._removeUnauthorizedElements()
}

BlockVisibilityService.prototype._processUserRole = function () {
    let visibleRole = ""
    const userStatus=this.user[this.userStatusKey]
    if (userStatus === "authenticated") {
       visibleRole=this._getAuthenticatedUserRole()
       this.elementVisibleForRoles.push(this.UserIdentityRole.AuthorizedValue)
       this._displayAuthorizedJoinElement()
    } else if (userStatus == "unauthenticated") {
        visibleRole=this.UserIdentityRole.AnonymousValue
    }

    if (visibleRole) { 
     this.elementVisibleForRoles.push(visibleRole)
     this._setCookie(this.userStatusCookie, visibleRole, 365, this.domain)
    }
}

BlockVisibilityService.prototype._getAuthenticatedUserRole = function () {
    let visibleRole=this.UserIdentityRole.AuthorizedFreeValue
    const currentAccountPlan=`${this.user[this.accountPlanTypeKey]}`
    if(currentAccountPlan!=="undefined" && currentAccountPlan !== null){
        const isPaidUser = this.paidUserPlanType.includes(currentAccountPlan)
        visibleRole = isPaidUser ? this.UserIdentityRole.AuthorizedPaidValue : visibleRole
        const currency=this.user[this.currencyKey]
        if(currency && isPaidUser){
          this._setCookie(this.currencyCookie, currency, 365, this.domain)
          let currencyButton = document.querySelector(
            '[data-template="js-currency-content"]'
          )
         currencyButton.setAttribute('disabled', '')
         let lowerAbbreviation = currency.toLowerCase()
         let userCurrency= allCurrencyList.find(currency => currency.currencyAbbreviation.toLowerCase() === lowerAbbreviation)
         currencyButton.innerHTML = `${userCurrency.displayName} ${userCurrency.currencySymbol}`
         currencyButton.innerHTML +='<img class="module-footer-dropdown__svg" src="/dist/assets/icons/icon-triangle.svg" alt="Drop down icon">'
        }
    }
    return visibleRole;
}

BlockVisibilityService.prototype._displayAuthorizedJoinElement = function () {
  const accountPubCalendarKey = `${this.user[this.accPubCalendarKey]}`
  let isShowCalendar = false
  if (accountPubCalendarKey !== "undefined" && accountPubCalendarKey !== null) {
    isShowCalendar = accountPubCalendarKey === "true"
    if (isShowCalendar) {
      const joinElement = document.querySelector(isShowCalendar ? '.resources-nav__dropdown-joinrestricted' : '.resources-nav__join')
      if (joinElement) {
        joinElement.parentElement.classList.remove(this.restrictAccessCssClass)
        joinElement.parentElement.removeAttribute(this.elementVisibleForAttribute)
      }
    }
  }

  let joinElementToRemove = document.querySelector(isShowCalendar ? '.resources-nav__join' : '.resources-nav__dropdown-joinrestricted')
  if (joinElementToRemove) {
    joinElementToRemove.parentElement.remove()
  }

  this._setCookie(this.publicCalendarCookieKey, isShowCalendar ? "1" : "0", 365, this.domain)
}

BlockVisibilityService.prototype._displayAuthorizedElements = function () {
    if(this.elementVisibleForRoles.length===0) return
    let authorizedElementsSelectors = this.elementVisibleForRoles.map(userIdRole => `[${this.elementVisibleForAttribute}="${userIdRole}"]`).join(",")
    
    const elementsToDisplay = document.querySelectorAll(authorizedElementsSelectors)
    elementsToDisplay.forEach(function (element) {
        element.classList.remove(this.restrictAccessCssClass)
        element.removeAttribute(this.elementVisibleForAttribute)
    }, this)

  if (this.isNewHeader) {
    this._setUserProfileNewNav()

  } else {
    this._setUserProfile()
  }
}

BlockVisibilityService.prototype._removeUnauthorizedElements = function () {
    if(this.elementVisibleForRoles.length===0) return
    const unAuthorizedElementSelector = `[${this.elementVisibleForAttribute}]:not([${this.elementVisibleForAttribute}=""])`

    const elementsWithDataUserState = document.querySelectorAll(unAuthorizedElementSelector);
    elementsWithDataUserState.forEach(element => {
        element.remove()
    })
}

BlockVisibilityService.prototype._setCookie = function(cookieName, value, days, domain) {
    try{
        var expires = ""
        if (days) {
        var date = new Date()
        date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000))
        expires = "; expires=" + date.toUTCString()
        }
        if (typeof value === 'object') {
        // because of Safari bug handling JSON in cookies commas need to be stripped out
        let obj = {}
        for (const [key, item] of Object.entries(value)) {
            if (typeof item == 'string') obj[key] = item.replace(/,/,'U+0002C')
            else obj[key] = item
        }
        // turn value into JSON
        value = JSON.stringify(obj)
        }
        // create cookie
        document.cookie = cookieName + "=" + (value || "") + expires + "; path=/;secure;samesite=none;domain=." + domain    
    }
    catch(err){
      console.log('Block visibility service: set cookie error:', err)
    }
}  
  

BlockVisibilityService.prototype._setUserProfileNewNav = function () {
 const firstName = this.user?.firstName?.trim();
 const lastName = this.user?.lastName?.trim();
 const fullName = [firstName, lastName].filter(Boolean).join(' ') || '';
 const container = document.querySelector('div.nav-utils__group.nav-utils__group--profile')

const f = firstName?.trim()?.[0] || '';
const l = lastName?.trim()?.[0] || '';
  if (container && fullName != '') {
    const link = container.querySelector('.nav-utils__profile-card')

     if (link) {
    [...link.childNodes].forEach(node => {
      node.remove();
    });

    link.className ='nav-utils__profile-card';

     // Create new spans
    const initialsSpan = document.createElement('span');
    initialsSpan.className = 'nav-utils__profile-card-avatar';
    initialsSpan.textContent = f+l;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'nav-utils__profile-card-name';
    nameSpan.textContent = fullName;

    const hiddenField = document.createElement('input');
    hiddenField.type = 'hidden'
    hiddenField.className = 'visually-hidden'
    hiddenField.textContent = fullName;

    // Inject new spans before the hidden element
    link.prepend(initialsSpan, nameSpan,hiddenField);
  }
    document.querySelector('.nav-utils__profile-avatar').textContent = (f + l).toUpperCase();
  }

  }
 


BlockVisibilityService.prototype._setUserProfile = function () {
 const firstName = this.user?.firstName?.trim();
 const lastName = this.user?.lastName?.trim();
 const fullName = [firstName, lastName].filter(Boolean).join(' ') || '';
 let container = document.querySelector('li.zdcm-main-nav__list-item .zdcm-profile-picture')?.closest('li.zdcm-main-nav__list-item')

const f = firstName?.trim()?.[0] || '';
const l = lastName?.trim()?.[0] || '';
  if (container && fullName != '') {
    const firstItem = container.querySelector('.zdcm-megamenu ul li')
    const link = firstItem?.querySelector('a')
    const hidden = link?.querySelector('.visually-hidden')

     if (link && hidden) {
    // Clear existing link content except the hidden element
    [...link.childNodes].forEach(node => {
      if (node !== hidden) node.remove();
    });

    link.className ='zdcm-user-identity zdcm-resources-nav__dropdown-link';
      //  try {
      //    const isRedirectToHomePage = this.user?.hp_for_my_account === true;
      //    if (isRedirectToHomePage) {
      //      const homePageUrl = {
      //        "www.zoom.com": "https://zoom.us/myhome",
      //        "stage.zoom.com": "https://zoomdev.us/myhome",
      //        "int.zoom.com": "https://dev-integration.zoomdev.us/myhome",
      //        "ade.zoom.com": "https://dev-integration.zoomdev.us/myhome",
      //      }
      //      const currentUrl = window.location.href;
      //      const urlObj = new URL(currentUrl);
      //      const hostname = urlObj.hostname;
      //      link.href = homePageUrl[hostname] || "http://zoom.us/myhome";
      //    }
      //  } catch {

      //  }

     // Create new spans
    const initialsSpan = document.createElement('span');
    initialsSpan.className = 'zdcm-user-initials';
    initialsSpan.textContent = f+l;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'zdcm-user-name';
    nameSpan.textContent = fullName;

    // Inject new spans before the hidden element
    link.insertBefore(initialsSpan, hidden);
    link.insertBefore(nameSpan, hidden);

    hidden.textContent = fullName;
  }
    document.querySelector('.zdcm-profile-picture').textContent = (f + l).toUpperCase();
  }
  // const pic = container.querySelector('.zdcm-profile-picture');
  // const url = `https://images.zoom.us${this.user.picUrl}`

  // const img = new Image()
  // img.onload = () => (pic.style.backgroundImage = `url('${url}')`)
  // img.src = url
  }

export { BlockVisibilityService }
