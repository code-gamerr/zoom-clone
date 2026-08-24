const STORAGE_KEY = "zoom-clone-cookie-consent";

function consentAccepted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "accepted";
  } catch {
    return false;
  }
}

function persistConsent(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* ignore private mode */
  }
}

function openPreferencesPanel() {
  let panel = document.getElementById("clone-cookie-preferences");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "clone-cookie-preferences";
    panel.className = "clone-cookie-preferences";
    panel.innerHTML = `
      <div class="clone-cookie-preferences__dialog" role="dialog" aria-modal="true" aria-label="Cookie Preferences">
        <button type="button" class="clone-cookie-preferences__close" aria-label="Close cookie preferences">&times;</button>
        <h2 class="clone-cookie-preferences__title">Cookie Preferences</h2>
        <p class="clone-cookie-preferences__text">
          This local clone stores a simple consent flag only. No third-party tracking cookies are loaded.
        </p>
        <div class="clone-cookie-preferences__actions">
          <button type="button" class="clone-cookie-preferences__accept">Accept all</button>
          <button type="button" class="clone-cookie-preferences__reject">Reject non-essential</button>
        </div>
      </div>
    `;
    document.body.appendChild(panel);

    panel.addEventListener("click", (event) => {
      if (event.target === panel) closePreferencesPanel();
    });
    panel.querySelector(".clone-cookie-preferences__close")?.addEventListener("click", closePreferencesPanel);
    panel.querySelector(".clone-cookie-preferences__accept")?.addEventListener("click", () => {
      acceptCookies();
      closePreferencesPanel();
    });
    panel.querySelector(".clone-cookie-preferences__reject")?.addEventListener("click", () => {
      persistConsent("rejected");
      dismissBanner();
      closePreferencesPanel();
    });
  }

  panel.hidden = false;
  document.body.classList.add("clone-cookie-panel-open");
}

function closePreferencesPanel() {
  const panel = document.getElementById("clone-cookie-preferences");
  if (panel) panel.hidden = true;
  document.body.classList.remove("clone-cookie-panel-open");
}

function dismissBanner() {
  document.getElementById("clone-cookie-banner")?.remove();
}

function acceptCookies() {
  persistConsent("accepted");
  dismissBanner();
}

function ensureFloatingButton() {
  if (document.getElementById("clone-cookie-floating")) return;

  const button = document.createElement("button");
  button.id = "clone-cookie-floating";
  button.type = "button";
  button.className = "clone-cookie-floating ot-floating-button";
  button.setAttribute("aria-label", "Cookie settings");
  button.setAttribute("title", "Cookies Settings");
  button.innerHTML = `
    <span class="clone-cookie-floating__icon" aria-hidden="true"></span>
  `;
  button.addEventListener("click", openPreferencesPanel);
  document.body.appendChild(button);
}

function bindFooterTriggers() {
  document.querySelectorAll(".ot-sdk-show-settings").forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      openPreferencesPanel();
    });
  });
}

/** Local OneTrust-style privacy control — floating icon only (matches zoom.com viewport). */
export function initCookieConsentStub() {
  ensureFloatingButton();
  bindFooterTriggers();
}
