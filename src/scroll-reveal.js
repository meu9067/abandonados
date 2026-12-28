const DEFAULT_OPTIONS = {
  revealClass: 'item-list__item--visible',
  threshold: 0.15,
  rootMargin: '0px 0px -10% 0px',
};

/**
 * Lazily reveals a list of elements with a fade-in-on-scroll effect.
 *
 * Each element starts hidden (via CSS, see `.item-list__item`) and gets the
 * `revealClass` added the first time it scrolls into the viewport, which
 * triggers a CSS transition. Once revealed, an element is unobserved so the
 * animation only plays once.
 *
 * Falls back to revealing everything immediately when `IntersectionObserver`
 * isn't available (e.g. very old browsers, or a test environment that
 * doesn't provide one).
 *
 * @param {Iterable<Element> | ArrayLike<Element>} elements
 * @param {{ doc?: Document, root?: Element | null, threshold?: number, rootMargin?: string, revealClass?: string }} [options]
 * @returns {IntersectionObserver | null} the observer, or null if the fallback path was used.
 */
export function initScrollReveal(elements, options = {}) {
  const { doc = document, root = null, threshold, rootMargin, revealClass } = {
    ...DEFAULT_OPTIONS,
    ...options,
  };

  const items = Array.from(elements || []);
  if (!items.length) {
    return null;
  }

  const win = doc.defaultView || globalThis.window;
  const ObserverCtor = win && win.IntersectionObserver;

  if (typeof ObserverCtor !== 'function') {
    items.forEach((el) => el.classList.add(revealClass));
    return null;
  }

  const observer = new ObserverCtor(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add(revealClass);
          obs.unobserve(entry.target);
        }
      });
    },
    { root, threshold, rootMargin }
  );

  items.forEach((el) => observer.observe(el));

  return observer;
}
