import { beforeEach, describe, expect, test, vi } from 'vitest';
import { initContactForm } from './contact-form.js';

function mockFetchOk() {
  return vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ success: 'true' }),
  });
}

function mockFetchError(status) {
  return vi.fn().mockResolvedValue({
    ok: false,
    status,
    json: async () => ({}),
  });
}

const ITEM = {
  id: '873a40ec',
  address: 'Casa Abandonada',
  year: '2010',
  square: true,
  description: 'A derelict townhouse.',
  image: 'images/page1.webp',
};

describe('initContactForm', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  test('appends a hidden modal to the document', () => {
    const { overlay } = initContactForm(document, { fetchImpl: mockFetchOk() });

    expect(document.body.contains(overlay)).toBe(true);
    expect(overlay.hidden).toBe(true);
  });

  test('open() reveals the modal and pre-fills the item preview and hidden fields', () => {
    const { open, overlay } = initContactForm(document, { fetchImpl: mockFetchOk() });

    open(ITEM);

    expect(overlay.hidden).toBe(false);
    expect(overlay.querySelector('[data-role="name"]').textContent).toBe(`${ITEM.address} - Circa ${ITEM.year}`);
    expect(overlay.querySelector('[data-role="description"]').textContent).toBe(ITEM.description);
    expect(overlay.querySelector('[data-role="id"]').textContent).toBe(`#${ITEM.id}`);
    expect(overlay.querySelector('[data-role="image"]').src).toContain(ITEM.image);
    expect(overlay.querySelector('[data-role="image"]').hidden).toBe(false);

    expect(overlay.querySelector('[name="item_id"]').value).toBe(ITEM.id);
    expect(overlay.querySelector('[name="item_name"]').value).toBe(ITEM.address);
    expect(overlay.querySelector('[name="item_description"]').value).toBe(ITEM.description);
    expect(overlay.querySelector('[name="item_image"]').value).toBe(ITEM.image);
  });

  test('hides the preview image when the item has none', () => {
    const { open, overlay } = initContactForm(document, { fetchImpl: mockFetchOk() });

    open({ id: '1', address: 'No image item' });

    expect(overlay.querySelector('[data-role="image"]').hidden).toBe(true);
  });

  test('close() hides the modal and resets the form', () => {
    const { open, close, overlay } = initContactForm(document, { fetchImpl: mockFetchOk() });

    open(ITEM);
    overlay.querySelector('[name="name"]').value = 'Someone';
    close();

    expect(overlay.hidden).toBe(true);
    expect(overlay.querySelector('[name="name"]').value).toBe('');
  });

  test('clicking the close button hides the modal', () => {
    const { open, overlay } = initContactForm(document, { fetchImpl: mockFetchOk() });

    open(ITEM);
    overlay.querySelector('[data-role="close"]').click();

    expect(overlay.hidden).toBe(true);
  });

  test('clicking the cancel button hides the modal', () => {
    const { open, overlay } = initContactForm(document, { fetchImpl: mockFetchOk() });

    open(ITEM);
    overlay.querySelector('[data-role="cancel"]').click();

    expect(overlay.hidden).toBe(true);
  });

  test('clicking the overlay backdrop hides the modal', () => {
    const { open, overlay } = initContactForm(document, { fetchImpl: mockFetchOk() });

    open(ITEM);
    overlay.click();

    expect(overlay.hidden).toBe(true);
  });

  test('pressing Escape hides the modal', () => {
    const { open, overlay } = initContactForm(document, { fetchImpl: mockFetchOk() });

    open(ITEM);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(overlay.hidden).toBe(true);
  });

  test('submits the form as JSON to the configured endpoint', async () => {
    const fetchImpl = mockFetchOk();
    const { open, overlay } = initContactForm(document, {
      fetchImpl,
      endpoint: 'https://api.web3forms.com/submit',
      accessKey: 'test-access-key',
    });

    open(ITEM);
    overlay.querySelector('[name="name"]').value = 'Jane Doe';
    overlay.querySelector('[name="email"]').value = 'jane@example.com';
    overlay.querySelector('[name="phone"]').value = '555-1234';

    overlay.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await Promise.resolve();
    await Promise.resolve();

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, requestInit] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://api.web3forms.com/submit');
    expect(requestInit.method).toBe('POST');

    const body = JSON.parse(requestInit.body);
    expect(body.access_key).toBe('test-access-key');
    expect(body.name).toBe('Jane Doe');
    expect(body.email).toBe('jane@example.com');
    expect(body.phone).toBe('555-1234');
    expect(body.item_id).toBe(ITEM.id);
    expect(body.item_name).toBe(ITEM.address);
  });

  test('shows an inline error and does not call fetch when no access key is configured', async () => {
    const fetchImpl = mockFetchOk();
    const { open, overlay } = initContactForm(document, { fetchImpl, accessKey: '' });

    open(ITEM);
    overlay.querySelector('[name="name"]').value = 'Jane Doe';
    overlay.querySelector('[name="email"]').value = 'jane@example.com';

    overlay.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await Promise.resolve();

    expect(fetchImpl).not.toHaveBeenCalled();
    const statusEl = overlay.querySelector('[data-role="status"]');
    expect(statusEl.textContent).toContain('VITE_WEB3FORMS_ACCESS_KEY');
    expect(statusEl.classList.contains('status--error')).toBe(true);
  });

  test('shows a success message and resets the form after a successful submit', async () => {
    const { open, overlay } = initContactForm(document, {
      fetchImpl: mockFetchOk(),
      accessKey: 'test-access-key',
    });

    open(ITEM);
    overlay.querySelector('[name="name"]').value = 'Jane Doe';
    overlay.querySelector('[name="email"]').value = 'jane@example.com';

    overlay.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await Promise.resolve();
    await Promise.resolve();

    const statusEl = overlay.querySelector('[data-role="status"]');
    expect(statusEl.textContent).toContain('Obrigado');
    expect(statusEl.classList.contains('status--error')).toBe(false);
    expect(overlay.querySelector('[name="name"]').value).toBe('');
  });

  test('shows an error message when the submit fails', async () => {
    const { open, overlay } = initContactForm(document, {
      fetchImpl: mockFetchError(500),
      accessKey: 'test-access-key',
    });

    open(ITEM);
    overlay.querySelector('[name="name"]').value = 'Jane Doe';
    overlay.querySelector('[name="email"]').value = 'jane@example.com';

    overlay.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await Promise.resolve();
    await Promise.resolve();

    const statusEl = overlay.querySelector('[data-role="status"]');
    expect(statusEl.textContent).toContain('Não foi possível enviar');
    expect(statusEl.classList.contains('status--error')).toBe(true);
  });
});
