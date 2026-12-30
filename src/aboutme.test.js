import { beforeEach, describe, expect, test } from 'vitest';
import { init } from './aboutme.js';

describe('aboutme init', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="aboutme"></div>';
  });

  test('renders the introduction text into the page', () => {
    init();

    const introduction = document.querySelector('.introduction');
    expect(introduction).not.toBeNull();
    expect(introduction.textContent).toContain('Miguel Esquirol Rios');
  });

  test('clicking "Contacta Me" opens the contact form', () => {
    init();

    document.getElementById('contact-me').click();

    const overlay = document.querySelector('.modal-overlay');
    expect(overlay.hidden).toBe(false);
  });
});
