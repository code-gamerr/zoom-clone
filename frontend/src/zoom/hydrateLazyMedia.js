/**
 * Promote harvested [data-lazy] / data-src markup to real src/srcset.
 * Must set loading="eager" — lazy-loaded imgs with 0 height never fetch (clone bug).
 */
export function hydrateLazyMedia(root = document) {
  const applyImage = (img) => {
    if (!img || img.dataset.lazyLoaded === "true") return;

    const dataSrc = img.getAttribute("data-src");
    const dataSrcset = img.getAttribute("data-srcset");
    const dataSizes = img.getAttribute("data-sizes");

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
    img.classList.add("lazy-loaded", "is-lazy-loaded");
  };

  root.querySelectorAll("picture[data-lazy='picture'], picture:has(img[data-lazy='img'])").forEach((picture) => {
    picture.querySelectorAll("source").forEach((source) => {
      const dataSrcset = source.getAttribute("data-srcset");
      const dataSizes = source.getAttribute("data-sizes");
      if (dataSrcset) source.setAttribute("srcset", dataSrcset);
      if (dataSizes) source.setAttribute("sizes", dataSizes);
      source.removeAttribute("data-srcset");
      source.removeAttribute("data-sizes");
    });
    const img = picture.querySelector("img");
    if (img) applyImage(img);
    picture.dataset.lazyLoaded = "true";
  });

  root.querySelectorAll("img[data-lazy='img']").forEach(applyImage);

  root.querySelectorAll("video source[data-src]").forEach((source) => {
    const dataSrc = source.getAttribute("data-src");
    if (dataSrc) source.setAttribute("src", dataSrc);
    source.removeAttribute("data-src");
  });

  // Harvested markup often has src + loading="lazy" but no intrinsic height until decode.
  // Native lazy-load skips zero-height imgs — promote to eager once src is known.
  root.querySelectorAll("img[loading='lazy']").forEach((img) => {
    const src = img.getAttribute("src") || img.getAttribute("data-src");
    if (!src || src.startsWith("data:")) return;
    img.loading = "eager";
    img.removeAttribute("loading");
  });
}
