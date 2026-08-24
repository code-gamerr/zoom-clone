/**
 * A function which adds click detection to document
 * and performs a prescribed action when a click is detected
 * outside of the supllied element.
 * Use an array for params.exceptionClassArray to create exceptions.
 *
 * @param  {Object}  elem A DOM element
 * @param  {Function}  name of class to search for
 * @param  {Object}  an object containing parameters
 */
export function actionOnClickOutside(element, action, params = {}) {
	let exceptionClassArray = params.exceptionClassArray || [];
	let useCapture = params.useCapture || false;

	const outsideClickListener = event => {
		if (!element.contains(event.target) && event.target.classList.length && !exceptionClassArray.includes(...event.target.classList)) {
			action();
			removeClickListener();
		}
	}

	const removeClickListener = () => {
		document.removeEventListener('click', outsideClickListener)
	}

	document.addEventListener('click', outsideClickListener, useCapture);
	element.clearListener = function () {
		removeClickListener();
	}
}

/**
 * Simple function to return an array of sibling elements
 */
export function getSiblings(elem) {
	return Array.prototype.filter.call(elem.parentNode.children, function (sibling) {
		return sibling !== elem;
	});
}

/**
 * A function which traps tabbing to modal element.
 * Escape key will close modal.
 */
export function limitKeyboardAccesibility(element, closeFunction) {
	// get all accessibile elements, put into array
	const focusableElsRaw = element.querySelectorAll(
		'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex="0"]'
	);
	const focusableEls = Array.prototype.slice.call(focusableElsRaw);
	// go through elements and pull out only the ones that are visible
	let visibleEls = [].filter.call(focusableEls, el => {
		return (el.offsetParent !== null);
	});
	// get the first and last elements
	const firstFocusableEl = visibleEls[0];
	const lastFocusableEl = visibleEls[visibleEls.length - 1];
	// set up keyboard handler
	const KEY_TAB = 9;
	const KEY_ESC = 27;
	const keyHandler = (e) => {
		// special case to return when keyhandling is disabled on this element
		if (element.disableKeyHandler) return;

		// specials key actions
		switch (e.keyCode) {
			case KEY_TAB:
				// forward tab
				if (!e.shiftKey) {
					if (document.activeElement === lastFocusableEl) {
						e.preventDefault();
						firstFocusableEl.focus();
					}
				}
				// backward tab
				else {
					if (document.activeElement === firstFocusableEl) {
						e.preventDefault();
						lastFocusableEl.focus();
					}
				}
				break;
			case KEY_ESC:
				if (closeFunction) closeFunction();
				removeKeyHandler();
				break;
			default:
				break
		}
	}
	// clear function
	const removeKeyHandler = () => {
		document.removeEventListener('keydown', keyHandler);
	}
	// attach clear function to element
	element.clearKeyHandler = () => {
		removeKeyHandler();
	}
	// attach keyboard handler to doc
	document.addEventListener('keydown', keyHandler, false);
}

/**
 * A function which traverses all parents of a given DOM element
 * and returns the first parent with a class name that matches
 * the supplied class. This matches the JavaScript "closest"
 * function which IE11 does not support.
 *
 * @param  {Object}  elem A DOM element
 * @param  {String}  name of class to search for
 * @return {Object} the closest DOM parent with matching class
 */
export function closestByClass(el, clazz) {
	// Traverse the DOM up with a while loop


	while (!el.classList.contains(clazz)) {
		// Increment the loop to the parent node
		el = el.parentNode;
		if (!el || el instanceof HTMLDocument) {
			return null;
		}
	}
	// At this point, the while loop has stopped and `el` represents the element that has
	// the class you specified in the second parameter of the function `clazz`

	// Then return the matched element
	return el;
}


/**
 * Utility functions for setting and getting cookies
 */
export function setCookie(name, value, days) {
	var expires = "";
	if (days) {
		var date = new Date();
		date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
		expires = "; expires=" + date.toUTCString();
	}
	if (typeof value === 'object') {
		// because of Safari bug handling JSON in cookies commas need to be stripped out
		let obj = {};
		for (const [key, item] of Object.entries(value)) {
			if (typeof item == 'string') obj[key] = item.replace(/,/,'U+0002C');
			else obj[key] = item;
		}
		// turn value into JSON
		value = JSON.stringify(obj);
	}
	// create cookie
	document.cookie = name + "=" + (value || "") + expires + "; path=/;SameSite=Strict";
}

export function setCookieWithDomain(cookieName, value, days, domain) {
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
      console.log('set cookie error:', err)
    }
  }  

  // Save content in localStorage with expiration
  export function saveToLocalStorage(key, content, expirationInMinutes = null) {
	    const data = {
	        content: content,
	        timestamp: new Date().getTime(),
	        expiration: expirationInMinutes ? expirationInMinutes * 60 * 1000 : null
	    };
	    localStorage.setItem(key, JSON.stringify(data));
	}

  // Retrieve content from localStorage with expiration check
  export function getFromLocalStorage(key) {
    const data = JSON.parse(localStorage.getItem(key));

    if (!data) {
        return null;
    }

    if (data.expiration !== null && (new Date().getTime() - data.timestamp) > data.expiration) {
        localStorage.removeItem(key);
        return null;
    }

    return data.content;
} 

export function getCookie(name) {
	var nameEQ = name + "=";
	var ca = document.cookie.split(';');
	// see if value is JSON
	let isJSON = function isJson(str) {
		try {
			JSON.parse(str);
		} catch (e) {
			return false;
		}
		return true;
	};
	for (var i = 0; i < ca.length; i++) {
		var c = ca[i];
		while (c.charAt(0) == ' ') c = c.substring(1, c.length);
		if (c.indexOf(nameEQ) == 0) {
			let content = c.substring(nameEQ.length, c.length);
			if (isJSON(content)) {
				content = JSON.parse(content);
				// replace commas
				for (const [key, item] of Object.entries(content)) {
					if (typeof item == 'string') content[key] = item.replace('U+0002C',',')
				}
			}
			return content;
		}
	}
	return null;
}

// Get a cookie without an exact name - Adobe cookies are unique to a machine
export function getCookieFuzzy(nameStartsWith,nameEndsWith) {
	let cookies = document.cookie.split(';');
	
	// see if value is JSON
	let isJSON = function isJson(str) {
		try {
			JSON.parse(str);
		} catch (e) {
			return false;
		}
		return true;
	};

	// Loop through the cookies
	for (var i = 0; i < cookies.length; i++) {
		var cookie = cookies[i];
		
		// Trim the cookie
		while (cookie.charAt(0) == ' ') cookie = cookie.substring(1, cookie.length);

		// Split the cookie name and value
		var cookiePair = cookie.split('=');

		// Check that we got something to work with
		if (cookiePair.length > 1)
		{
			// Get the cookie name and value
			var cookieName = cookiePair[0];
			var cookieValue = cookiePair[1];
			
			// Name comparison
			if (cookieName.startsWith(nameStartsWith) && cookieName.endsWith(nameEndsWith))
			{
				return cookieValue;
			}
		}
	}
	return null;
}

export function eraseCookie(name) {
	document.cookie = name + '=; Max-Age=-99999999;';
}

export function eraseCookieByPath(name) {
	document.cookie = `${name}=; path=/; Max-Age=-99999999;`;
}

/**
 * Convert a string to title case
 */
export function toTitleCase(str) {
	return str
		.toLowerCase()
		.split(' ')
		.map(word => word.charAt(0).toUpperCase() + word.slice(1))
		.join(' ');
};

/**
 * Validate US zip code
 */
export function validateZipCode(str, allowPlusFour) {
	let regexp;
	if (allowPlusFour) regexp = /^[0-9]{5}(?:-[0-9]{4})?$/;
	else regexp = /^[0-9]{5}?$/;
	if (regexp.test(str)) return true;
	else return false;
};

/**
 * Returns a function, that, as long as it continues to be invoked, will not
 * be triggered. The function will be called after it stops being called for
 * N milliseconds. If `immediate` is passed, trigger the function on the
 * leading edge, instead of the trailing.
 *
 * @param  {Function} func A function to call after N milliseconds
 * @param  {number} wait The number of milliseconds to wait
 * @param  {boolean} immediate Trigger the function on the leading edge instead of the trailing
 * @return {Function} A function, that, as long as it continues to be invoked, will not be triggered
 */
export function debounce(func, wait, immediate) {
	var timeout;
	return function () {
		var context = this,
			args = arguments;
		var later = function () {
			timeout = null;
			if (!immediate) func.apply(context, args);
		};
		var callNow = immediate && !timeout;
		clearTimeout(timeout);
		timeout = setTimeout(later, wait);
		if (callNow) func.apply(context, args);
	}
}


/* function to add smooth scrolling from a click event */
export function scrollAnchors(e, respond = null) {
	e.preventDefault();

	function distanceToTop(el) {
		return Math.floor((el.getBoundingClientRect().top) - 150);
	}
	var targetID = (respond) ? respond.getAttribute('href') : this.getAttribute('href');
	var targetAnchor = document.querySelector(targetID);
	if (!targetAnchor) return;
	var originalTop = distanceToTop(targetAnchor);
	
	// detect if the user is on IE11
	const isIE11 = !!window.MSInputMethodContext && !!document.documentMode;
	const agent = window.navigator.userAgent.toLowerCase();
	const isEdge = agent.indexOf("edge") > -1 ||  agent.indexOf("edg") > -1;

	if (isIE11 || isEdge) {
		window.scroll(0, originalTop);
	} else {
		window.scrollBy({
			top: originalTop,
			left: 0,
			behavior: 'smooth'
		});
	}

	var checkIfDone = setInterval(function () {

		if (distanceToTop(targetAnchor) === 0) {
			targetAnchor.tabIndex = '-1';
			targetAnchor.focus();
			console.log('scroll anchors');
			// Let's make sure the History API even exists first..
			if ('history' in window) {

				window.history.pushState('', '', targetID);

			} else {
				// Do it the old-fashioned way!
				window.location = targetID;

			}

			clearInterval(checkIfDone);
		}
	}, 100);
}

/* get browser window dimentions */
export function viewportSize() {
	const vw = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
	const vh = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0);
	return { width: vw, height: vh }
}

/* test a string for JSON and return if true */
export function tryParseJSON (jsonString) {
    try {
        var o = JSON.parse(jsonString);

        // Handle non-exception-throwing cases:
        // Neither JSON.parse(false) or JSON.parse(1234) throw errors, hence the type-checking,
        // but... JSON.parse(null) returns null, and typeof null === "object", 
        // so we must check for that, too. Thankfully, null is falsey, so this suffices:
        if (o && typeof o === "object") {
            return o;
        }
    }
    catch (e) { }

    return false;
};

// Function to remove a parameter from URL
export function removeURLParameter(url, parameter) {
    // Prefer not to use regex to avoid potential issues with special characters in parameter values
    var urlParts = url.split('?');
    if (urlParts.length >= 2) {
        var prefix = encodeURIComponent(parameter) + '=';
        var params = urlParts[1].split(/[&;]/g);

        // Reverse iteration to properly remove parameter
        for (var i = params.length; i-- > 0;) {    
            if (params[i].lastIndexOf(prefix, 0) !== -1) {  
                params.splice(i, 1);
            }
        }

        // Join back the parts
        url = urlParts[0] + (params.length > 0 ? '?' + params.join('&') : "");
        return url;
    } else {
        return url;
    }
}

export function getURLParameter(url, parameter) {
	const query = url.search
	const params = new URLSearchParams(query)
	return params[parameter] !== undefined ? params[parameter] : ''
}

export function ensureCurrencyFilterFlag(enabled) {
  let flag = document.getElementById("IsIncludeCurrencyFilter");
  if ((flag==null || !flag) && enabled=="1") {
    flag = document.createElement("input");
    flag.type  = "hidden";
    flag.id    = "IsIncludeCurrencyFilter";
	flag.value = "1";
    document.body.appendChild(flag);
  }
}

export function listenCurrencyChange(handler) {
  const flag = document.getElementById("IsIncludeCurrencyFilter");
  if (flag && flag.value === "1") {
    document.addEventListener("currencyChanged", e => {
      handler();
    });
  }
}