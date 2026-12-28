import { beforeEach, describe, expect, test } from 'vitest';
import { initReadMore } from './read-more.js';

describe('initReadMore', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="introduction"><p>Some long text.</p></div>
    `;
  });

  test('returns null and does nothing when no container is given', () => {
    expect(initReadMore(null)).toBeNull();
  });

  test('collapses the container and inserts a toggle button after it', () => {
    const container = document.querySelector('.introduction');

    const button = initReadMore(container);

    expect(container.classList.contains('introduction--collapsed')).toBe(true);
    expect(button).not.toBeNull();
    expect(button.textContent).toBe('Ler mais');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(container.nextElementSibling).toBe(button);
  });

  test('expands the container when the button is clicked', () => {
    const container = document.querySelector('.introduction');
    const button = initReadMore(container);

    button.click();

    expect(container.classList.contains('introduction--collapsed')).toBe(false);
    expect(button.textContent).toBe('Ler menos');
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  test('collapses the container again on a second click', () => {
    const container = document.querySelector('.introduction');
    const button = initReadMore(container);

    button.click();
    button.click();

    expect(container.classList.contains('introduction--collapsed')).toBe(true);
    expect(button.textContent).toBe('Ler mais');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  test('supports custom labels', () => {
    const container = document.querySelector('.introduction');
    const button = initReadMore(container, {
      labels: { expand: 'Show more', collapse: 'Show less' },
    });

    expect(button.textContent).toBe('Show more');
    button.click();
    expect(button.textContent).toBe('Show less');
  });

  test('animates by setting an explicit pixel max-height before expanding', () => {
    const container = document.querySelector('.introduction');
    const button = initReadMore(container);

    expect(container.style.maxHeight).toBe('8rem');

    button.click();

    expect(container.style.maxHeight).toBe(`${container.scrollHeight}px`);
  });

  test('lifts the max-height cap once the expand transition finishes', () => {
    const container = document.querySelector('.introduction');
    const button = initReadMore(container);

    button.click();
    const event = new Event('transitionend');
    event.propertyName = 'max-height';
    container.dispatchEvent(event);

    expect(container.style.maxHeight).toBe('none');
  });

  test('re-collapses to the fixed height on a second click', () => {
    const container = document.querySelector('.introduction');
    const button = initReadMore(container);

    button.click();
    const event = new Event('transitionend');
    event.propertyName = 'max-height';
    container.dispatchEvent(event);
    button.click();

    expect(container.style.maxHeight).toBe('8rem');
  });
});
