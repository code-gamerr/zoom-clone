/* Lazy-load images and picture sources using IntersectionObserver */
(function () {
  "use strict";

  var observer = null;

  function applyImage(img) {
    if (!img || img.dataset.lazyLoaded === "true") return;

    var dataSrc = img.getAttribute("data-src");
    var dataSrcset = img.getAttribute("data-srcset");
    var dataSizes = img.getAttribute("data-sizes");

    if (dataSrcset) img.setAttribute("srcset", dataSrcset);
    if (dataSizes) img.setAttribute("sizes", dataSizes);
    if (dataSrc) {
      img.setAttribute("src", dataSrc);
      img.loading = "eager";
      img.removeAttribute("loading");
    }

    img.removeAttribute("data-src");
    img.removeAttribute("data-srcset");
    img.removeAttribute("data-sizes");
    img.dataset.lazyLoaded = "true";
    // Zoom CSS uses `img.lazy-loaded { filter: blur(0) }` (not is-lazy-loaded).
    img.classList.add("lazy-loaded");
    img.classList.add("is-lazy-loaded");
  }

  function applyPicture(picture) {
    if (!picture || picture.dataset.lazyLoaded === "true") return;

    var sources = picture.querySelectorAll("source");
    for (var i = 0; i < sources.length; i += 1) {
      var source = sources[i];
      var dataSrcset = source.getAttribute("data-srcset");
      var dataSizes = source.getAttribute("data-sizes");

      if (dataSrcset) source.setAttribute("srcset", dataSrcset);
      if (dataSizes) source.setAttribute("sizes", dataSizes);

      source.removeAttribute("data-srcset");
      source.removeAttribute("data-sizes");
    }

    var img = picture.querySelector("img");
    if (img) applyImage(img);

    picture.dataset.lazyLoaded = "true";
  }

  function reveal(el) {
    if (!el) return;
    if (el.tagName === "IMG") {
      applyImage(el);
      return;
    }
    if (el.tagName === "PICTURE") {
      applyPicture(el);
    }
  }

  function revealInside(container) {
    if (!container) return;
    if (
      container.matches &&
      (container.matches("[data-lazy='img']") || container.matches("[data-lazy='picture']"))
    ) {
      reveal(container);
    }

    var lazyChildren = container.querySelectorAll
      ? container.querySelectorAll("[data-lazy='img'], [data-lazy='picture']")
      : [];
    for (var i = 0; i < lazyChildren.length; i += 1) {
      reveal(lazyChildren[i]);
      if (observer) observer.unobserve(lazyChildren[i]);
    }
  }

  function bindAccordionAndTabLazyLoad() {
    // On tab/accordion switch, target media may become visible without a new IO callback.
    document.addEventListener("click", function (event) {
      var target = event.target;
      if (!target || !target.closest) return;

      var trigger = target.closest(
        ".js-accordion-trigger, .fdn-zdcm-feature-accordion__tab, [role='tab']"
      );
      if (!trigger) return;

      window.setTimeout(function () {
        var root =
          trigger.closest(".fdn-zdcm-feature-accordion") ||
          trigger.closest("[role='tablist']") ||
          document;
        revealInside(root);
      }, 380);
    });
  }

  function bindPanelVisibilityObserver() {
    if (!("MutationObserver" in window)) return;

    var observerConfig = {
      attributes: true,
      subtree: true,
      attributeFilter: ["class", "aria-hidden", "hidden"],
    };

    var mutationObserver = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i += 1) {
        var target = mutations[i].target;
        if (!target || !target.querySelectorAll) continue;

        var hidden =
          target.getAttribute("aria-hidden") === "true" ||
          target.hasAttribute("hidden") ||
          target.classList.contains("is-accordion-panel") && !target.classList.contains("is-open");

        if (hidden) continue;
        if (target.querySelector("[data-lazy='img'], [data-lazy='picture']")) {
          revealInside(target);
        }
      }
    });

    mutationObserver.observe(document.body, observerConfig);
  }

  function collectLazyTargets(root) {
    var scope = root || document;
    var targets = [];

    if (
      scope.matches &&
      (scope.matches("[data-lazy='img']") || scope.matches("[data-lazy='picture']"))
    ) {
      targets.push(scope);
    }

    if (scope.querySelectorAll) {
      var children = scope.querySelectorAll("[data-lazy='img'], [data-lazy='picture']");
      for (var i = 0; i < children.length; i += 1) targets.push(children[i]);
    }

    return targets;
  }

  // Exposed so scripts that inject markup after initial load (e.g. the market-based
  // UK content swaps) can bring newly added [data-lazy] images into lazy-loading.
  window.registerLazyImages = function (root) {
    var targets = collectLazyTargets(root);
    for (var i = 0; i < targets.length; i += 1) {
      var el = targets[i];
      if (el.dataset && el.dataset.lazyLoaded === "true") continue;

      if (observer) {
        observer.observe(el);
      } else {
        reveal(el);
      }
    }
  };

  function initLazyImages() {
    var lazyElements = document.querySelectorAll("[data-lazy='img'], [data-lazy='picture']");
    if (!lazyElements.length) return;

    if (!("IntersectionObserver" in window)) {
      for (var i = 0; i < lazyElements.length; i += 1) {
        reveal(lazyElements[i]);
      }
      return;
    }

    observer = new IntersectionObserver(
      function (entries, obs) {
        for (var i = 0; i < entries.length; i += 1) {
          var entry = entries[i];
          if (!entry.isIntersecting) continue;

          reveal(entry.target);
          obs.unobserve(entry.target);
        }
      },
      {
        root: null,
        rootMargin: "300px 0px",
        threshold: 0.01,
      }
    );

    for (var i = 0; i < lazyElements.length; i += 1) {
      observer.observe(lazyElements[i]);
    }

    bindAccordionAndTabLazyLoad();
    bindPanelVisibilityObserver();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLazyImages);
  } else {
    initLazyImages();
  }
})();
