import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { initScrollReveal } from './scroll-reveal.js';

function createItems(count) {
  const container = document.createElement('div');
  for (let i = 0; i < count; i += 1) {
    const el = document.createElement('div');
    container.appendChild(el);
  }
  return Array.from(container.children);
}

class FakeIntersectionObserver {
  constructor(callback, options) {
    this.callback = callback;
    this.options = options;
    this.observed = [];
    FakeIntersectionObserver.instances.push(this);
  }

  observe(el) {
    this.observed.push(el);
  }

  unobserve(el) {
    this.observed = this.observed.filter((observed) => observed !== el);
  }

  trigger(entries) {
    this.callback(entries, this);
  }
}
FakeIntersectionObserver.instances = [];

describe('initScrollReveal', () => {
  beforeEach(() => {
    FakeIntersectionObserver.instances = [];
  });

  afterEach(() => {
    delete window.IntersectionObserver;
  });

  test('returns null and does nothing when given no elements', () => {
    expect(initScrollReveal([])).toBeNull();
  });

  test('reveals every element immediately when IntersectionObserver is unavailable', () => {
    delete window.IntersectionObserver;
    const items = createItems(3);

    const result = initScrollReveal(items);

    expect(result).toBeNull();
    items.forEach((el) => {
      expect(el.classList.contains('item-list__item--visible')).toBe(true);
    });
  });

  test('observes every element and does not reveal them up front when IntersectionObserver is available', () => {
    window.IntersectionObserver = FakeIntersectionObserver;
    const items = createItems(2);

    initScrollReveal(items);

    const [observer] = FakeIntersectionObserver.instances;
    expect(observer.observed).toEqual(items);
    items.forEach((el) => {
      expect(el.classList.contains('item-list__item--visible')).toBe(false);
    });
  });

  test('reveals an element and stops observing it once it intersects', () => {
    window.IntersectionObserver = FakeIntersectionObserver;
    const items = createItems(2);

    initScrollReveal(items);
    const [observer] = FakeIntersectionObserver.instances;

    observer.trigger([{ target: items[0], isIntersecting: true }]);

    expect(items[0].classList.contains('item-list__item--visible')).toBe(true);
    expect(observer.observed).not.toContain(items[0]);
    expect(items[1].classList.contains('item-list__item--visible')).toBe(false);
  });

  test('does not reveal an element for a non-intersecting entry', () => {
    window.IntersectionObserver = FakeIntersectionObserver;
    const items = createItems(1);

    initScrollReveal(items);
    const [observer] = FakeIntersectionObserver.instances;

    observer.trigger([{ target: items[0], isIntersecting: false }]);

    expect(items[0].classList.contains('item-list__item--visible')).toBe(false);
  });

  test('supports a custom reveal class', () => {
    delete window.IntersectionObserver;
    const items = createItems(1);

    initScrollReveal(items, { revealClass: 'is-visible' });

    expect(items[0].classList.contains('is-visible')).toBe(true);
  });
});
