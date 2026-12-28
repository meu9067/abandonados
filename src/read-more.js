const DEFAULT_LABELS = {
  expand: 'Ler mais',
  collapse: 'Ler menos',
};

const COLLAPSED_HEIGHT = '8rem';

/**
 * Wires up an animated "read more" toggle button for a block of text.
 *
 * The container starts collapsed (clipped to `COLLAPSED_HEIGHT` via the
 * `introduction--collapsed` CSS class). Clicking the button animates it open
 * to its full height, and clicking again animates it back down.
 *
 * @param {HTMLElement | null} container - the element whose content should be collapsible.
 * @param {{ labels?: { expand: string, collapse: string } }} [options]
 * @returns {HTMLButtonElement | null} the button that was created, or null if no container was given.
 */
export function initReadMore(container, { labels = DEFAULT_LABELS } = {}) {
  if (!container) {
    return null;
  }

  const doc = container.ownerDocument;
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'btn btn--secondary btn--small introduction__toggle';
  button.textContent = labels.expand;
  button.setAttribute('aria-expanded', 'false');

  let expanded = false;

  container.classList.add('introduction--collapsed');
  container.style.maxHeight = COLLAPSED_HEIGHT;
  container.insertAdjacentElement('afterend', button);

  // Once the expand animation finishes, lift the max-height cap so content
  // that changes size later (e.g. images loading) isn't clipped.
  container.addEventListener('transitionend', (event) => {
    if (event.propertyName === 'max-height' && expanded) {
      container.style.maxHeight = 'none';
    }
  });

  button.addEventListener('click', () => {
    expanded = !expanded;
    button.textContent = expanded ? labels.collapse : labels.expand;
    button.setAttribute('aria-expanded', String(expanded));

    if (expanded) {
      container.classList.remove('introduction--collapsed');
      container.style.maxHeight = `${container.scrollHeight}px`;
      return;
    }

    // Set an explicit pixel height first (in case it's currently "none"),
    // force a reflow, then shrink it so the collapse also animates.
    container.style.maxHeight = `${container.scrollHeight}px`;
    // eslint-disable-next-line no-unused-expressions
    container.offsetHeight;
    container.classList.add('introduction--collapsed');
    container.style.maxHeight = COLLAPSED_HEIGHT;
  });

  return button;
}
